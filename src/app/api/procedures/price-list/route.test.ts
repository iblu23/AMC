import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { listProcedurePriceListMock, cacheFetchMock, buildCacheKeyMock, applyCacheControlMock } =
    vi.hoisted(() => ({
        listProcedurePriceListMock: vi.fn(),
        cacheFetchMock: vi.fn(),
        buildCacheKeyMock: vi.fn(),
        applyCacheControlMock: vi.fn(),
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

vi.mock('@/lib/cache/policies', () => ({
    applyCacheControl: applyCacheControlMock,
    CACHE_CONTROL: {
        SEMI_DYNAMIC_SWR: 'semi-dynamic-swr',
    },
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
        expect(applyCacheControlMock).toHaveBeenCalledTimes(1);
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
});
