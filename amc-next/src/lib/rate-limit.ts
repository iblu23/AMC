import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

let redis: Redis | null = null;

function getRedis(): Redis {
    if (!redis) {
        const url = process.env.UPSTASH_REDIS_REST_URL;
        const token = process.env.UPSTASH_REDIS_REST_TOKEN;

        if (!url || !token) {
            throw new Error(
                'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured for rate limiting'
            );
        }

        redis = new Redis({ url, token });
    }
    return redis;
}

export const rateLimiters = {
    api: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(5, '1 m'),
            prefix: 'rl:api',
            analytics: true,
        }),

    auth: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(5, '15 m'),
            prefix: 'rl:auth',
            analytics: true,
        }),

    contact: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(3, '1 h'),
            prefix: 'rl:contact',
            analytics: true,
        }),

    chatbot: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(15, '1 m'),
            prefix: 'rl:chatbot',
            analytics: true,
        }),

    patientData: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(10, '1 m'),
            prefix: 'rl:patient',
            analytics: true,
        }),

    upload: () =>
        new Ratelimit({
            redis: getRedis(),
            limiter: Ratelimit.slidingWindow(5, '5 m'),
            prefix: 'rl:upload',
            analytics: true,
        }),
};

export type RateLimiterKey = keyof typeof rateLimiters;

export interface RateLimitResult {
    success: boolean;
    limit: number;
    remaining: number;
    reset: number;
}

export async function checkRateLimit(
    limiterKey: RateLimiterKey,
    identifier: string
): Promise<RateLimitResult> {
    try {
        const limiter = rateLimiters[limiterKey]();
        const result = await limiter.limit(identifier);
        return {
            success: result.success,
            limit: result.limit,
            remaining: result.remaining,
            reset: result.reset,
        };
    } catch (error) {
        console.error(`[RATE_LIMIT] Error checking rate limit for ${limiterKey}:`, error);
        return { success: true, limit: 0, remaining: 0, reset: 0 };
    }
}

export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
    return {
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset': String(result.reset),
    };
}

export function isRateLimitConfigured(): boolean {
    return !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}
