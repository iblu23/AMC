import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { listProcedurePriceListMock, cacheFetchMock, buildCacheKeyMock, applyRealTimeContentCachingMock } =
    vi.hoisted(() => ({
        listProcedurePriceListMock: vi.fn(),
        cacheFetchMock: vi.fn(),
        buildCacheKeyMock: vi.fn(),
        applyRealTimeContentCachingMock: vi.fn(),
    }));

vi.mock('@/server/controllers/procedures', () => ({
    listProcedurePriceList: listProcedurePriceListMock,
}));

vi.mock('@/lib/cache', () => ({
    cacheFetch: cacheFetchMock,
    buildCacheKey: buildCacheKeyMock,
    CACHE_PREFIX: {
        PROCEDURES: 'procedures',
    },
    CACHE_TTL: {
        PROCEDURES_LIST: 300,
    },
}));

vi.mock('@/lib/cache/cachingStrategyAdapter', () => ({
    applyRealTimeContentCaching: applyRealTimeContentCachingMock,
}));

import { GET } from './route';

describe('GET /api/procedures/price-list', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('normalizes doctorId to staffId cache key and returns controller payload unchanged', async () => {
        const expectedPayload = {
            success: true,
            data: [{ category: 'Test', items: [] }],
        };

        listProcedurePriceListMock.mockResolvedValue(NextResponse.json(expectedPayload));
        buildCacheKeyMock.mockReturnValue('procedures:price-list:test');
        cacheFetchMock.mockImplementation(async (_key, fetcher) => fetcher());

        const request = new NextRequest(
            'http://localhost/api/procedures/price-list?lang=en&doctorId=21&currency=EUR'
        );

        const response = await GET(request);
        const payload = await response.json();

        expect(buildCacheKeyMock).toHaveBeenCalledWith(
            'procedures',
            expect.objectContaining({
                price_list: '1',
                lang: 'en',
                staffId: '21',
                currency: 'EUR',
            })
        );
        expect(response.status).toBe(200);
        expect(payload).toEqual(expectedPayload);
        expect(applyRealTimeContentCachingMock).toHaveBeenCalledTimes(1);
    });

    it('preserves non-200 status from the controller response', async () => {
        const expectedPayload = {
            success: false,
            error: 'Invalid staffId/doctorId parameter',
        };

        listProcedurePriceListMock.mockResolvedValue(
            NextResponse.json(expectedPayload, { status: 400 })
        );
        buildCacheKeyMock.mockReturnValue('procedures:price-list:invalid');
        cacheFetchMock.mockImplementation(async (_key, fetcher) => fetcher());

        const request = new NextRequest('http://localhost/api/procedures/price-list?staffId=abc');

        const response = await GET(request);
        const payload = await response.json();

        expect(response.status).toBe(400);
        expect(payload).toEqual(expectedPayload);
    });

    it('keeps non-EUR/USD currencies wired through cache key and response payload', async () => {
        const expectedPayload = {
            success: true,
            data: [
                {
                    category: 'Surgery',
                    items: [
                        {
                            id: 101,
                            name: 'Test procedure',
                            price: '£250.35',
                            currency: 'GBP',
                            requestedCurrency: 'GBP',
                        },
                    ],
                },
            ],
            meta: {
                baseCurrency: 'PLN',
                requestedCurrency: 'GBP',
                effectiveCurrency: 'GBP',
                rateSource: 'NBP',
                ratesFetchedAt: '2026-03-19T12:00:00.000Z',
                ratesStale: false,
                fallbackApplied: false,
                marginBps: 0,
            },
        };

        listProcedurePriceListMock.mockResolvedValue(NextResponse.json(expectedPayload));
        buildCacheKeyMock.mockReturnValue('procedures:price-list:gbp');
        cacheFetchMock.mockImplementation(async (_key, fetcher) => fetcher());

        const request = new NextRequest('http://localhost/api/procedures/price-list?currency=GBP');

        const response = await GET(request);
        const payload = await response.json();

        expect(buildCacheKeyMock).toHaveBeenCalledWith(
            'procedures',
            expect.objectContaining({
                price_list: '1',
                currency: 'GBP',
            })
        );
        expect(response.status).toBe(200);
        expect(payload).toEqual(expectedPayload);
    });

    it('includes search in the cache key so search contexts do not reuse category-wide payloads', async () => {
        const expectedPayload = {
            success: true,
            data: [{ category: 'Aesthetic', items: [{ id: 1, name: 'Laser lifting' }] }],
        };

        listProcedurePriceListMock.mockResolvedValue(NextResponse.json(expectedPayload));
        buildCacheKeyMock.mockReturnValue('procedures:price-list:search');
        cacheFetchMock.mockImplementation(async (_key, fetcher) => fetcher());

        const request = new NextRequest(
            'http://localhost/api/procedures/price-list?search=laser&currency=PLN'
        );

        const response = await GET(request);
        const payload = await response.json();

        expect(buildCacheKeyMock).toHaveBeenCalledWith(
            'procedures',
            expect.objectContaining({
                price_list: '1',
                search: 'laser',
            })
        );
        expect(response.status).toBe(200);
        expect(payload).toEqual(expectedPayload);
    });

    it('treats q as a search alias for cache key generation', async () => {
        const expectedPayload = {
            success: true,
            data: [{ category: 'Aesthetic', items: [{ id: 1, name: 'Laser lifting' }] }],
        };

        listProcedurePriceListMock.mockResolvedValue(NextResponse.json(expectedPayload));
        buildCacheKeyMock.mockReturnValue('procedures:price-list:q-search');
        cacheFetchMock.mockImplementation(async (_key, fetcher) => fetcher());

        const request = new NextRequest('http://localhost/api/procedures/price-list?q=laser');

        const response = await GET(request);
        const payload = await response.json();

        expect(buildCacheKeyMock).toHaveBeenCalledWith(
            'procedures',
            expect.objectContaining({
                price_list: '1',
                search: 'laser',
            })
        );
        expect(response.status).toBe(200);
        expect(payload).toEqual(expectedPayload);
    });
});
