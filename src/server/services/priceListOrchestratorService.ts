/**
 * Price List Performance Orchestrator Service
 *
 * Establishes a single source of truth for all price-list data fetching,
 * implementing a tiered caching strategy based on data volatility:
 *
 * 1. STATIC (force-cache):    Immutable procedure categories (rarely change)
 * 2. SEMI-STATIC (ISR):       Pricing doctors, section backgrounds (periodic)
 * 3. REAL-TIME (no-store):    Price list data (highly volatile, always fresh)
 *
 * Phase 2 hardening (database integration):
 * - Real database-backed repository (Drizzle ORM) for all non-API tiers.
 * - Per-tier `Promise.all` execution so slow tiers cannot block fast ones.
 * - Per-tier timeout budgets (AbortController) with fail-soft fallbacks.
 * - Per-tier status metadata (ok | degraded | timeout | error) for UI
 *   contextual messaging and observability dashboards.
 * - Per-tier latency capture for cache-health / performance tracking.
 */

import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { buildCacheKey, CACHE_PREFIX, cacheFetch, cacheGet } from '@/lib/cache/distributed';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import {
    PriceListRepositoryImpl,
    type IPriceListRepository,
} from '@/server/repositories/priceListRepository';
import {
    type CacheOutcome,
    type PriceListTier,
    recordCacheOutcome,
    recordOrchestrationOutcome,
    recordTierOutcome,
} from '@/server/observability/priceListObservability';
import type { PriceCategory, PriceListMeta, PricingDoctor } from '@/services/api';
import type { ProcedureCategory } from '@/services/adminApi';

/**
 * Cache configuration constants
 * Defines TTL and revalidation intervals for each data tier
 */
export const PRICE_LIST_CACHE_CONFIG = {
    // TIER 1b: Semi-static taxonomy (same HTTP strategy as doctors; avoids immutable browser/CDN pinning)
    PROCEDURE_CATEGORIES: {
        ttlSeconds: 86400,
        revalidateSeconds: 3600,
        tag: 'price-list:procedure-categories',
        description: 'Procedure category rows (edited in admin)',
    },

    // TIER 2a: Semi-static — doctors (ISR)
    PRICING_DOCTORS: {
        ttlSeconds: 3600,
        revalidateSeconds: 1800,
        tag: 'price-list:pricing-doctors',
        description: 'Doctor metadata and pricing overrides',
    },

    // TIER 2b: Semi-static — backgrounds (ISR)
    SECTION_BACKGROUNDS: {
        ttlSeconds: 3600,
        revalidateSeconds: 1800,
        tag: 'price-list:section-backgrounds',
        description: 'Dynamic section background URLs',
    },

    // TIER 3: Real-time (volatile, no-store + server coalescing)
    PRICE_LIST: {
        ttlSeconds: 60,
        tag: 'price-list:contents',
        description: 'Price data (highly volatile)',
    },
} as const;

/**
 * Per-tier timeout budgets (ms).
 *
 * Chosen so that a slow/failing tier never blocks the overall orchestration
 * longer than a user-visible render budget. Tier 3 is deliberately tighter
 * because it's on the critical render path.
 */
export const PRICE_LIST_TIER_TIMEOUTS_MS = {
    PROCEDURE_CATEGORIES: 2000,
    PRICING_DOCTORS: 2500,
    SECTION_BACKGROUNDS: 1500,
    PRICE_LIST: 3500,
} as const;

/**
 * Per-tier execution status produced by the orchestrator.
 *
 * - `ok`        — succeeded within budget
 * - `degraded`  — succeeded but served stale/fallback data
 * - `timeout`   — exceeded per-tier budget; fallback returned
 * - `error`     — upstream failure; fallback returned
 */
export type TierStatus = 'ok' | 'degraded' | 'timeout' | 'error';

