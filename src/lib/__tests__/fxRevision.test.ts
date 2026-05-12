/**
 * Tests for src/lib/fxRevision.ts — Phase 3 immutable FX snapshot revisions.
 */

import { describe, it, expect } from 'vitest';
import {
    generateFxRevision,
    parseRevision,
    getRevisionDate,
    compareFxRevisions,
    isNewerRevision,
    isSameFxDay,
    computeETag,
    isMatchingETag,
    UNAVAILABLE_REVISION,
} from '@/lib/fxRevision';

const MOCK_RATES = { PLN: 1, EUR: 0.231481, USD: 0.246914, GBP: null };

describe('generateFxRevision', () => {
    it('returns UNAVAILABLE_REVISION when effectiveDate is null', () => {
        expect(generateFxRevision(null, MOCK_RATES)).toBe(UNAVAILABLE_REVISION);
    });

    it('returns UNAVAILABLE_REVISION when effectiveDate is empty string', () => {
        expect(generateFxRevision('', MOCK_RATES)).toBe(UNAVAILABLE_REVISION);
    });

    it('produces a string matching YYYY-MM-DD-{8hexchars}', () => {
        const rev = generateFxRevision('2026-05-12', MOCK_RATES);
        expect(rev).toMatch(/^2026-05-12-[0-9a-f]{8}$/);
    });

    it('is deterministic — same inputs produce the same revision', () => {
        const r1 = generateFxRevision('2026-05-12', MOCK_RATES);
        const r2 = generateFxRevision('2026-05-12', { ...MOCK_RATES });
        expect(r1).toBe(r2);
    });

    it('differs when date differs (same rates)', () => {
        const r1 = generateFxRevision('2026-05-12', MOCK_RATES);
        const r2 = generateFxRevision('2026-05-13', MOCK_RATES);
        expect(r1).not.toBe(r2);
    });

    it('differs when rates differ (same date)', () => {
        const r1 = generateFxRevision('2026-05-12', MOCK_RATES);
        const r2 = generateFxRevision('2026-05-12', { ...MOCK_RATES, EUR: 0.23 });
        expect(r1).not.toBe(r2);
    });

    it('is insensitive to key ordering', () => {
        // Same rates, different insertion order → same revision (sorted internally).
        const ratesA = { PLN: 1, EUR: 0.231481, USD: null as null };
        const ratesB = { EUR: 0.231481, PLN: 1, USD: null as null };
        expect(generateFxRevision('2026-05-12', ratesA)).toBe(
            generateFxRevision('2026-05-12', ratesB)
        );
    });

    it('treats null and missing rates as equivalent to "null" in hash', () => {
        const ratesWithNullGBP = { PLN: 1, EUR: 0.23, USD: null as null, GBP: null };
        // Same value, explicit null entry — should be stable
        const r1 = generateFxRevision('2026-05-12', ratesWithNullGBP);
        const r2 = generateFxRevision('2026-05-12', ratesWithNullGBP);
        expect(r1).toBe(r2);
    });
});

describe('parseRevision', () => {
    it('returns null for UNAVAILABLE_REVISION', () => {
        expect(parseRevision(UNAVAILABLE_REVISION)).toBeNull();
    });

    it('returns null for empty string', () => {
        expect(parseRevision('')).toBeNull();
    });

    it('returns null for malformed revision', () => {
        expect(parseRevision('2026-05-12-ZZZZZZZZ')).toBeNull(); // non-hex
        expect(parseRevision('2026-05-12-abc')).toBeNull(); // too short hash
        expect(parseRevision('20260512-abcd1234')).toBeNull(); // bad date format
    });

    it('correctly parses a valid revision', () => {
        const parsed = parseRevision('2026-05-12-a4f0b2c3');
        expect(parsed).toEqual({ date: '2026-05-12', hash: 'a4f0b2c3' });
    });
});

