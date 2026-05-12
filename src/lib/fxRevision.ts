/**
 * FX Revision Utilities — Phase 3 immutable snapshot revisions.
 *
 * Every FX refresh generates a deterministic, immutable revision token:
 *   "YYYY-MM-DD-{sha256_prefix8}"
 *
 * The token is derived purely from effectiveDate + sorted rate values, so:
 *  - Same day + same rates → same token (idempotent refreshes)
 *  - Same day + changed rates → different token (rate correction detected)
 *  - Different days → always different token
 *
 * CDN / caching semantics:
 *  - A response bearing a given revision can be cached immutably for that revision
 *  - Clients use the ETag (wrapping the revision) for cheap conditional GETs
 *  - SSE pushes the new revision so clients can invalidate without polling
 */

import { createHash } from 'node:crypto';
import type { ExchangeRatesMap } from './currency';

/** Sentinel used until a real revision is available. */
export const UNAVAILABLE_REVISION = 'unavailable';

/**
 * Produce a deterministic revision token from the business date and rates.
 *
 * @param effectiveDate - YYYY-MM-DD business date (Europe/Warsaw tz)
 * @param rates         - Raw NBP-derived multiplier map (PLN base)
 * @returns             - `"YYYY-MM-DD-{8-char hex}"` or `"unavailable"`
 */
export function generateFxRevision(effectiveDate: string | null, rates: ExchangeRatesMap): string {
    if (!effectiveDate) return UNAVAILABLE_REVISION;

    // Deterministic serialisation: sort alphabetically, normalise nulls.
    const payload = Object.entries(rates)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${typeof v === 'number' ? v.toFixed(6) : 'null'}`)
        .join(',');

    const hash = createHash('sha256')
        .update(`${effectiveDate}|${payload}`)
        .digest('hex')
        .slice(0, 8);
    return `${effectiveDate}-${hash}`;
}

/** Parse a revision token into its constituent parts. Returns null on invalid input. */
export function parseRevision(revision: string): { date: string; hash: string } | null {
    if (!revision || revision === UNAVAILABLE_REVISION) return null;

    // Format: YYYY-MM-DD-{8-char hex}
    const match = /^(\d{4}-\d{2}-\d{2})-([0-9a-f]{8})$/.exec(revision);
    if (!match?.[1] || !match?.[2]) return null;

    return { date: match[1], hash: match[2] };
}

/** Extract the YYYY-MM-DD date from a revision token, or null if unparseable. */
export function getRevisionDate(revision: string): string | null {
    return parseRevision(revision)?.date ?? null;
}

/**
 * Compare two revisions lexicographically (date prefix means lex order = chronological).
 * Returns -1 if a < b, 0 if equal, +1 if a > b.
 * Unavailable revisions sort before all real revisions.
 */
export function compareFxRevisions(a: string, b: string): -1 | 0 | 1 {
    if (a === b) return 0;
    if (a === UNAVAILABLE_REVISION) return -1;
    if (b === UNAVAILABLE_REVISION) return 1;
    if (a < b) return -1;
    return 1;
}

/** Returns true if revision `a` is strictly newer than revision `b`. */
export function isNewerRevision(a: string, b: string): boolean {
    return compareFxRevisions(a, b) === 1;
}

/** Returns true if `a` and `b` represent the same business day. */
export function isSameFxDay(a: string, b: string): boolean {
    const dateA = getRevisionDate(a);
    const dateB = getRevisionDate(b);
    return dateA !== null && dateB !== null && dateA === dateB;
}

/**
 * Produce a quoted ETag value from a revision token.
 * Format: `"fx-{revision}"` (includes double-quotes per RFC 7232).
 */
export function computeETag(revision: string): string {
    return `"fx-${revision}"`;
}

/**
 * Check whether an `If-None-Match` request header matches the current revision.
 * Handles the wildcard `*`, comma-separated lists, and strong/weak tag variants.
 */
export function isMatchingETag(ifNoneMatchHeader: string, revision: string): boolean {
    if (!ifNoneMatchHeader) return false;

    const currentETag = computeETag(revision);
    // Wildcard — match everything
    if (ifNoneMatchHeader.trim() === '*') return true;

    // Parse comma-separated ETag list; strip optional "W/" weak prefix and whitespace
    const candidates = ifNoneMatchHeader.split(',').map((t) => t.trim().replace(/^W\//, '').trim());

    return candidates.includes(currentETag);
}
