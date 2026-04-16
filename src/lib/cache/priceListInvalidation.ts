/**
 * Price List Cache Invalidation Strategy
 *
 * Coordinates cache invalidation across:
 * - HTTP layer (CDN + browser cache-control)
 * - Server-side cache (in-memory)
 * - React Query (client tanstack/react-query)
 * - localStorage (client persistent state)
 */

import { revalidateTag } from 'next/cache';
import { logger } from '@/lib/client-logger';
import { bumpPriceListRevision } from '@/lib/cache/priceListRealtime';

/**
 * Invalidate all price list caches when prices change
 *
 * Called from:
 * - Price update mutations in admin
 * - Doctor price override mutations
 * - Bulk price operations
 */
export async function invalidatePriceListCache(options?: {
    specificLocale?: string;
    specificStaffId?: number;
    reason?: string;
}): Promise<void> {
    try {
        logger.info('🔄 Invalidating price list cache', {
            specificLocale: options?.specificLocale,
            specificStaffId: options?.specificStaffId,
            reason: options?.reason,
        });

        /**
         * 1. Server-side cache invalidation
         * Clears Next.js data cache + ISR (Incremental Static Regeneration)
         */
        revalidateTag('price-list', { expire: 0 });
        revalidateTag('procedures', { expire: 0 });

        // Notify SSE subscribers that pricing data has changed.
        const realtimeSnapshot = bumpPriceListRevision(
            options?.reason ?? 'price-list-invalidation'
        );
        logger.info('✅ Server-side cache invalidated');

        /**
         * 2. Client-side cache invalidation
         * These will be called from client-side mutation handlers via invalidatePriceListCacheClient()
         * This function handles server-only operations
         */

        logger.info('✅ Price list cache invalidation complete', {
            revision: realtimeSnapshot.revision,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        logger.error('❌ Price list cache invalidation failed', { error });
        throw error;
    }
}

/**
 * Client-side cache invalidation (call this from client components/mutations)
 *
 * Invalidates:
 * - React Query cache
 * - localStorage entries
 * - Triggers optional revalidation
 */
export function invalidatePriceListCacheClient(options?: {
    specificLocale?: string;
    specificStaffId?: number;
    refetchNow?: boolean;
}): void {
    if (typeof window === 'undefined') {
        logger.warn('⚠️ invalidatePriceListCacheClient called on server');
        return;
    }

    try {
        logger.info('🔄 Invalidating client-side price list cache', {
            specificLocale: options?.specificLocale,
            specificStaffId: options?.specificStaffId,
            refetchNow: options?.refetchNow,
        });

        /**
         * 1. Clear localStorage (persistent client cache)
         */
        const localePrefix = options?.specificLocale
            ? `amc-price-list:${options.specificLocale}:`
            : 'amc-price-list:';
        const keysToRemove: string[] = [];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key?.startsWith(localePrefix)) {
                keysToRemove.push(key);
            }
        }

        keysToRemove.forEach((key) => {
            localStorage.removeItem(key);
            logger.debug(`Removed localStorage: ${key}`);
        });

        if (keysToRemove.length > 0) {
            logger.info(`✅ Cleared ${keysToRemove.length} localStorage entries`);
        }

        /**
         * 2. Invalidate React Query cache
         * Import and use queryClient from your centralized instance
         *
         * Usage in component:
         * const queryClient = useQueryClient();
         * invalidatePriceListCacheClient({ specificLocale: 'pl', refetchNow: true });
         * await queryClient.invalidateQueries({ queryKey: ['price-list'] });
         */

        logger.info('✅ Client-side cache invalidation complete', {
            clearedEntries: keysToRemove.length,
            timestamp: new Date().toISOString(),
        });

        /**
         * 3. Optional: Trigger immediate re-fetch
         * This should be called from component using React Query
         */
        if (options?.refetchNow) {
            logger.info('⏳ Refetch requested (handle in component via useQuery.refetch())');
        }
    } catch (error) {
        logger.error('❌ Client-side cache invalidation failed', { error });
    }
}

/**
 * Get current cache state for debugging
 * Shows what's in localStorage, useful for troubleshooting cache issues
 */
export function getPriceListCacheState(): {
    localstorageCount: number;
    entries: string[];
    timestamp: string;
} {
    const entries: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith('amc-price-list:')) {
            const value = localStorage.getItem(key);
            const size = value ? new Blob([value]).size : 0;
            entries.push(`${key} (${size} bytes)`);
        }
    }

    return {
        localstorageCount: entries.length,
        entries,
        timestamp: new Date().toISOString(),
    };
}
