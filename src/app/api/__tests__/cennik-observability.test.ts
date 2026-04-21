/**
 * Phase 5 integration: verifies that the /cennik route handlers emit
 * `cennik.cache` metric events and that the internal cache-stats
 * endpoint returns an authenticated, no-store snapshot with counters
 * reflecting the requests that just ran.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// ---------------------------------------------------------------------------
// Hoisted mocks
// ---------------------------------------------------------------------------

const {
    logInfoMock,
    logWarnMock,
    logErrorMock,
    logDebugMock,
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
        logInfoMock: vi.fn(),
        logWarnMock: vi.fn(),
        logErrorMock: vi.fn(),
        logDebugMock: vi.fn(),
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
        info: logInfoMock,
        warn: logWarnMock,
        error: logErrorMock,
        debug: logDebugMock,
    },
}));

vi.mock('@sentry/nextjs', () => ({
    startSpan: async (_opts: unknown, cb: () => Promise<unknown>) => cb(),
    getCurrentScope: () => ({ setTag: vi.fn() }),
    init: vi.fn(),
    addBreadcrumb: vi.fn(),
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

vi.mock('@/server/repositories/priceListRepository', () => ({
    PriceListRepositoryImpl: class {
        getProcedureCategories = vi.fn(async () => []);
        getPricingDoctors = vi.fn(async () => []);
        getSectionBackground = vi.fn(async () => null);
    },
}));

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function findMetric(
    mock: ReturnType<typeof vi.fn>,
    metric: string,
    predicate: (payload: Record<string, unknown>) => boolean
) {
    return mock.mock.calls.find(([, payload]) => {
        if (!payload || typeof payload !== 'object') return false;
        const p = payload as Record<string, unknown>;
        if (p.metric !== metric) return false;
        return predicate(p);
    });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Phase 5 — /cennik observability wiring', () => {
    beforeEach(async () => {
        vi.clearAllMocks();
        dbOrderByMock.mockResolvedValue([]);

        const { __resetCennikObservabilityCountersForTests } = await import(
            '@/server/observability/priceListObservability'
        );
        __resetCennikObservabilityCountersForTests();
    });

    afterEach(() => {
        vi.resetModules();
    });

    it('TIER 1: /api/procedure-categories emits metric=cennik.cache on success', async () => {
        const { GET } = await import('@/app/api/procedure-categories/route');

        const request = new NextRequest('https://amc.test/api/procedure-categories');
        await GET(request);

        const call = findMetric(
            logInfoMock,
            'cennik.cache',
            (p) => p.tier === 'procedure-categories' && p.outcome === 'miss'
        );
        expect(call, 'procedure-categories success should emit cennik.cache with outcome=miss').toBeDefined();
    });

    it('TIER 2a: /api/procedures/doctors emits metric=cennik.cache with tier=pricing-doctors', async () => {
        listPricingDoctorsMock.mockResolvedValueOnce(
            Response.json({ success: true, data: [] })
        );

        const { GET } = await import('@/app/api/procedures/doctors/route');

        const request = new NextRequest('https://amc.test/api/procedures/doctors');
        await GET(request);

        const call = findMetric(
            logInfoMock,
            'cennik.cache',
            (p) => p.tier === 'pricing-doctors' && p.outcome === 'miss'
        );
        expect(call).toBeDefined();
    });

    it('TIER 2a: /api/procedures/doctors emits cennik.cache.error via log.warn when upstream returns 500', async () => {
        listPricingDoctorsMock.mockResolvedValueOnce(
            Response.json({ success: false, error: 'boom' }, { status: 500 })
        );

        const { GET } = await import('@/app/api/procedures/doctors/route');

        const request = new NextRequest('https://amc.test/api/procedures/doctors');
        await GET(request);

        const call = findMetric(
            logWarnMock,
            'cennik.cache',
            (p) => p.tier === 'pricing-doctors' && p.outcome === 'error'
        );
        expect(call).toBeDefined();
    });

    it('TIER 2b: /api/section-backgrounds/[pageKey] emits metric=cennik.cache with tier=section-backgrounds', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [{ url: 'https://cdn/bg.webp' }],
            rowCount: 1,
        });

        const { GET } = await import('@/app/api/section-backgrounds/[pageKey]/route');

        const request = new NextRequest(
            'https://amc.test/api/section-backgrounds/price-list'
        );
        await GET(request, {
            params: Promise.resolve({ pageKey: 'price-list' }),
        });

        const call = findMetric(
            logInfoMock,
            'cennik.cache',
            (p) => p.tier === 'section-backgrounds' && p.outcome === 'miss'
        );
        expect(call).toBeDefined();
    });

    it('TIER 3: /api/procedures/price-list emits metric=cennik.cache with xCache=FRESH on fresh path', async () => {
        const { GET } = await import('@/app/api/procedures/price-list/route');

        const request = new NextRequest(
            'https://amc.test/api/procedures/price-list?lang=pl'
        );
        await GET(request);

        const call = findMetric(
            logInfoMock,
            'cennik.cache',
            (p) => p.tier === 'price-list' && p.xCache === 'FRESH'
        );
        expect(call).toBeDefined();
    });

    it('counters reflect the requests that just ran', async () => {
        listPricingDoctorsMock.mockResolvedValueOnce(
            Response.json({ success: true, data: [] })
        );
        queryMock.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const [{ GET: categoriesGet }, { GET: doctorsGet }, { GET: bgGet }] = await Promise.all([
            import('@/app/api/procedure-categories/route'),
            import('@/app/api/procedures/doctors/route'),
            import('@/app/api/section-backgrounds/[pageKey]/route'),
        ]);

        await categoriesGet(new NextRequest('https://amc.test/api/procedure-categories'));
        await doctorsGet(new NextRequest('https://amc.test/api/procedures/doctors'));
        await bgGet(
            new NextRequest('https://amc.test/api/section-backgrounds/price-list'),
            { params: Promise.resolve({ pageKey: 'price-list' }) }
        );

        const { getCennikCacheStatsSnapshot } = await import(
            '@/server/observability/priceListObservability'
        );

        const snapshot = getCennikCacheStatsSnapshot();
        expect(snapshot.tiers['procedure-categories'].cache.miss).toBeGreaterThanOrEqual(1);
        expect(snapshot.tiers['pricing-doctors'].cache.miss).toBeGreaterThanOrEqual(1);
        expect(snapshot.tiers['section-backgrounds'].cache.miss).toBeGreaterThanOrEqual(1);
    });

    describe('/api/internal/cennik-cache-stats', () => {
        it('returns a no-store JSON snapshot in non-production', async () => {
            const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

            const request = new NextRequest(
                'https://amc.test/api/internal/cennik-cache-stats'
            );
            const response = await GET(request);

            expect(response.status).toBe(200);
            expect(response.headers.get('cache-control')).toBe(
                'no-store, no-cache, must-revalidate'
            );
            expect(response.headers.get('x-cache-tag')).toBe('cennik:internal-stats');

            const body = (await response.json()) as {
                success: boolean;
                data: {
                    generatedAt: string;
                    orchestration: { invocations: number };
                    tiers: Record<string, unknown>;
                    rollout: {
                        orchestratorCount: number;
                        legacyCount: number;
                        total: number;
                        orchestratorRatio: number;
                    };
                    rolloutConfig: {
                        percent: number;
                        overrideEnv: 'on' | 'off' | null;
                        saltConfigured: boolean;
                    };
                };
            };

            expect(body.success).toBe(true);
            expect(body.data.generatedAt).toBeTruthy();
            expect(body.data.tiers).toHaveProperty('procedure-categories');
            expect(body.data.tiers).toHaveProperty('pricing-doctors');
            expect(body.data.tiers).toHaveProperty('section-backgrounds');
            expect(body.data.tiers).toHaveProperty('price-list');

            // Phase 6 fields
            expect(body.data.rollout).toEqual(
                expect.objectContaining({
                    orchestratorCount: expect.any(Number),
                    legacyCount: expect.any(Number),
                    total: expect.any(Number),
                    orchestratorRatio: expect.any(Number),
                })
            );
            expect(body.data.rolloutConfig).toEqual(
                expect.objectContaining({
                    percent: expect.any(Number),
                    saltConfigured: expect.any(Boolean),
                })
            );
        });

        it('surfaces rollout counters after rollout decisions have been recorded', async () => {
            const { recordRolloutDecision } = await import(
                '@/server/observability/priceListObservability'
            );
            recordRolloutDecision({
                codePath: 'orchestrator',
                percent: 25,
                source: 'percentage-bucket',
                locale: 'pl',
            });
            recordRolloutDecision({
                codePath: 'legacy',
                percent: 25,
                source: 'percentage-bucket',
                locale: 'pl',
            });
            recordRolloutDecision({
                codePath: 'legacy',
                percent: 25,
                source: 'percentage-bucket',
                locale: 'pl',
            });

            const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

            const request = new NextRequest(
                'https://amc.test/api/internal/cennik-cache-stats'
            );
            const response = await GET(request);
            const body = (await response.json()) as {
                data: {
                    rollout: {
                        orchestratorCount: number;
                        legacyCount: number;
                        total: number;
                        orchestratorRatio: number;
                    };
                };
            };

            expect(body.data.rollout.orchestratorCount).toBe(1);
            expect(body.data.rollout.legacyCount).toBe(2);
            expect(body.data.rollout.total).toBe(3);
            expect(body.data.rollout.orchestratorRatio).toBeCloseTo(1 / 3, 5);
        });

        it('reflects ORCHESTRATOR_ROLLOUT_PERCENT in rolloutConfig', async () => {
            vi.stubEnv('ORCHESTRATOR_ROLLOUT_PERCENT', '25');
            vi.stubEnv('ORCHESTRATOR_ROLLOUT_OVERRIDE', '');
            vi.stubEnv('ORCHESTRATOR_ROLLOUT_SALT', 'canary-2026-04');

            try {
                vi.resetModules();
                const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

                const request = new NextRequest(
                    'https://amc.test/api/internal/cennik-cache-stats'
                );
                const response = await GET(request);
                const body = (await response.json()) as {
                    data: {
                        rolloutConfig: {
                            percent: number;
                            overrideEnv: 'on' | 'off' | null;
                            saltConfigured: boolean;
                        };
                    };
                };

                expect(body.data.rolloutConfig.percent).toBe(25);
                expect(body.data.rolloutConfig.overrideEnv).toBeNull();
                expect(body.data.rolloutConfig.saltConfigured).toBe(true);
            } finally {
                vi.unstubAllEnvs();
            }
        });

        it('fails closed with 401 in production when INTERNAL_METRICS_TOKEN is unset', async () => {
            vi.stubEnv('NODE_ENV', 'production');
            vi.stubEnv('INTERNAL_METRICS_TOKEN', '');

            try {
                vi.resetModules();
                const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

                const request = new NextRequest(
                    'https://amc.test/api/internal/cennik-cache-stats'
                );
                const response = await GET(request);

                expect(response.status).toBe(401);
            } finally {
                vi.unstubAllEnvs();
            }
        });

        it('accepts a matching x-internal-token in production', async () => {
            vi.stubEnv('NODE_ENV', 'production');
            vi.stubEnv('INTERNAL_METRICS_TOKEN', 'secret-42');

            try {
                vi.resetModules();
                const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

                const request = new NextRequest(
                    'https://amc.test/api/internal/cennik-cache-stats',
                    {
                        headers: { 'x-internal-token': 'secret-42' },
                    }
                );
                const response = await GET(request);

                expect(response.status).toBe(200);
            } finally {
                vi.unstubAllEnvs();
            }
        });

        it('rejects a mismatched x-internal-token in production with 401', async () => {
            vi.stubEnv('NODE_ENV', 'production');
            vi.stubEnv('INTERNAL_METRICS_TOKEN', 'secret-42');

            try {
                vi.resetModules();
                const { GET } = await import('@/app/api/internal/cennik-cache-stats/route');

                const request = new NextRequest(
                    'https://amc.test/api/internal/cennik-cache-stats',
                    {
                        headers: { 'x-internal-token': 'nope' },
                    }
                );
                const response = await GET(request);

                expect(response.status).toBe(401);
            } finally {
                vi.unstubAllEnvs();
            }
        });
    });
});