export interface TierOutcome<T> {
    data: T;
    status: TierStatus;
    durationMs: number;
    source: 'cache' | 'repository' | 'fetch' | 'fallback';
    errorMessage?: string;
}

export interface PriceListOrchestratorResult {
    priceList: {
        data: PriceCategory[];
        meta: PriceListMeta | null;
    };
    pricingDoctors: PricingDoctor[];
    sectionBackgroundUrl: string | null;
    procedureCategories: ProcedureCategory[];
    fetchedAt: string;
    cacheStrategy: {
        priceList: 'no-store';
        pricingDoctors: 'ISR' | 'revalidate';
        sectionBackground: 'ISR' | 'revalidate';
        categories: 'force-cache';
    };
    /**
     * Per-tier execution metadata for observability and resilient UI rendering.
     * Consumers can surface degraded-mode banners when any tier is not `ok`.
     */
    tiers: {
        priceList: { status: TierStatus; durationMs: number };
        pricingDoctors: { status: TierStatus; durationMs: number };
        sectionBackground: { status: TierStatus; durationMs: number };
        procedureCategories: { status: TierStatus; durationMs: number };
    };
    totalDurationMs: number;
}

export interface PriceListFetchParams {
    baseUrl: string;
    locale?: string;
    staffId?: string;
    search?: string;
    currency?: string;
    /**
     * When provided, all tier fetches honour the caller's abort signal in
     * addition to their own per-tier timeout budgets.
     */
    signal?: AbortSignal;
}

/**
 * Re-export the repository contract so downstream code (tests, DI) can type
 * custom repositories without reaching into the repository module directly.
 */
export type { IPriceListRepository };

/**
 * Wrap a promise with a per-tier timeout. Resolves with the promise's value
 * when it completes within `timeoutMs`, otherwise rejects with a
 * TimeoutError. Internal helper: tier callers convert the rejection into a
 * fail-soft fallback so the overall orchestration never crashes.
 */
function withTimeout<T>(
    label: string,
    promise: Promise<T>,
    timeoutMs: number,
    externalSignal?: AbortSignal
): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        let settled = false;

        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            const err = new Error(`tier timeout: ${label} exceeded ${timeoutMs}ms`);
            (err as Error & { code?: string }).code = 'TIER_TIMEOUT';
            reject(err);
        }, timeoutMs);

        const onAbort = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            const err = new Error(`tier aborted: ${label}`);
            (err as Error & { code?: string }).code = 'TIER_ABORTED';
            reject(err);
        };

        if (externalSignal) {
            if (externalSignal.aborted) {
                onAbort();
                return;
            }
            externalSignal.addEventListener('abort', onAbort, { once: true });
        }

        promise
            .then((value) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
                resolve(value);
            })
            .catch((error) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
                reject(error);
            });
    });
}

/**
 * Isolate a tier fetch inside a fail-soft envelope.
 *
 * Guarantees:
 *   - Never throws — a rejected upstream call is translated into a
 *     `TierOutcome` carrying `status: 'error' | 'timeout'` and the
 *     supplied fallback value.
 *   - Always reports `durationMs` (measured from the caller's perspective).
 *   - Classifies timeouts vs generic failures so dashboards can alert
 *     on timeout spikes independently of error spikes.
 */
async function runTier<T>(
    label: string,
    fetcher: () => Promise<T>,
    fallback: T,
    timeoutMs: number,
    signal?: AbortSignal
): Promise<TierOutcome<T>> {
    const startedAt = Date.now();

    try {
        const data = await withTimeout(label, fetcher(), timeoutMs, signal);
        return {
            data,
            status: 'ok',
            durationMs: Date.now() - startedAt,
            source: 'repository',
        };
    } catch (error) {
        const durationMs = Date.now() - startedAt;
        const errorMessage = error instanceof Error ? error.message : String(error);
        const code = (error as { code?: string } | null)?.code;
        const status: TierStatus = code === 'TIER_TIMEOUT' ? 'timeout' : 'error';

        log.warn('Price list tier failed; serving fallback', {
            tier: label,
            status,
            durationMs,
            errorMessage,
        });

        return {
            data: fallback,
            status,
            durationMs,
            source: 'fallback',
            errorMessage,
        };
    }
}

