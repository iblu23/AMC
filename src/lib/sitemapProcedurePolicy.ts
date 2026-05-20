/**
 * Procedure URL eligibility for sitemap emission (Systems 9, 14, 19).
 *
 * Active, non-archived procedures with a slug are included regardless of body word count.
 * Crawl-budget gates (archived, alternate canonical, explicit noindex on intersections) remain.
 */

import { normalizeInternalCanonicalPath } from '@/lib/localePublicPaths';

export function isActiveProcedureSlug(slug: string | null | undefined): boolean {
    return Boolean(slug && String(slug).trim().length > 0);
}

/** Procedure detail URL is eligible when no canonical override points at a different path. */
export function isProcedureDetailEligibleForSitemap(
    slug: string,
    canonicalUrl: string | null | undefined
): boolean {
    if (!isActiveProcedureSlug(slug)) return false;
    const override = String(canonicalUrl ?? '').trim();
    if (!override) return true;
    const internalPath = `/procedures/${slug.trim()}`;
    return normalizeInternalCanonicalPath(override) === internalPath;
}

export function isProcedureLocationPathEligibleForSitemap(
    procedureSlug: string,
    locationSlug: string,
    canonicalUrl: string | null | undefined,
    robotsDirectives: string | null | undefined
): boolean {
    if (!isActiveProcedureSlug(procedureSlug) || !isActiveProcedureSlug(locationSlug)) {
        return false;
    }
    if (String(robotsDirectives ?? '').toLowerCase().includes('noindex')) {
        return false;
    }
    const internalPath = `/procedures/${procedureSlug.trim()}/${locationSlug.trim()}`;
    const override = String(canonicalUrl ?? '').trim();
    if (!override) return true;
    return normalizeInternalCanonicalPath(override) === internalPath;
}

/** 0 = include all published procedure×location URLs per procedure (default). */
export function resolveMaxLocationUrlsPerProcedure(): number {
    const raw = process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE;
    if (raw === undefined || String(raw).trim() === '') {
        return 0;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}
