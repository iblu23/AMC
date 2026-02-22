type RateLimitEntry = {
    count: number;
    resetAt: number;
};

type RateLimitOptions = {
    key: string;
    limit: number;
    windowMs: number;
};

type RateLimitResult = {
    allowed: boolean;
    retryAfterSeconds: number;
    remaining: number;
};

const globalForRateLimit = globalThis as unknown as {
    __amcRateLimitStore?: Map<string, RateLimitEntry>;
};

const store = globalForRateLimit.__amcRateLimitStore ?? new Map<string, RateLimitEntry>();
globalForRateLimit.__amcRateLimitStore = store;

function nowMs(): number {
    return Date.now();
}

function pruneExpiredEntries(currentTime: number): void {
    if (store.size <= 5000) {
        return;
    }

    for (const [entryKey, entry] of store.entries()) {
        if (entry.resetAt <= currentTime) {
            store.delete(entryKey);
        }
    }
}

export function getClientIp(request: Request): string {
    const xForwardedFor = request.headers.get('x-forwarded-for');
    if (xForwardedFor) {
        return xForwardedFor.split(',')[0].trim();
    }

    const realIp = request.headers.get('x-real-ip');
    if (realIp) {
        return realIp.trim();
    }

    return 'unknown';
}

export function checkRateLimit(options: RateLimitOptions): RateLimitResult {
    const currentTime = nowMs();
    pruneExpiredEntries(currentTime);

    const existing = store.get(options.key);

    if (!existing || existing.resetAt <= currentTime) {
        const resetAt = currentTime + options.windowMs;
        store.set(options.key, { count: 1, resetAt });
        return {
            allowed: true,
            retryAfterSeconds: Math.ceil(options.windowMs / 1000),
            remaining: options.limit - 1,
        };
    }

    if (existing.count >= options.limit) {
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
            remaining: 0,
        };
    }

    existing.count += 1;
    store.set(options.key, existing);

    return {
        allowed: true,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
        remaining: options.limit - existing.count,
    };
}
