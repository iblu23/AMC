/**
 * Upstash Redis client singleton for distributed caching.
 *
 * Designed for Vercel serverless — uses HTTP-based Upstash SDK which
 * does not require persistent TCP connections.
 *
 * Falls back gracefully when Redis is unavailable:
 * - Missing env vars → returns null client, callers fall back to memory
 * - Connection failures → logged + return null (never throws to caller)
 *
 * Required env vars:
 *   UPSTASH_REDIS_REST_URL   – Upstash REST endpoint
 *   UPSTASH_REDIS_REST_TOKEN – Upstash REST auth token
 */

import { Redis } from '@upstash/redis';
import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

let redisInstance: Redis | null = null;
let initAttempted = false;

/**
 * Return the shared Redis client, or `null` when Redis is not configured
 * or the connection cannot be established.
 */
export function getRedisClient(): Redis | null {
    if (initAttempted) return redisInstance;
    initAttempted = true;

    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
        log.info(
            'Redis cache disabled — UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set',
            {
                route: 'cache/redis',
            }
        );
        return null;
    }

    try {
        redisInstance = new Redis({ url, token });
        log.info('Redis cache client initialised', { route: 'cache/redis' });
    } catch (error) {
        log.error('Failed to initialise Redis cache client', {
            route: 'cache/redis',
            error,
        });
        redisInstance = null;
    }

    return redisInstance;
}

// ---------------------------------------------------------------------------
// Low-level helpers (safe — never throw)
// ---------------------------------------------------------------------------

/**
 * Get a value from Redis. Returns `null` on miss or error.
 */
export async function redisGet<T>(key: string): Promise<T | null> {
    const client = getRedisClient();
    if (!client) return null;

    try {
        const value = await client.get<T>(key);
        return value ?? null;
    } catch (error) {
        log.warn('Redis GET failed — falling back to memory', {
            route: 'cache/redis',
            error,
            key,
        });
        return null;
    }
}

/**
 * Set a value in Redis with a TTL in seconds. Silently no-ops on error.
 */
export async function redisSet<T>(key: string, value: T, ttlSeconds: number): Promise<boolean> {
    const client = getRedisClient();
    if (!client) return false;

    try {
        await client.set(key, value, { ex: ttlSeconds });
        return true;
    } catch (error) {
        log.warn('Redis SET failed', {
            route: 'cache/redis',
            error,
            key,
        });
        return false;
    }
}

/**
 * Delete one or more keys from Redis. Returns the number of keys removed.
 */
export async function redisDel(...keys: string[]): Promise<number> {
    const client = getRedisClient();
    if (!client || keys.length === 0) return 0;

    try {
        return await client.del(...keys);
    } catch (error) {
        log.warn('Redis DEL failed', {
            route: 'cache/redis',
            error,
            keys: keys.join(', '),
        });
        return 0;
    }
}

/**
 * Delete all Redis keys matching a glob pattern (e.g. `api:procedures:*`).
 *
 * Uses SCAN to avoid blocking the Redis server.
 * Returns the number of keys removed.
 */
export async function redisInvalidateByPattern(pattern: string): Promise<number> {
    const client = getRedisClient();
    if (!client) return 0;

    try {
        let cursor: number = 0;
        let removed = 0;

        do {
            const [nextCursor, keys] = await client.scan(cursor, { match: pattern, count: 100 });
            cursor = typeof nextCursor === 'string' ? Number(nextCursor) : nextCursor;

            if (keys.length > 0) {
                removed += await client.del(...(keys as string[]));
            }
        } while (cursor !== 0);

        return removed;
    } catch (error) {
        log.warn('Redis pattern invalidation failed', {
            route: 'cache/redis',
            error,
            pattern,
        });
        return 0;
    }
}

/**
 * Check Redis connectivity. Useful for health checks.
 */
export async function redisHealthCheck(): Promise<boolean> {
    const client = getRedisClient();
    if (!client) return false;

    try {
        const pong = await client.ping();
        return pong === 'PONG';
    } catch {
        return false;
    }
}

// ---------------------------------------------------------------------------
// Re-export for testing / reset purposes
// ---------------------------------------------------------------------------

/** Reset the singleton (for tests only). */
export function __resetRedisClient(): void {
    redisInstance = null;
    initAttempted = false;
}
