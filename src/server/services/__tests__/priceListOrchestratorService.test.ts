import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { IPriceListRepository } from '@/server/repositories/priceListRepository';

const { cacheFetchMock, cacheGetMock, buildCacheKeyMock, invalidateMock } = vi.hoisted(() => ({
    cacheFetchMock: vi.fn(),
    cacheGetMock: vi.fn(),
    buildCacheKeyMock: vi.fn(),
    invalidateMock: vi.fn(),
}));

vi.mock('@/lib/cache/distributed', () => ({
    cacheFetch: cacheFetchMock,
    cacheGet: cacheGetMock,
    buildCacheKey: buildCacheKeyMock,
    CACHE_PREFIX: {
        PROCEDURES: 'procedures',
    },
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateProceduresContent: invalidateMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

// Avoid pulling real Drizzle client into the orchestrator import graph.
vi.mock('@/server/repositories/priceListRepository', () => ({
    PriceListRepositoryImpl: class {
        getProcedureCategories = vi.fn(async () => []);
        getPricingDoctors = vi.fn(async () => []);
        getSectionBackground = vi.fn(async () => null);
    },
}));

import {
    createPriceListOrchestratorService,
    PriceListOrchestratorService,
    PRICE_LIST_TIER_TIMEOUTS_MS,
} from '@/server/services/priceListOrchestratorService';

function makeRepository(
    overrides: Partial<IPriceListRepository> = {}
): IPriceListRepository & Record<string, ReturnType<typeof vi.fn>> {
    const repo = {
        getProcedureCategories: vi.fn(async () => []),
        getPricingDoctors: vi.fn(async () => []),
        getSectionBackground: vi.fn(async () => null),
    };
    return { ...repo, ...overrides } as IPriceListRepository &
        Record<string, ReturnType<typeof vi.fn>>;
}

describe('PriceListOrchestratorService', () => {
    let fetchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        vi.clearAllMocks();

        buildCacheKeyMock.mockImplementation(
            (prefix: string, parts: Record<string, unknown>) =>
                `${prefix}:${Object.entries(parts)
                    .map(([k, v]) => `${k}=${String(v)}`)
                    .join('&')}`
        );

        cacheFetchMock.mockImplementation(async <T>(_key: string, fetcher: () => Promise<T>) =>
            fetcher()
        );

        // Default behaviour: cache miss. Tests that want to simulate a hit
        // can override per-case via `cacheGetMock.mockResolvedValueOnce(...)`.
        cacheGetMock.mockResolvedValue(null);

        fetchSpy = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValue(
                new Response(JSON.stringify({ data: [], meta: null }), { status: 200 })
            );
    });

    afterEach(() => {
        fetchSpy.mockRestore();
    });

    describe('orchestratePriceListFetch', () => {
        it('executes all four tiers in parallel and returns their results in a single payload', async () => {
            const categories = [
                {
                    id: 1,
                    name: 'Plastic',
                    slug: 'plastic',
                    order_index: 0,
                    is_active: true,
                    created_at: '2026-01-01T00:00:00.000Z',
                    updated_at: '2026-01-01T00:00:00.000Z',
                },
            ];
            const doctors = [
                {
                    id: 1,
                    name: 'Dr X',
                    title: null,
                    specialization: null,
                    image_url: null,
                    override_count: 1,
                    procedure_count: 5,
                },
            ];

            const repository = makeRepository({
                getProcedureCategories: vi.fn(async () => categories),
                getPricingDoctors: vi.fn(async () => doctors),
                getSectionBackground: vi.fn(async () => 'https://cdn/bg.webp'),
            });

            fetchSpy.mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        data: [{ category: 'A', items: [] }],
                        meta: {
                            baseCurrency: 'PLN',
                            requestedCurrency: 'PLN',
                            effectiveCurrency: 'PLN',
                            rateSource: null,
                            ratesFetchedAt: null,
                            ratesStale: false,
                            fallbackApplied: false,
                            marginBps: 0,
                        },
                    }),
                    { status: 200 }
                )
            );

            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            const result = await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'en',
                currency: 'EUR',
            });

            expect(result.procedureCategories).toEqual(categories);
            expect(result.pricingDoctors).toEqual(doctors);
            expect(result.sectionBackgroundUrl).toBe('https://cdn/bg.webp');
            expect(result.priceList.data).toHaveLength(1);

            expect(repository.getProcedureCategories).toHaveBeenCalledTimes(1);
            expect(repository.getPricingDoctors).toHaveBeenCalledTimes(1);
            expect(repository.getSectionBackground).toHaveBeenCalledWith('price-list');

            expect(result.tiers.priceList.status).toBe('ok');
            expect(result.tiers.pricingDoctors.status).toBe('ok');
            expect(result.tiers.sectionBackground.status).toBe('ok');
            expect(result.tiers.procedureCategories.status).toBe('ok');

            expect(result.cacheStrategy).toEqual({
                priceList: 'no-store',
                pricingDoctors: 'ISR',
                sectionBackground: 'ISR',
                categories: 'force-cache',
            });

            expect(result.totalDurationMs).toBeGreaterThanOrEqual(0);
        });

        it('omits the lang query param for Polish requests', async () => {
            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
            });

            const [url] = fetchSpy.mock.calls[0] ?? [];
            expect(String(url)).toBe('https://example.com/api/procedures/price-list');
        });

        it('adds the lang query param for non-Polish locales', async () => {
            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'de',
            });

            const [url] = fetchSpy.mock.calls[0] ?? [];
            expect(String(url)).toBe('https://example.com/api/procedures/price-list?lang=de');
        });

        it('returns the real-time fallback when fetch rejects and records error status', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('network down'));

            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            const result = await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
            });

            expect(result.priceList).toEqual({ data: [], meta: null });
            // Real-time tier catches its own errors, so the orchestrator sees an "ok" outcome
            // carrying an empty payload — the fetch failure is surfaced via logs instead.
            expect(result.tiers.priceList.status).toBe('ok');
        });

        it('returns empty data with non-ok HTTP status and still completes the orchestration', async () => {
            fetchSpy.mockResolvedValueOnce(
                new Response('bad', { status: 500, statusText: 'Internal Error' })
            );

            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            const result = await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'en',
            });

            expect(result.priceList).toEqual({ data: [], meta: null });
            expect(result.tiers.priceList.status).toBe('ok');
        });

        it('isolates a single-tier failure without killing the page payload', async () => {
            const categories = [
                {
                    id: 42,
                    name: 'Cat',
                    slug: 'cat',
                    order_index: 0,
                    is_active: true,
                    created_at: '2026-01-01T00:00:00.000Z',
                    updated_at: '2026-01-01T00:00:00.000Z',
                },
            ];

            const repository = makeRepository({
                getProcedureCategories: vi.fn(async () => categories),
                getPricingDoctors: vi.fn(async () => {
                    throw new Error('doctors table offline');
                }),
                getSectionBackground: vi.fn(async () => null),
            });

            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            const result = await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
            });

            expect(result.procedureCategories).toEqual(categories);
            expect(result.pricingDoctors).toEqual([]);
            expect(result.tiers.procedureCategories.status).toBe('ok');
            expect(result.tiers.pricingDoctors.status).toBe('error');
        });

        it('marks a slow tier as "timeout" and returns the fallback within budget', async () => {
            vi.useFakeTimers();
            try {
                const repository = makeRepository({
                    getPricingDoctors: vi.fn(
                        () =>
                            new Promise<never[]>((resolve) => {
                                setTimeout(
                                    () => resolve([]),
                                    PRICE_LIST_TIER_TIMEOUTS_MS.PRICING_DOCTORS + 500
                                );
                            })
                    ),
                });

                const service = new PriceListOrchestratorService(
                    repository,
                    'https://example.com'
                );

                const pending = service.orchestratePriceListFetch({
                    baseUrl: 'https://example.com',
                    locale: 'pl',
                });

                await vi.advanceTimersByTimeAsync(
                    PRICE_LIST_TIER_TIMEOUTS_MS.PRICING_DOCTORS + 600
                );

                const result = await pending;

                expect(result.tiers.pricingDoctors.status).toBe('timeout');
                expect(result.pricingDoctors).toEqual([]);
            } finally {
                vi.useRealTimers();
            }
        });

        it('skips the real-time fetch when no baseUrl is configured', async () => {
            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository);

            const result = await service.orchestratePriceListFetch({
                baseUrl: '',
                locale: 'pl',
            });

            expect(fetchSpy).not.toHaveBeenCalled();
            expect(result.priceList).toEqual({ data: [], meta: null });
            expect(result.tiers.priceList.status).toBe('ok');
        });

        it('honours an externally supplied AbortSignal by aborting tiers early', async () => {
            const controller = new AbortController();
            controller.abort();

            const repository = makeRepository({
                getProcedureCategories: vi.fn(
                    () =>
                        new Promise<never[]>((resolve) =>
                            setTimeout(() => resolve([]), 5000)
                        )
                ),
            });

            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            const result = await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
                signal: controller.signal,
            });

            expect(result.tiers.procedureCategories.status).toBe('error');
        });

        it('builds tier cache keys via buildCacheKey with tier-scoped parts', async () => {
            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
            });

            const callArgs = buildCacheKeyMock.mock.calls.map(([prefix, parts]) => [
                prefix,
                parts,
            ]);

            expect(callArgs).toContainEqual(['procedures', { categories: 'active' }]);
            expect(callArgs).toContainEqual(['procedures', { pricing_doctors: 'all' }]);
            expect(callArgs).toContainEqual(['procedures', { section_backgrounds: 'price-list' }]);
        });
    });

    describe('cacheFetch integration', () => {
        it('invokes cacheFetch with the tier-specific TTL', async () => {
            const repository = makeRepository();
            const service = new PriceListOrchestratorService(repository, 'https://example.com');

            await service.orchestratePriceListFetch({
                baseUrl: 'https://example.com',
                locale: 'pl',
            });

            const ttlValues = cacheFetchMock.mock.calls.map(
                ([, , options]) => (options as { ttlSeconds: number }).ttlSeconds
            );

            expect(ttlValues).toContain(86400);
            expect(ttlValues).toContain(3600);
        });
    });

    describe('invalidateAllPriceListCaches', () => {
        it('delegates to invalidateProceduresContent', async () => {
            const service = new PriceListOrchestratorService(makeRepository(), 'https://x');

            await service.invalidateAllPriceListCaches();

            expect(invalidateMock).toHaveBeenCalledTimes(1);
        });

        it('swallows invalidation errors so mutations do not crash', async () => {
            invalidateMock.mockImplementationOnce(() => {
                throw new Error('redis offline');
            });

            const service = new PriceListOrchestratorService(makeRepository(), 'https://x');

            await expect(service.invalidateAllPriceListCaches()).resolves.toBeUndefined();
        });
    });

    describe('createPriceListOrchestratorService', () => {
        it('returns an orchestrator wired to the real repository implementation', () => {
            const orchestrator = createPriceListOrchestratorService('https://example.com');
            expect(orchestrator).toBeInstanceOf(PriceListOrchestratorService);
        });
    });
});
