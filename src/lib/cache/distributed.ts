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

export type DistributedCacheOutcome = 'hit' | 'miss';
type DistributedCacheSource = 'l1' | 'l2' | 'origin';

const DISTRIBUTED_CACHE_WINDOW_MS = 60 * 60 * 1000;

type DistributedCacheMetrics = {
    windowStartedAt: number;
    reads: number;
    l1Hits: number;
    l2Hits: number;
    misses: number;
    writes: number;
};

const globalForDistributedCacheMetrics = globalThis as unknown as {
    __distributedCacheMetrics?: DistributedCacheMetrics;
};

function getDistributedCacheMetricsStore(): DistributedCacheMetrics {
    const now = Date.now();
    const existing = globalForDistributedCacheMetrics.__distributedCacheMetrics;
    if (existing && now - existing.windowStartedAt < DISTRIBUTED_CACHE_WINDOW_MS) {
        return existing;
    }

    const reset: DistributedCacheMetrics = {
        windowStartedAt: now,
        reads: 0,
        l1Hits: 0,
        l2Hits: 0,
        misses: 0,
        writes: 0,
    };
    globalForDistributedCacheMetrics.__distributedCacheMetrics = reset;
    return reset;
}

function recordCacheRead(source: DistributedCacheSource): void {
    const metrics = getDistributedCacheMetricsStore();
    metrics.reads += 1;
    if (source === 'l1') {
        metrics.l1Hits += 1;
    } else if (source === 'l2') {
        metrics.l2Hits += 1;
    } else {
        metrics.misses += 1;
    }
}

function recordCacheWrite(): void {
    const metrics = getDistributedCacheMetricsStore();
    metrics.writes += 1;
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
    const result = await cacheGetWithSource<T>(key, options);
    return result.value;
}

async function cacheGetWithSource<T>(
    key: string,
    options?: { memoryOnly?: boolean }
): Promise<{ value: T | null; source: DistributedCacheSource }> {
    // L1 — synchronous, zero latency
    const l1 = apiCache.get<T>(key);
    if (l1 !== null) {
        recordCacheRead('l1');
        return { value: l1, source: 'l1' };
    }

    if (options?.memoryOnly) {
        recordCacheRead('origin');
        return { value: null, source: 'origin' };
    }

    // L2 — async, network round-trip
    const l2 = await redisGet<T>(key);
    if (l2 !== null) {
        // Warm L1 so subsequent calls within the same lambda skip Redis
        apiCache.set(key, l2, 60); // short L1 TTL for warm-up
        recordCacheRead('l2');
        return { value: l2, source: 'l2' };
    }

    recordCacheRead('origin');
    return { value: null, source: 'origin' };
}

/**
 * Write-through cache. Writes to both L1 and L2 concurrently.
 */
export async function cacheSet<T>(key: string, value: T, options: CacheOptions): Promise<void> {
    apiCache.set(key, value, options.ttlSeconds);
    recordCacheWrite();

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
    const result = await cacheFetchWithOutcome<T>(key, fetcher, options);
    return result.data;
}

export async function cacheFetchWithOutcome<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions
): Promise<{
    data: T;
    outcome: DistributedCacheOutcome;
    source: DistributedCacheSource;
}> {
    const cached = await cacheGetWithSource<T>(key, { memoryOnly: options.memoryOnly });
    if (cached.value !== null) {
        return { data: cached.value, outcome: 'hit', source: cached.source };
    }

    const data = await fetcher();
    await cacheSet(key, data, options);
    return { data, outcome: 'miss', source: 'origin' };
}

export function getDistributedCacheMetrics(): {
    windowStartedAt: string;
    reads: number;
    writes: number;
    l1Hits: number;
    l2Hits: number;
    misses: number;
    hitRatio: number;
    l1HitRatio: number;
    l2HitRatio: number;
} {
    const metrics = getDistributedCacheMetricsStore();
    const totalReads = Math.max(0, metrics.reads);
    const totalHits = metrics.l1Hits + metrics.l2Hits;
    const safeRatio = (value: number) => (totalReads > 0 ? Number((value / totalReads).toFixed(4)) : 0);

    return {
        windowStartedAt: new Date(metrics.windowStartedAt).toISOString(),
        reads: totalReads,
        writes: metrics.writes,
        l1Hits: metrics.l1Hits,
        l2Hits: metrics.l2Hits,
        misses: metrics.misses,
        hitRatio: safeRatio(totalHits),
        l1HitRatio: safeRatio(metrics.l1Hits),
        l2HitRatio: safeRatio(metrics.l2Hits),
    };
}

// ---------------------------------------------------------------------------
// Re-exports for ergonomics — callers can import everything from one module
// ---------------------------------------------------------------------------

export { buildCacheKey, CACHE_PREFIX, CACHE_TTL } from './memory';