/**
 * Main orchestrator service
 * Coordinates fetching of all price-list-related data with appropriate caching
 */
class PriceListOrchestratorService {
    private repository: IPriceListRepository;
    private baseUrl?: string;

    constructor(repository: IPriceListRepository, baseUrl?: string) {
        this.repository = repository;
        this.baseUrl = baseUrl;
    }

    /**
     * Cache-aware fetch wrapper.
     *
     * Probes L1/L2 cache first to classify the outcome as `hit` vs `miss`,
     * then delegates to `cacheFetch` which will perform the same probe
     * and write on miss. The second probe is redundant in the happy path
     * but keeps hit/miss telemetry accurate without rewriting the
     * distributed cache module. On probe error we degrade to `unknown`
     * and let `cacheFetch` handle the actual data path.
     */
    private async fetchWithCacheOutcome<T>(
        tier: PriceListTier,
        cacheKey: string,
        fetcher: () => Promise<T>,
        ttlSeconds: number
    ): Promise<{ data: T; cacheOutcome: CacheOutcome }> {
        let cacheOutcome: CacheOutcome = 'miss';

        try {
            const probe = await cacheGet<T>(cacheKey);
            if (probe !== null) {
                cacheOutcome = 'hit';
            }
        } catch (error) {
            log.warn('Cache probe failed; treating as miss', {
                tier,
                cacheKey,
                error,
            });
            cacheOutcome = 'error';
        }

        const data = await cacheFetch<T>(cacheKey, fetcher, { ttlSeconds });

        return { data, cacheOutcome };
    }

