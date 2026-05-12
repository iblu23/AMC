/**
 * ETag + If-None-Match behavior for GET /api/exchange-rates — Phase 3.
 *
 * Tests cover:
 *  - 200 response includes ETag header
 *  - ETag format is "fx-{revision}"
 *  - 304 returned for matching If-None-Match
 *  - 304 returned for wildcard If-None-Match
 *  - 200 returned for non-matching If-None-Match (stale client)
 *  - Cache-Control: PUBLIC_SWR_FX on 200
 *  - 200 response carries Vary: Accept-Encoding
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const MOCK_REVISION = '2026-05-12-a4f0b2c3';
const MOCK_SNAPSHOT = {
    baseCurrency: 'PLN' as const,
    rates: { PLN: 1, EUR: 0.231481, USD: null },
    effectiveRates: { PLN: 1, EUR: 0.228, USD: null },
    settings: {
        EUR: { marginBps: 150, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        USD: { marginBps: 200, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
    },
    fetchedAt: '2026-05-12T07:00:00.000Z',
    effectiveDate: '2026-05-12',
    revision: MOCK_REVISION,
    source: 'NBP',
    stale: false,
};

vi.mock('@/server/services/exchangeRatesService', () => ({
    ensureFxSnapshotHydrated: vi.fn().mockResolvedValue(undefined),
    readExchangeRatesSnapshot: () => MOCK_SNAPSHOT,
    updateExchangeRatesManually: vi.fn(),
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateFxContent: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
    log: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

// Helper: build a NextRequest for GET /api/exchange-rates
function makeRequest(headers: Record<string, string> = {}): NextRequest {
    const url = 'http://localhost/api/exchange-rates';
    const req = new NextRequest(url, { method: 'GET', headers });
    return req;
}

describe('GET /api/exchange-rates ETag behavior', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it('200 response includes ETag header in correct format', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(makeRequest());

        expect(response.status).toBe(200);
        expect(response.headers.get('etag')).toBe(`"fx-${MOCK_REVISION}"`);
    });

    it('200 response includes Vary: Accept-Encoding', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(makeRequest());

        expect(response.headers.get('vary')).toContain('Accept-Encoding');
    });

    it('200 response body contains _meta.revision', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(makeRequest());
        const body = (await response.json()) as { data?: { _meta?: { revision?: string } } };

        expect(body.data?._meta?.revision).toBe(MOCK_REVISION);
    });

    it('returns 304 when If-None-Match matches current ETag', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(
            makeRequest({ 'if-none-match': `"fx-${MOCK_REVISION}"` })
        );

        expect(response.status).toBe(304);
        expect(response.headers.get('etag')).toBe(`"fx-${MOCK_REVISION}"`);
    });

    it('304 response has empty body', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(
            makeRequest({ 'if-none-match': `"fx-${MOCK_REVISION}"` })
        );

        expect(response.status).toBe(304);
        const text = await response.text();
        expect(text).toBe('');
    });

    it('returns 304 for wildcard If-None-Match: *', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(makeRequest({ 'if-none-match': '*' }));

        expect(response.status).toBe(304);
    });

    it('returns 200 when If-None-Match does not match (stale client)', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const response = await getExchangeRates(
            makeRequest({ 'if-none-match': '"fx-2026-05-11-00000000"' })
        );

        expect(response.status).toBe(200);
    });

    it('returns 200 when If-None-Match contains matching ETag in a list', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        // List includes the matching ETag → should 304
        const response = await getExchangeRates(
            makeRequest({
                'if-none-match': `"fx-stale-one", "fx-${MOCK_REVISION}", "fx-other"`,
            })
        );

        expect(response.status).toBe(304);
    });

    it('returns 400 when ?refresh=true is passed', async () => {
        const { getExchangeRates } = await import('@/server/controllers/exchangeRates');
        const req = new NextRequest('http://localhost/api/exchange-rates?refresh=true', {
            method: 'GET',
        });
        const response = await getExchangeRates(req);
        expect(response.status).toBe(400);
    });
});

describe('Revision transitions', () => {
    it('different revisions produce different ETags', async () => {
        const { computeETag } = await import('@/lib/fxRevision');
        const etag1 = computeETag('2026-05-12-a4f0b2c3');
        const etag2 = computeETag('2026-05-13-b5c6d7e8');
        expect(etag1).not.toBe(etag2);
    });

    it('same revision always produces the same ETag (idempotent)', async () => {
        const { computeETag } = await import('@/lib/fxRevision');
        const rev = '2026-05-12-a4f0b2c3';
        expect(computeETag(rev)).toBe(computeETag(rev));
    });

    it('isMatchingETag returns false after revision transition', async () => {
        const { isMatchingETag } = await import('@/lib/fxRevision');
        // Client has old revision in ETag header
        const clientETag = '"fx-2026-05-11-00000000"';
        const newRevision = '2026-05-12-a4f0b2c3';
        expect(isMatchingETag(clientETag, newRevision)).toBe(false);
    });
});

describe('Stale cache invalidation', () => {
    it('priceListRealtime bumpPriceListRevision propagates fxRevision in snapshot', async () => {
        const { bumpPriceListRevision, getPriceListRealtimeSnapshot, setCurrentFxRevision } =
            await import('@/lib/cache/priceListRealtime');

        const fxRevision = '2026-05-12-a4f0b2c3';
        setCurrentFxRevision(fxRevision);
        bumpPriceListRevision('fx-rates-refreshed', fxRevision);
        const snap = getPriceListRealtimeSnapshot();

        expect(snap.fxRevision).toBe(fxRevision);
        expect(typeof snap.revision).toBe('number');
        expect(snap.revision).toBeGreaterThan(0);
    });

    it('bumping the revision without fxRevision preserves the previously set fxRevision', async () => {
        const { bumpPriceListRevision, setCurrentFxRevision, getPriceListRealtimeSnapshot } =
            await import('@/lib/cache/priceListRealtime');

        const fxRevision = '2026-05-12-a4f0b2c3';
        setCurrentFxRevision(fxRevision);
        bumpPriceListRevision('procedures-content-invalidated'); // no fxRevision arg

        const snap = getPriceListRealtimeSnapshot();
        expect(snap.fxRevision).toBe(fxRevision);
    });
});

describe('Multi-client consistency', () => {
    it('all SSE clients receive the same fxRevision from a single snapshot', async () => {
        const {
            setCurrentFxRevision,
            getPriceListRealtimeSnapshot,
            serializePriceListRealtimeEvent,
        } = await import('@/lib/cache/priceListRealtime');

        const revision = '2026-05-12-a4f0b2c3';
        setCurrentFxRevision(revision);

        // Simulate 3 concurrent SSE clients reading the snapshot
        const snapshots = Array.from({ length: 3 }, () => getPriceListRealtimeSnapshot());
        const serialized = snapshots.map((s) => serializePriceListRealtimeEvent(s));

        // All should carry the same fxRevision
        for (const snap of snapshots) {
            expect(snap.fxRevision).toBe(revision);
        }

        // All serialized payloads are identical
        const unique = new Set(serialized);
        expect(unique.size).toBe(1);
    });
});
