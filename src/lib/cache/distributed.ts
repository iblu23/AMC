/**
 * Two-tier distributed cache — L1 in-memory + L2 Upstash Redis.
 *
 * Read path:  L1 hit → return | L2 hit → warm L1 → return | miss → fetch → write L1 + L2
 * Write path: write L1 + L2 concurrently
 * Invalidation: bust L1 + L2 concurrently
 *
 * When Redis is unavailable the cache degrades to memory-only with zero
 * impact on request handling (all Redis calls are fire-and-forget on writes
 * and return null on read failures).
 */

import { log } from '@/lib/logger';
import { apiCache } from './memory';
import { redisDel, redisGet, redisInvalidateByPattern, redisSet } from './redis';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface CacheOptions {
    /** TTL in seconds for both L1 and L2. */
    ttlSeconds: number;
    /**
     * Skip Redis for this entry (e.g. when the value is too large or
     * the endpoint is already very fast).
     */
    memoryOnly?: boolean;
}

// ---------------------------------------------------------------------------
// Core get / set / invalidate
// ---------------------------------------------------------------------------

/**
 * Read-through cache. Returns cached value from L1 or L2, or `null` on miss.
 */
export async function cacheGet<T>(
    key: string,
    options?: { memoryOnly?: boolean }
): Promise<T | null> {
    // L1 — synchronous, zero latency
    const l1 = apiCache.get<T>(key);
    if (l1 !== null) return l1;

    if (options?.memoryOnly) return null;

    // L2 — async, network round-trip
    const l2 = await redisGet<T>(key);
    if (l2 !== null) {
        // Warm L1 so subsequent calls within the same lambda skip Redis
        apiCache.set(key, l2, 60); // short L1 TTL for warm-up
        return l2;
    }

    return null;
}

/**
 * Write-through cache. Writes to both L1 and L2 concurrently.
 */
export async function cacheSet<T>(key: string, value: T, options: CacheOptions): Promise<void> {
    apiCache.set(key, value, options.ttlSeconds);

    if (!options.memoryOnly) {
        // Fire-and-forget — do not block the response on Redis write
        redisSet(key, value, options.ttlSeconds).catch((error) => {
            log.warn('Distributed cache L2 write failed', {
                route: 'cache/distributed',
                error,
                key,
            });
        });
    }
}

/**
 * Invalidate all entries matching a prefix in both tiers.
 */
export async function cacheInvalidateByPrefix(prefix: string): Promise<void> {
    // L1
    apiCache.invalidateByPrefix(prefix);

    // L2 — glob convention: `prefix*`
    redisInvalidateByPattern(`${prefix}*`).catch((error) => {
        log.warn('Distributed cache L2 invalidation failed', {
            route: 'cache/distributed',
            error,
            prefix,
        });
    });
}

/**
 * Delete specific keys from both tiers.
 */
export async function cacheDelete(...keys: string[]): Promise<void> {
    for (const key of keys) {
        apiCache.invalidateByPrefix(key); // exact match via prefix
    }

    if (keys.length > 0) {
        redisDel(...keys).catch((error) => {
            log.warn('Distributed cache L2 delete failed', {
                route: 'cache/distributed',
                error,
                keys: keys.join(', '),
            });
        });
    }
}

// ---------------------------------------------------------------------------
// Convenience: fetch-through cache
// ---------------------------------------------------------------------------

/**
 * Cache-aside helper. Returns cached data when available; on miss calls
 * `fetcher`, stores the result, and returns it.
 *
 * @example
 * ```ts
 * const procedures = await cacheFetch(
 *     buildCacheKey(CACHE_PREFIX.PROCEDURES, params),
 *     () => listProceduresInService(lang, activeOnly),
 *     { ttlSeconds: CACHE_TTL.PROCEDURES_LIST },
 * );
 * ```
 */
export async function cacheFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions
): Promise<T> {
    const cached = await cacheGet<T>(key, { memoryOnly: options.memoryOnly });
    if (cached !== null) return cached;

    const data = await fetcher();
    await cacheSet(key, data, options);
    return data;
}

// ---------------------------------------------------------------------------
// Re-exports for ergonomics — callers can import everything from one module
// ---------------------------------------------------------------------------

export { buildCacheKey, CACHE_PREFIX, CACHE_TTL } from './memory';
