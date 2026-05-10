/**
 * Distributed rate limiting with Upstash Redis + in-memory L1 fast-path.
 *
 * Architecture:
 *   L1 (in-memory token bucket) → if DENY, return 429 immediately (no Redis call)
 *   L2 (Upstash Redis sliding window) → authoritative cross-instance limiter
 *   Fallback → if Redis is unreachable, L1 is the sole limiter (graceful degradation)
 *
 * This keeps existing in-memory behavior as a fast-path optimization
 * while ensuring distributed consistency across Lambda instances.
 */

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DistributedRateLimitResult = {
    allowed: boolean;
    retryAfterSeconds: number;
    remaining: number;
    limit: number;
    source: 'redis' | 'memory' | 'error-fallback';
};

type SlidingWindowConfig = {
    maxRequests: number;
    windowSeconds: number;
};

type DistributedRateLimitMetrics = {
    windowStartedAt: number;
    windowRequests: number;
    redisAllowed: number;
    redisDenied: number;
    memoryDenied: number;
    errorFallbackCount: number;
};

// ---------------------------------------------------------------------------
// Redis Rate Limiter Singleton (lazy)
// ---------------------------------------------------------------------------

let redisRateLimitInstance: Ratelimit | null = null;
let redisInitAttempted = false;

const DISTRIBUTED_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const globalForDistributedRateLimitMetrics = globalThis as unknown as {
    __distributedRateLimitMetrics?: DistributedRateLimitMetrics;
};

function getMetricsStore(): DistributedRateLimitMetrics {
    const now = Date.now();
    const existing = globalForDistributedRateLimitMetrics.__distributedRateLimitMetrics;
    if (existing && now - existing.windowStartedAt < DISTRIBUTED_RATE_LIMIT_WINDOW_MS) {
        return existing;
    }

    const reset: DistributedRateLimitMetrics = {
        windowStartedAt: now,
        windowRequests: 0,
        redisAllowed: 0,
        redisDenied: 0,
        memoryDenied: 0,
        errorFallbackCount: 0,
    };
    globalForDistributedRateLimitMetrics.__distributedRateLimitMetrics = reset;
    return reset;
}

function getRedisRateLimiter(): Ratelimit | null {
    if (redisInitAttempted) return redisRateLimitInstance;
    redisInitAttempted = true;

    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
        log.info('Distributed rate limiting disabled — Upstash Redis not configured', {
            route: 'rateLimit/distributed',
        });
        return null;
    }

    try {
        const redis = new Redis({ url, token });

        // Use sliding window by default — we create per-endpoint limiters via `.limit()`,
        // but Upstash Ratelimit requires a "default" algorithm config at construction.
        // We'll override per-call via `ephemeralCache` and dynamic prefix.
        redisRateLimitInstance = new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(60, '60 s'),
            prefix: 'amc:rl',
            analytics: false,
            ephemeralCache: new Map(),
        });

        log.info('Distributed rate limiter initialised', {
            route: 'rateLimit/distributed',
        });
    } catch (error) {
        log.error('Failed to initialise distributed rate limiter', {
            route: 'rateLimit/distributed',
            error,
        });
        redisRateLimitInstance = null;
    }

    return redisRateLimitInstance;
}

// ---------------------------------------------------------------------------
// Per-config rate limiter cache
// ---------------------------------------------------------------------------

const configuredLimiters = new Map<string, Ratelimit>();

function getOrCreateLimiter(config: SlidingWindowConfig): Ratelimit | null {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) return null;

    const cacheKey = `${config.maxRequests}:${config.windowSeconds}`;
    const cached = configuredLimiters.get(cacheKey);
    if (cached) return cached;

    // Ensure base singleton is initialised
    getRedisRateLimiter();
    if (!redisRateLimitInstance) return null;

    try {
        const redis = new Redis({ url, token });
        const limiter = new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(config.maxRequests, `${config.windowSeconds} s`),
            prefix: `amc:rl:${config.maxRequests}:${config.windowSeconds}`,
            analytics: false,
            ephemeralCache: new Map(),
        });
        configuredLimiters.set(cacheKey, limiter);
        return limiter;
    } catch (error) {
        log.error('Failed to create per-config rate limiter', {
            route: 'rateLimit/distributed',
            error,
            config,
        });
        return null;
    }
}

// ---------------------------------------------------------------------------
// In-memory L1 fast-path (token bucket from existing rateLimit.ts)
// ---------------------------------------------------------------------------

/**
 * L1 in-memory check using the existing token bucket.
 * If L1 says DENY, we skip Redis entirely (saves a round-trip).
 * If L1 says ALLOW, we still verify with Redis L2.
 *
 * L1 uses a tighter limit (75% of actual) so it catches obvious abuse
 * without being the authoritative gate.
 */
const l1Store = new Map<string, { tokens: number; lastRefillAt: number }>();
const L1_RATIO = 0.75;

function l1Check(key: string, maxRequests: number, windowSeconds: number): boolean {
    const now = Date.now();
    const capacity = Math.max(1, Math.floor(maxRequests * L1_RATIO));
    const refillRatePerMs = capacity / (windowSeconds * 1000);

    const existing = l1Store.get(key);
    let tokens: number;

    if (!existing) {
        tokens = capacity;
    } else {
        const elapsed = Math.max(0, now - existing.lastRefillAt);
        tokens = Math.min(capacity, existing.tokens + elapsed * refillRatePerMs);
    }

    if (tokens >= 1) {
        l1Store.set(key, { tokens: tokens - 1, lastRefillAt: now });
        return true; // L1 allows — still needs L2 check
    }

    l1Store.set(key, { tokens, lastRefillAt: now });
    return false; // L1 denies — skip Redis
}

