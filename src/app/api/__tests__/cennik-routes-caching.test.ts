/**
 * Phase 3 integration: verifies that the /cennik-serving API routes actually
 * apply the Performance Orchestrator tier headers on their success paths.
 *
 * We mock the downstream controllers / database so the route handlers run in
 * isolation and we only assert on the produced HTTP response headers.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

function makeNextRequest(url: string): NextRequest {
    return new NextRequest(url);
}

// ---------------------------------------------------------------------------
// Shared mocks
// ---------------------------------------------------------------------------

const {
    listPricingDoctorsMock,
    queryMock,
    dbSelectMock,
    dbFromMock,
    dbWhereMock,
    dbOrderByMock,
} = vi.hoisted(() => {
    const dbOrderByMock = vi.fn();
    const dbWhereMock = vi.fn(() => ({ orderBy: dbOrderByMock }));
    const dbFromMock = vi.fn(() => ({ where: dbWhereMock, orderBy: dbOrderByMock }));
    const dbSelectMock = vi.fn(() => ({ from: dbFromMock }));

    return {
        listPricingDoctorsMock: vi.fn(),
        queryMock: vi.fn(),
        dbSelectMock,
        dbFromMock,
        dbWhereMock,
        dbOrderByMock,
    };
});

vi.mock('@/lib/logger', () => ({
    log: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@sentry/nextjs', () => ({
    startSpan: async (_opts: unknown, cb: () => Promise<unknown>) => cb(),
    getCurrentScope: () => ({ setTag: vi.fn() }),
    init: vi.fn(),
}));

vi.mock('@opentelemetry/api', () => ({
    trace: {
        getTracer: () => ({
            startActiveSpan: async (_name: string, cb: (span: unknown) => Promise<unknown>) =>
                cb({
                    setAttribute: vi.fn(),
                    end: vi.fn(),
                }),
        }),
    },
}));

vi.mock('@/db/drizzle', async () => {
    const actual = await vi.importActual<typeof import('@/db/drizzle')>('@/db/drizzle');
    return {
        ...actual,
        db: { select: dbSelectMock },
        query: queryMock,
        pool: { query: queryMock },
    };
});

vi.mock('@/server/controllers/procedureDoctorPrices', () => ({
    listPricingDoctors: listPricingDoctorsMock,
}));

vi.mock('@/server/controllers/procedures', () => ({
    listProcedurePriceList: vi.fn(async () =>
        new Response(JSON.stringify({ data: [], meta: null }), {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
        })
    ),
}));

// Avoid pulling the real price-list repo (which imports Drizzle) via the
// orchestrator module. The route handlers only consume `PRICE_LIST_CACHE_CONFIG`.
vi.mock('@/server/repositories/priceListRepository', () => ({
    PriceListRepositoryImpl: class {
        getProcedureCategories = vi.fn(async () => []);
        getPricingDoctors = vi.fn(async () => []);
        getSectionBackground = vi.fn(async () => null);
    },
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Phase 3 — /cennik route caching headers', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        dbOrderByMock.mockResolvedValue([]);
    });

    afterEach(() => {
        vi.resetModules();
    });

    it('TIER 1: /api/procedure-categories applies static caching on success', async () => {
        const { GET } = await import('@/app/api/procedure-categories/route');

        const request = makeNextRequest('https://amc.test/api/procedure-categories');
        const response = await GET(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe(
            'public, max-age=31536000, immutable'
        );
        expect(response.headers.get('cdn-cache-control')).toBe(
            'max-age=31536000, immutable'
        );
        expect(response.headers.get('x-cache-tag')).toBe(
            'price-list:procedure-categories'
        );
        expect(response.headers.get('vary')).toBe('Accept-Language, Accept-Encoding');
    });

    it('TIER 2a: /api/procedures/doctors applies semi-static caching on success', async () => {
        listPricingDoctorsMock.mockResolvedValueOnce(
            Response.json({ success: true, data: [] })
        );

        const { GET } = await import('@/app/api/procedures/doctors/route');

        const request = makeNextRequest('https://amc.test/api/procedures/doctors');
        const response = await GET(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe(
            'public, max-age=300, s-maxage=1800, stale-while-revalidate=600'
        );
        expect(response.headers.get('cdn-cache-control')).toBe(
            'max-age=1800, stale-while-revalidate=600'
        );
        expect(response.headers.get('x-cache-tag')).toBe(
            'price-list:pricing-doctors'
        );
    });

    it('TIER 2a: /api/procedures/doctors leaves error responses uncached', async () => {
        listPricingDoctorsMock.mockResolvedValueOnce(
            Response.json({ success: false, error: 'boom' }, { status: 500 })
        );

        const { GET } = await import('@/app/api/procedures/doctors/route');

        const request = makeNextRequest('https://amc.test/api/procedures/doctors');
        const response = await GET(request);

        expect(response.status).toBe(500);
        // The semi-static adapter must not run on error paths, so the response
        // should carry no tier-specific Cache-Control directive.
        const cacheControl = response.headers.get('cache-control');
        expect(cacheControl === null || !cacheControl.includes('s-maxage=1800')).toBe(true);
        expect(response.headers.get('x-cache-tag')).toBeNull();
    });

    it('TIER 2b: /api/section-backgrounds/[pageKey] applies semi-static caching on success', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [{ url: 'https://cdn/bg.webp' }],
            rowCount: 1,
        });

        const { GET } = await import('@/app/api/section-backgrounds/[pageKey]/route');

        const request = makeNextRequest(
            'https://amc.test/api/section-backgrounds/price-list'
        );
        const response = await GET(request, {
            params: Promise.resolve({ pageKey: 'price-list' }),
        });

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe(
            'public, max-age=300, s-maxage=1800, stale-while-revalidate=600'
        );
        expect(response.headers.get('x-cache-tag')).toBe(
            'price-list:section-backgrounds'
        );
    });

    it('TIER 2b: /api/section-backgrounds/[pageKey] caches null responses the same way', async () => {
        queryMock.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const { GET } = await import('@/app/api/section-backgrounds/[pageKey]/route');

        const request = makeNextRequest(
            'https://amc.test/api/section-backgrounds/missing'
        );
        const response = await GET(request, {
            params: Promise.resolve({ pageKey: 'missing' }),
        });

        expect(response.status).toBe(200);
        const payload = (await response.json()) as { success: boolean; data: unknown };
        expect(payload).toEqual({ success: true, data: null });
        expect(response.headers.get('cache-control')).toContain('s-maxage=1800');
    });

    it('TIER 2b: /api/section-backgrounds (list) applies semi-static caching on success', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [{ page_key: 'price-list', url: 'https://cdn/bg.webp' }],
            rowCount: 1,
        });

        const { GET } = await import('@/app/api/section-backgrounds/route');

        const request = makeNextRequest('https://amc.test/api/section-backgrounds');
        const response = await GET(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toContain('s-maxage=1800');
        expect(response.headers.get('x-cache-tag')).toBe(
            'price-list:section-backgrounds'
        );
    });

    it('TIER 3: /api/procedures/price-list applies real-time caching on the fresh path', async () => {
        const { GET } = await import('@/app/api/procedures/price-list/route');

        const request = makeNextRequest(
            'https://amc.test/api/procedures/price-list?lang=pl'
        );
        const response = await GET(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe(
            'no-store, no-cache, must-revalidate'
        );
        expect(response.headers.get('cdn-cache-control')).toBe('no-store');
        expect(response.headers.get('pragma')).toBe('no-cache');
        expect(response.headers.get('x-cache-tag')).toBe('price-list:contents');
        expect(response.headers.get('x-cache')).toBe('FRESH');
    });
});