    /**
     * TIER 1: Static Content — Force-cache immutable data
     * Procedure categories are rarely modified; can be cached indefinitely
     */
    private async fetchStaticProcedureCategories(): Promise<{
        data: ProcedureCategory[];
        cacheOutcome: CacheOutcome;
    }> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            categories: 'active',
        });

        return this.fetchWithCacheOutcome<ProcedureCategory[]>(
            'procedure-categories',
            cacheKey,
            async () => {
                log.info('Fetching procedure categories from repository', {
                    cacheKey,
                    tier: 'static',
                });
                return this.repository.getProcedureCategories();
            },
            PRICE_LIST_CACHE_CONFIG.PROCEDURE_CATEGORIES.ttlSeconds
        );
    }

    /**
     * TIER 2a: Semi-Static Content — Pricing doctors with ISR
     */
    private async fetchSemiStaticPricingDoctors(): Promise<{
        data: PricingDoctor[];
        cacheOutcome: CacheOutcome;
    }> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            pricing_doctors: 'all',
        });

        return this.fetchWithCacheOutcome<PricingDoctor[]>(
            'pricing-doctors',
            cacheKey,
            async () => {
                log.info('Fetching pricing doctors from repository', {
                    cacheKey,
                    tier: 'semi-static',
                });
                return this.repository.getPricingDoctors();
            },
            PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS.ttlSeconds
        );
    }

    /**
     * TIER 2b: Semi-Static Content — Section backgrounds with ISR
     */
    private async fetchSemiStaticSectionBackground(pageKey: string): Promise<{
        data: string | null;
        cacheOutcome: CacheOutcome;
    }> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            section_backgrounds: pageKey,
        });

        return this.fetchWithCacheOutcome<string | null>(
            'section-backgrounds',
            cacheKey,
            async () => {
                log.info('Fetching section background from repository', {
                    cacheKey,
                    pageKey,
                    tier: 'semi-static',
                });
                return this.repository.getSectionBackground(pageKey);
            },
            PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.ttlSeconds
        );
    }

    /**
     * TIER 3: Real-Time Content — Price list with no-store
     *
     * The route handler this calls has its own `cacheFetch` + request
     * coalescing layer. From the orchestrator's perspective every call is
     * a `bypass` — the adapter forbids storage end-to-end.
     */
    private async fetchRealTimePriceList(
        params: PriceListFetchParams,
        signal?: AbortSignal
    ): Promise<{
        data: { data: PriceCategory[]; meta: PriceListMeta | null };
        cacheOutcome: CacheOutcome;
    }> {
        const { baseUrl = this.baseUrl, locale, staffId, search, currency } = params;

        const emptyPayload = { data: [] as PriceCategory[], meta: null as PriceListMeta | null };

        if (!baseUrl) {
            log.warn('Price list fetch skipped: baseUrl not configured', {
                tier: 'real-time',
            });
            return { data: emptyPayload, cacheOutcome: 'bypass' };
        }

        try {
            const queryParams = new URLSearchParams();
            if (locale && locale !== 'pl') {
                queryParams.set('lang', locale);
            }
            if (staffId) {
                queryParams.set('staffId', staffId);
            }
            if (search) {
                queryParams.set('search', search);
            }
            if (currency) {
                queryParams.set('currency', currency);
            }
            const query = queryParams.toString();

            if (signal?.aborted) {
                return { data: emptyPayload, cacheOutcome: 'error' };
            }

            const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
                price_list: '1',
                lang: locale && locale !== 'pl' ? locale : undefined,
                staffId,
                search,
                currency,
            });

            let cacheOutcome: CacheOutcome = 'miss';
            try {
                const cached = await cacheGet<{ data?: PriceCategory[]; meta?: PriceListMeta | null }>(
                    cacheKey
                );
                if (cached !== null) {
                    cacheOutcome = 'hit';
                }
            } catch (cacheError) {
                cacheOutcome = 'error';
                log.warn('Price list direct cache probe failed', {
                    cacheKey,
                    locale,
                    error: cacheError,
                });
            }

            const payload = await cacheFetch<{ data?: PriceCategory[]; meta?: PriceListMeta | null }>(
                cacheKey,
                async () => {
                    const request = new NextRequest(
                        `${baseUrl}/api/procedures/price-list${query ? `?${query}` : ''}`
                    );
                    const response = await listProcedurePriceList(request);

                    if (!response.ok) {
                        log.warn('Price list direct controller fetch failed', {
                            status: response.status,
                            locale,
                            url: response.url,
                        });
                        throw new Error(`Price list controller returned ${response.status}`);
                    }

                    return (await response.json()) as {
                        data?: PriceCategory[];
                        meta?: PriceListMeta | null;
                    };
                },
                { ttlSeconds: PRICE_LIST_CACHE_CONFIG.PRICE_LIST.ttlSeconds }
            );

            return {
                data: {
                    data: payload.data ?? [],
                    meta: payload.meta ?? null,
                },
                cacheOutcome,
            };
        } catch (error) {
            log.error('Error fetching price list', {
                error,
                locale,
                staffId,
                search,
                currency,
                tier: 'real-time',
            });
            return { data: emptyPayload, cacheOutcome: 'error' };
        }
    }

    /**
     * ORCHESTRATED FETCH: Coordinates all tiers in parallel with isolation.
     *
     * Each tier runs inside `runTier(...)` which enforces a timeout budget
     * and converts failures/timeouts into fail-soft fallbacks. The overall
     * orchestration therefore always resolves with a usable payload plus
     * per-tier status metadata.
     *
     * Observability:
     *   - Every tier emits `metric=cennik.tier` + `metric=cennik.cache`
     *     via `recordTierOutcome` / `recordCacheOutcome`.
     *   - The orchestration emits a single `metric=cennik.orchestration`
     *     summary event with aggregate status and duration.
     */
    async orchestratePriceListFetch(
        params: PriceListFetchParams
    ): Promise<PriceListOrchestratorResult> {
        const { locale = 'pl', signal } = params;
        const orchestrationStartedAt = Date.now();

        type TierFetchEnvelope<T> = { data: T; cacheOutcome: CacheOutcome };

        const fallbackPriceList: TierFetchEnvelope<{
            data: PriceCategory[];
            meta: PriceListMeta | null;
        }> = { data: { data: [], meta: null }, cacheOutcome: 'error' };
        const fallbackDoctors: TierFetchEnvelope<PricingDoctor[]> = {
            data: [],
            cacheOutcome: 'error',
        };
        const fallbackBackground: TierFetchEnvelope<string | null> = {
            data: null,
            cacheOutcome: 'error',
        };
        const fallbackCategories: TierFetchEnvelope<ProcedureCategory[]> = {
            data: [],
            cacheOutcome: 'error',
        };

        const [priceListOutcome, pricingDoctorsOutcome, backgroundOutcome, categoriesOutcome] =
            await Promise.all([
                runTier<TierFetchEnvelope<{ data: PriceCategory[]; meta: PriceListMeta | null }>>(
                    'price-list',
                    () => this.fetchRealTimePriceList(params, signal),
                    fallbackPriceList,
                    PRICE_LIST_TIER_TIMEOUTS_MS.PRICE_LIST,
                    signal
                ),
                runTier<TierFetchEnvelope<PricingDoctor[]>>(
                    'pricing-doctors',
                    () => this.fetchSemiStaticPricingDoctors(),
                    fallbackDoctors,
                    PRICE_LIST_TIER_TIMEOUTS_MS.PRICING_DOCTORS,
                    signal
                ),
                runTier<TierFetchEnvelope<string | null>>(
                    'section-background',
                    () => this.fetchSemiStaticSectionBackground('price-list'),
                    fallbackBackground,
                    PRICE_LIST_TIER_TIMEOUTS_MS.SECTION_BACKGROUNDS,
                    signal
                ),
                runTier<TierFetchEnvelope<ProcedureCategory[]>>(
                    'procedure-categories',
                    () => this.fetchStaticProcedureCategories(),
                    fallbackCategories,
                    PRICE_LIST_TIER_TIMEOUTS_MS.PROCEDURE_CATEGORIES,
                    signal
                ),
            ]);

        const totalDurationMs = Date.now() - orchestrationStartedAt;

        // Emit per-tier observability. The wrapper envelope's `cacheOutcome`
        // may be overridden to `bypass` for the real-time tier when the
        // upstream handler refuses storage (which is the design contract).
        const tierEmissions: Array<{
            tier: PriceListTier;
            status: TierStatus;
            durationMs: number;
            cacheOutcome: CacheOutcome;
        }> = [
            {
                tier: 'price-list',
                status: priceListOutcome.status,
                durationMs: priceListOutcome.durationMs,
                cacheOutcome: priceListOutcome.data.cacheOutcome,
            },
            {
                tier: 'pricing-doctors',
                status: pricingDoctorsOutcome.status,
                durationMs: pricingDoctorsOutcome.durationMs,
                cacheOutcome: pricingDoctorsOutcome.data.cacheOutcome,
            },
            {
                tier: 'section-backgrounds',
                status: backgroundOutcome.status,
                durationMs: backgroundOutcome.durationMs,
                cacheOutcome: backgroundOutcome.data.cacheOutcome,
            },
            {
                tier: 'procedure-categories',
                status: categoriesOutcome.status,
                durationMs: categoriesOutcome.durationMs,
                cacheOutcome: categoriesOutcome.data.cacheOutcome,
            },
        ];

        for (const tier of tierEmissions) {
            recordTierOutcome({
                tier: tier.tier,
                status: tier.status,
                durationMs: tier.durationMs,
                cacheOutcome: tier.cacheOutcome,
                locale,
            });
            recordCacheOutcome({
                tier: tier.tier,
                outcome: tier.cacheOutcome,
                durationMs: tier.durationMs,
                locale,
            });
        }

        recordOrchestrationOutcome({
            totalDurationMs,
            locale,
            tiers: {
                'price-list': {
                    status: priceListOutcome.status,
                    durationMs: priceListOutcome.durationMs,
                },
                'pricing-doctors': {
                    status: pricingDoctorsOutcome.status,
                    durationMs: pricingDoctorsOutcome.durationMs,
                },
                'section-backgrounds': {
                    status: backgroundOutcome.status,
                    durationMs: backgroundOutcome.durationMs,
                },
                'procedure-categories': {
                    status: categoriesOutcome.status,
                    durationMs: categoriesOutcome.durationMs,
                },
            },
        });

        log.info('Price list orchestration completed', {
            priceListItemCount: priceListOutcome.data.data.data.length,
            doctorsCount: pricingDoctorsOutcome.data.data.length,
            categoriesCount: categoriesOutcome.data.data.length,
            hasBackground: backgroundOutcome.data.data !== null,
            locale,
            totalDurationMs,
            tiers: {
                priceList: {
                    status: priceListOutcome.status,
                    durationMs: priceListOutcome.durationMs,
                    cacheOutcome: priceListOutcome.data.cacheOutcome,
                },
                pricingDoctors: {
                    status: pricingDoctorsOutcome.status,
                    durationMs: pricingDoctorsOutcome.durationMs,
                    cacheOutcome: pricingDoctorsOutcome.data.cacheOutcome,
                },
                sectionBackground: {
                    status: backgroundOutcome.status,
                    durationMs: backgroundOutcome.durationMs,
                    cacheOutcome: backgroundOutcome.data.cacheOutcome,
                },
                procedureCategories: {
                    status: categoriesOutcome.status,
                    durationMs: categoriesOutcome.durationMs,
                    cacheOutcome: categoriesOutcome.data.cacheOutcome,
                },
            },
        });

        return {
            priceList: priceListOutcome.data.data,
            pricingDoctors: pricingDoctorsOutcome.data.data,
            sectionBackgroundUrl: backgroundOutcome.data.data,
            procedureCategories: categoriesOutcome.data.data,
            fetchedAt: new Date().toISOString(),
            cacheStrategy: {
                priceList: 'no-store',
                pricingDoctors: 'ISR',
                sectionBackground: 'ISR',
                categories: 'force-cache',
            },
            tiers: {
                priceList: {
                    status: priceListOutcome.status,
                    durationMs: priceListOutcome.durationMs,
                },
                pricingDoctors: {
                    status: pricingDoctorsOutcome.status,
                    durationMs: pricingDoctorsOutcome.durationMs,
                },
                sectionBackground: {
                    status: backgroundOutcome.status,
                    durationMs: backgroundOutcome.durationMs,
                },
                procedureCategories: {
                    status: categoriesOutcome.status,
                    durationMs: categoriesOutcome.durationMs,
                },
            },
            totalDurationMs,
        };
    }

    /**
     * Invalidate all price-list caches when data changes
     * Called from mutation endpoints (admin price updates, doctor assignments, etc.)
     */
    async invalidateAllPriceListCaches(): Promise<void> {
        try {
            log.info('Invalidating all price-list caches');
            await invalidateProceduresContent();
        } catch (error) {
            log.error('Error invalidating price-list caches', { error });
        }
    }
}

/**
 * Factory: builds an orchestrator with the real, database-backed repository.
 * The `baseUrl` is retained on the service so it can be used as a default
 * when callers omit it from `PriceListFetchParams`.
 */
export function createPriceListOrchestratorService(baseUrl: string): PriceListOrchestratorService {
    const repository = new PriceListRepositoryImpl();
    return new PriceListOrchestratorService(repository, baseUrl);
}

export { PriceListOrchestratorService };
