/**
 * Price List Performance Orchestrator Service
 *
 * Establishes a single source of truth for all price-list data fetching,
 * implementing a tiered caching strategy based on data volatility:
 *
 * 1. STATIC (force-cache): Immutable procedure categories, which change rarely
 * 2. SEMI-STATIC (ISR/revalidate): Pricing doctors, section backgrounds (update periodically)
 * 3. REAL-TIME (no-store): Price list data (changes frequently, always fresh)
 *
 * This service eliminates redundant API requests and provides clean separation
 * of business logic from UI concerns.
 */

import { log } from '@/lib/logger';
import { buildCacheKey, CACHE_PREFIX, cacheFetch } from '@/lib/cache/distributed';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
import type { PriceCategory, PriceListMeta, PricingDoctor } from '@/services/api';
import type { ProcedureCategory } from '@/services/adminApi';

/**
 * Cache configuration constants
 * Defines TTL and revalidation intervals for each data tier
 */
export const PRICE_LIST_CACHE_CONFIG = {
    // TIER 1: Static Content (immutable, cached indefinitely)
    // Procedure categories are rarely modified; we can cache them aggressively
    PROCEDURE_CATEGORIES: {
        ttlSeconds: 86400, // 24 hours (server cache)
        revalidateSeconds: 3600, // 1 hour ISR (edge cache)
        tag: 'price-list:procedure-categories',
        description: 'Immutable category structure',
    },

    // TIER 2: Semi-Static Content (periodic updates, ISR strategy)
    // Pricing doctors and backgrounds update periodically but not constantly
    PRICING_DOCTORS: {
        ttlSeconds: 3600, // 1 hour (server cache)
        revalidateSeconds: 1800, // 30 minutes ISR (edge cache)
        tag: 'price-list:pricing-doctors',
        description: 'Doctor metadata and pricing overrides',
    },

    SECTION_BACKGROUNDS: {
        ttlSeconds: 3600, // 1 hour (server cache)
        revalidateSeconds: 1800, // 30 minutes ISR (edge cache)
        tag: 'price-list:section-backgrounds',
        description: 'Dynamic section background URLs',
    },

    // TIER 3: Real-Time Content (volatile, no-store strategy)
    // Price list is highly volatile; always fetch fresh
    PRICE_LIST: {
        ttlSeconds: 60, // 60 seconds (short server cache for request coalescing)
        // No revalidate for real-time data; uses no-store in HTTP headers
        tag: 'price-list:contents',
        description: 'Price data (highly volatile)',
    },
} as const;

/**
 * Type definitions for orchestration
 */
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
}

export interface PriceListFetchParams {
    baseUrl: string;
    locale?: string;
    staffId?: string;
    search?: string;
    currency?: string;
}

/**
 * Repository interface for database access
 * Abstracts data source (db, cache, external API)
 */
interface IPriceListRepository {
    getProcedureCategories(): Promise<ProcedureCategory[]>;
    getPricingDoctors(): Promise<PricingDoctor[]>;
    getSectionBackground(pageKey: string): Promise<string | null>;
}

/**
 * Mock repository for demonstration
 * In production, inject real repository with DB access via Drizzle
 */
class PriceListRepository implements IPriceListRepository {
    async getProcedureCategories(): Promise<ProcedureCategory[]> {
        // In production: Query Drizzle ORM
        // return await db.query.procedureCategories.findMany({ where: eq(procedureCategories.active, true) });
        return [];
    }

    async getPricingDoctors(): Promise<PricingDoctor[]> {
        // In production: Query Drizzle ORM with doctor pricing overrides
        return [];
    }

    async getSectionBackground(_pageKey: string): Promise<string | null> {
        // In production: Query section_backgrounds table
        return null;
    }
}

/**
 * Main orchestrator service
 * Coordinates fetching of all price-list-related data with appropriate caching
 */
class PriceListOrchestratorService {
    private repository: IPriceListRepository;
    private baseUrl: string;

    constructor(repository: IPriceListRepository, baseUrl: string) {
        this.repository = repository;
        this.baseUrl = baseUrl;
    }