// Prune L1 store periodically
let lastL1Prune = Date.now();
function pruneL1() {
    const now = Date.now();
    if (now - lastL1Prune < 60_000 || l1Store.size < 1000) return;
    lastL1Prune = now;

    const staleThreshold = now - 5 * 60 * 1000;
    for (const [k, v] of l1Store.entries()) {
        if (v.lastRefillAt < staleThreshold) {
            l1Store.delete(k);
        }
    }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Check distributed rate limit for a given identifier and config.
 *
 * Flow:
 *  1. L1 in-memory fast-path → if denied, return 429 immediately
 *  2. L2 Redis sliding window → authoritative check
 *  3. If Redis unreachable → fall back to in-memory only (current behavior)
 */
export async function checkDistributedRateLimit(
    identifier: string,
    config: SlidingWindowConfig
): Promise<DistributedRateLimitResult> {
    pruneL1();
    const metrics = getMetricsStore();
    metrics.windowRequests += 1;

    const l1Key = `l1:${config.maxRequests}:${config.windowSeconds}:${identifier}`;

    // ── L1 fast-path ─────────────────────────────────────────────────────
    const l1Allowed = l1Check(l1Key, config.maxRequests, config.windowSeconds);
    if (!l1Allowed) {
        metrics.memoryDenied += 1;
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil(config.windowSeconds / config.maxRequests)),
            remaining: 0,
            limit: config.maxRequests,
            source: 'memory',
        };
    }

    // ── L2 Redis (authoritative) ─────────────────────────────────────────
    const limiter = getOrCreateLimiter(config);
    if (!limiter) {
        // Redis not configured — L1 allowed, so allow
        return {
            allowed: true,
            retryAfterSeconds: Math.max(1, Math.ceil(config.windowSeconds / config.maxRequests)),
            remaining: Math.max(0, config.maxRequests - 1),
            limit: config.maxRequests,
            source: 'memory',
        };
    }

    try {
        const result = await limiter.limit(identifier);
        if (result.success) {
            metrics.redisAllowed += 1;
        } else {
            metrics.redisDenied += 1;
        }

        return {
            allowed: result.success,
            retryAfterSeconds: result.success
                ? 0
                : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
            remaining: result.remaining,
            limit: result.limit,
            source: 'redis',
        };
    } catch (error) {
        // Redis unreachable — graceful degradation to in-memory
        metrics.errorFallbackCount += 1;
        log.warn('Redis rate limit check failed — falling back to in-memory', {
            route: 'rateLimit/distributed',
            identifier: identifier.replace(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, '[IP]'),
            error,
        });

        return {
            allowed: true, // L1 already allowed
            retryAfterSeconds: Math.max(1, Math.ceil(config.windowSeconds / config.maxRequests)),
            remaining: Math.max(0, config.maxRequests - 1),
            limit: config.maxRequests,
            source: 'error-fallback',
        };
    }
}

/**
 * Check + record a failed authentication attempt in Redis.
 * After `maxFailures` failures within the window, the IP is locked out.
 */
export async function checkDistributedAuthLockout(
    ipAddress: string,
    maxFailures: number = 5,
    lockoutWindowSeconds: number = 900
): Promise<{ locked: boolean; retryAfterSeconds: number; failures: number }> {
    const limiter = getOrCreateLimiter({
        maxRequests: maxFailures,
        windowSeconds: lockoutWindowSeconds,
    });

    if (!limiter) {
        // No Redis — return not locked (in-memory lockout in rateLimit.ts still applies)
        return { locked: false, retryAfterSeconds: 0, failures: 0 };
    }

    try {
        const result = await limiter.limit(`auth-lockout:${ipAddress}`);
        return {
            locked: !result.success,
            retryAfterSeconds: result.success
                ? 0
                : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
            failures: result.limit - result.remaining,
        };
    } catch (error) {
        log.warn('Redis auth lockout check failed — falling back to in-memory', {
            route: 'rateLimit/distributed',
            error,
        });
        return { locked: false, retryAfterSeconds: 0, failures: 0 };
    }
}

// ---------------------------------------------------------------------------
// Reset (for testing)
// ---------------------------------------------------------------------------

export function _resetForTesting(): void {
    l1Store.clear();
    configuredLimiters.clear();
    redisRateLimitInstance = null;
    redisInitAttempted = false;
    globalForDistributedRateLimitMetrics.__distributedRateLimitMetrics = undefined;
}

export function getDistributedRateLimitMetrics(): {
    windowStartedAt: string;
    windowRequests: number;
    redisAllowed: number;
    redisDenied: number;
    memoryDenied: number;
    errorFallbackCount: number;
    redisDenyRatio: number;
    fallbackRatio: number;
} {
    const metrics = getMetricsStore();
    const safeRatio = (value: number) =>
        metrics.windowRequests > 0 ? Number((value / metrics.windowRequests).toFixed(4)) : 0;

    return {
        windowStartedAt: new Date(metrics.windowStartedAt).toISOString(),
        windowRequests: metrics.windowRequests,
        redisAllowed: metrics.redisAllowed,
        redisDenied: metrics.redisDenied,
        memoryDenied: metrics.memoryDenied,
        errorFallbackCount: metrics.errorFallbackCount,
        redisDenyRatio: safeRatio(metrics.redisDenied),
        fallbackRatio: safeRatio(metrics.errorFallbackCount),
    };
}
