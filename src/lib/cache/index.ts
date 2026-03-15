/**
 * Cache module barrel export.
 *
 * Import from `@/lib/cache` for the most common cache operations.
 */

// Distributed (two-tier) cache — primary API for controllers / services
export {
    buildCacheKey,
    cacheDelete,
    cacheFetch,
    cacheGet,
    cacheInvalidateByPrefix,
    CACHE_PREFIX,
    cacheSet,
    CACHE_TTL,
} from './distributed';
export type { CacheOptions } from './distributed';

// HTTP cache-control helpers
export { applyCacheControl, CACHE_CONTROL } from './policies';

// Content invalidation helpers (Next.js revalidation + cache bust)
export {
    invalidateBookingsContent,
    invalidateDashboardContent,
    invalidateLocationsContent,
    invalidateNewsContent,
    invalidateProceduresContent,
    invalidateStaffContent,
} from './invalidation';

// Session cache
export { getSessionFromCache, removeSessionFromCache, setSessionInCache } from './sessions';
export type { CachedSession } from './sessions';

// Redis health check
export { redisHealthCheck } from './redis';