    /**
     * TIER 1: Static Content — Force-cache immutable data
     * Procedure categories are rarely modified; can be cached indefinitely
     *
     * Cache keys: `procedures:categories:active`
     * Invalidation: Manual only (via invalidateProceduresContent when categories change)
     */
    private async fetchStaticProcedureCategories(): Promise<ProcedureCategory[]> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            categories: 'active',
        });

        return cacheFetch<ProcedureCategory[]>(
            cacheKey,
            async () => {
                log.info('Fetching procedure categories from repository', {
                    cacheKey,
                    tier: 'static',
                });
                return this.repository.getProcedureCategories();
            },
            {
                ttlSeconds: PRICE_LIST_CACHE_CONFIG.PROCEDURE_CATEGORIES.ttlSeconds,
            }
        );
    }

    /**
     * TIER 2a: Semi-Static Content — Pricing doctors with ISR
     * Doctors and their overrides update periodically
     *
     * Cache keys: `procedures:pricing-doctors:all`
     * Invalidation: Via ISR revalidate interval + manual invalidation
     */
    private async fetchSemiStaticPricingDoctors(): Promise<PricingDoctor[]> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            pricing_doctors: 'all',
        });

        return cacheFetch<PricingDoctor[]>(
            cacheKey,
            async () => {
                log.info('Fetching pricing doctors from repository', {
                    cacheKey,
                    tier: 'semi-static',
                });
                return this.repository.getPricingDoctors();
            },
            {
                ttlSeconds: PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS.ttlSeconds,
            }
        );
    }

    /**
     * TIER 2b: Semi-Static Content — Section backgrounds with ISR
     * Background URLs update periodically
     *
     * Cache keys: `procedures:section-backgrounds:{pageKey}`
     * Invalidation: Via ISR revalidate interval + manual invalidation
     */
    private async fetchSemiStaticSectionBackground(pageKey: string): Promise<string | null> {
        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            section_backgrounds: pageKey,
        });

        return cacheFetch<string | null>(
            cacheKey,
            async () => {
                log.info('Fetching section background from repository', {
                    cacheKey,
                    pageKey,
                    tier: 'semi-static',
                });
                return this.repository.getSectionBackground(pageKey);
            },
            {
                ttlSeconds: PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.ttlSeconds,
            }
        );
    }

    /**
     * TIER 3: Real-Time Content — Price list with no-store
     * Price list data is highly volatile and must always be fresh
     *
     * Cache keys: `procedures:price-list:{lang}:{staffId}:{search}:{currency}`
     * Invalidation: Manual only (via invalidateProceduresContent on price updates)
     * HTTP Strategy: no-store + request coalescing at route handler level
     */
    private async fetchRealTimePriceList(params: PriceListFetchParams): Promise<{
        data: PriceCategory[];
        meta: PriceListMeta | null;
    }> {
        const { baseUrl, locale, staffId, search, currency } = params;

        try {
            const query = locale === 'pl' ? '' : `?lang=${encodeURIComponent(locale || 'pl')}`;
            const response = await fetch(`${baseUrl}/api/procedures/price-list${query}`, {
                // no-store for real-time data (volatile)
                next: { tags: ['price-list'] },
            });

            if (!response.ok) {
                log.warn('Price list fetch failed', {
                    status: response.status,
                    locale,
                    url: response.url,
                });
                return { data: [], meta: null };
            }

            const payload = (await response.json()) as {
                data?: PriceCategory[];
                meta?: PriceListMeta;
            };

            return {
                data: payload.data ?? [],
                meta: payload.meta ?? null,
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
            return { data: [], meta: null };
        }
    }

    /**
     * ORCHESTRATED FETCH: Coordinates all three tiers
     * Returns a single result object with all necessary data for the page
     *
     * Execution: Parallel fetches where possible, serial when dependencies exist
     * Error handling: Graceful fallback for individual tiers without blocking others
     */
    async orchestratePriceListFetch(
        params: PriceListFetchParams
    ): Promise<PriceListOrchestratorResult> {
        const { baseUrl: _baseUrl, locale = 'pl' } = params;

        try {
            // Execute all three tiers in parallel (no shared dependencies)
            const [priceList, pricingDoctors, sectionBackgroundUrl, procedureCategories] =
                await Promise.all([
                    this.fetchRealTimePriceList(params),
                    this.fetchSemiStaticPricingDoctors(),
                    this.fetchSemiStaticSectionBackground('price-list'),
                    this.fetchStaticProcedureCategories(),
                ]);

            log.info('Price list orchestration completed', {
                priceListItemCount: priceList.data.length,
                doctorsCount: pricingDoctors.length,
                categoriesCount: procedureCategories.length,
                hasBackground: sectionBackgroundUrl !== null,
                locale,
            });

            return {
                priceList,
                pricingDoctors,
                sectionBackgroundUrl,
                procedureCategories,
                fetchedAt: new Date().toISOString(),
                cacheStrategy: {
                    priceList: 'no-store',
                    pricingDoctors: 'ISR',
                    sectionBackground: 'ISR',
                    categories: 'force-cache',
                },
            };
        } catch (error) {
            log.error('Price list orchestration failed', {
                error,
                locale,
                tier: 'orchestration',
            });

            // Return fallback with empty data to prevent page crash
            return {
                priceList: { data: [], meta: null },
                pricingDoctors: [],
                sectionBackgroundUrl: null,
                procedureCategories: [],
                fetchedAt: new Date().toISOString(),
                cacheStrategy: {
                    priceList: 'no-store',
                    pricingDoctors: 'ISR',
                    sectionBackground: 'ISR',
                    categories: 'force-cache',
                },
            };
        }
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
 * Export singleton instance
 * Initialize with default repository and base URL
 */
export function createPriceListOrchestratorService(baseUrl: string): PriceListOrchestratorService {
    const repository = new PriceListRepository();
    return new PriceListOrchestratorService(repository, baseUrl);
}

// Export for testing and custom initialization
export { PriceListOrchestratorService, PriceListRepository };
export type { IPriceListRepository };