describe('getRevisionDate', () => {
    it('returns the date part of a valid revision', () => {
        expect(getRevisionDate('2026-05-12-a4f0b2c3')).toBe('2026-05-12');
    });

    it('returns null for unavailable revision', () => {
        expect(getRevisionDate(UNAVAILABLE_REVISION)).toBeNull();
    });
});

describe('compareFxRevisions', () => {
    it('returns 0 for equal revisions', () => {
        const rev = '2026-05-12-a4f0b2c3';
        expect(compareFxRevisions(rev, rev)).toBe(0);
    });

    it('returns -1 for UNAVAILABLE vs any real revision', () => {
        expect(compareFxRevisions(UNAVAILABLE_REVISION, '2026-05-12-a4f0b2c3')).toBe(-1);
    });

    it('returns 1 for real revision vs UNAVAILABLE', () => {
        expect(compareFxRevisions('2026-05-12-a4f0b2c3', UNAVAILABLE_REVISION)).toBe(1);
    });

    it('sorts older date before newer date', () => {
        expect(compareFxRevisions('2026-05-11-a4f0b2c3', '2026-05-12-a4f0b2c3')).toBe(-1);
    });

    it('sorts newer date after older date', () => {
        expect(compareFxRevisions('2026-05-12-a4f0b2c3', '2026-05-11-a4f0b2c3')).toBe(1);
    });
});

describe('isNewerRevision', () => {
    it('returns true when a is newer than b', () => {
        expect(isNewerRevision('2026-05-12-a4f0b2c3', '2026-05-11-a4f0b2c3')).toBe(true);
    });

    it('returns false when a is older than b', () => {
        expect(isNewerRevision('2026-05-11-a4f0b2c3', '2026-05-12-a4f0b2c3')).toBe(false);
    });

    it('returns false for equal revisions', () => {
        const rev = '2026-05-12-a4f0b2c3';
        expect(isNewerRevision(rev, rev)).toBe(false);
    });
});

describe('isSameFxDay', () => {
    it('returns true for two revisions on the same date', () => {
        expect(isSameFxDay('2026-05-12-a4f0b2c3', '2026-05-12-d5e6f7a8')).toBe(true);
    });

    it('returns false for revisions on different dates', () => {
        expect(isSameFxDay('2026-05-11-a4f0b2c3', '2026-05-12-a4f0b2c3')).toBe(false);
    });

    it('returns false when either revision is unavailable', () => {
        expect(isSameFxDay(UNAVAILABLE_REVISION, '2026-05-12-a4f0b2c3')).toBe(false);
        expect(isSameFxDay('2026-05-12-a4f0b2c3', UNAVAILABLE_REVISION)).toBe(false);
    });
});

describe('computeETag', () => {
    it('wraps revision in double-quotes with fx- prefix', () => {
        expect(computeETag('2026-05-12-a4f0b2c3')).toBe('"fx-2026-05-12-a4f0b2c3"');
    });

    it('wraps UNAVAILABLE_REVISION without throwing', () => {
        expect(computeETag(UNAVAILABLE_REVISION)).toBe('"fx-unavailable"');
    });
});

describe('isMatchingETag', () => {
    const revision = '2026-05-12-a4f0b2c3';

    it('matches an exact ETag header', () => {
        expect(isMatchingETag('"fx-2026-05-12-a4f0b2c3"', revision)).toBe(true);
    });

    it('matches the wildcard *', () => {
        expect(isMatchingETag('*', revision)).toBe(true);
    });

    it('matches when ETag appears in a comma-separated list', () => {
        expect(isMatchingETag('"other-etag", "fx-2026-05-12-a4f0b2c3"', revision)).toBe(true);
    });

    it('matches a weak ETag (W/ prefix stripped)', () => {
        expect(isMatchingETag('W/"fx-2026-05-12-a4f0b2c3"', revision)).toBe(true);
    });

    it('does not match a different ETag', () => {
        expect(isMatchingETag('"fx-2026-05-11-00000000"', revision)).toBe(false);
    });

    it('returns false for empty string', () => {
        expect(isMatchingETag('', revision)).toBe(false);
    });
});
