type RateLimitEntry = {
    count: number;
    resetAt: number;
};

type IpLockoutEntry = {
    failedAttempts: number;
    lockedUntil: number;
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
    __amcIpLockoutStore?: Map<string, IpLockoutEntry>;
};

const store = globalForRateLimit.__amcRateLimitStore ?? new Map<string, RateLimitEntry>();
globalForRateLimit.__amcRateLimitStore = store;

const ipLockoutStore = globalForRateLimit.__amcIpLockoutStore ?? new Map<string, IpLockoutEntry>();
globalForRateLimit.__amcIpLockoutStore = ipLockoutStore;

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

export function checkProgressiveRateLimit(options: RateLimitOptions & { maxBackoffMs: number }) {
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
            penaltyLevel: 0,
        };
    }

    const nextCount = existing.count + 1;
    const overLimitBy = Math.max(0, nextCount - options.limit);
    const penaltyLevel = overLimitBy;
    const backoffMs = Math.min(options.maxBackoffMs, overLimitBy > 0 ? 2 ** overLimitBy * 1000 : 0);

    existing.count = nextCount;
    existing.resetAt = Math.max(existing.resetAt, currentTime + backoffMs);
    store.set(options.key, existing);

    if (overLimitBy > 0) {
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
            remaining: 0,
            penaltyLevel,
        };
    }

    return {
        allowed: true,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
        remaining: options.limit - existing.count,
        penaltyLevel,
    };
}

export function isIpLockedOut(ipAddress: string): { locked: boolean; retryAfterSeconds: number } {
    const currentTime = nowMs();
    const state = ipLockoutStore.get(ipAddress);

    if (!state) {
        return { locked: false, retryAfterSeconds: 0 };
    }

    if (state.lockedUntil <= currentTime) {
        ipLockoutStore.delete(ipAddress);
        return { locked: false, retryAfterSeconds: 0 };
    }

    return {
        locked: true,
        retryAfterSeconds: Math.max(1, Math.ceil((state.lockedUntil - currentTime) / 1000)),
    };
}

export function recordFailedAttemptByIp(ipAddress: string): void {
    const currentTime = nowMs();
    const existing = ipLockoutStore.get(ipAddress) ?? { failedAttempts: 0, lockedUntil: 0 };
    const failedAttempts = existing.failedAttempts + 1;

    let lockDurationMs = 0;
    if (failedAttempts >= 10) {
        lockDurationMs = 30 * 60 * 1000;
    } else if (failedAttempts >= 5) {
        lockDurationMs = 5 * 60 * 1000;
    }

    ipLockoutStore.set(ipAddress, {
        failedAttempts,
        lockedUntil: lockDurationMs > 0 ? currentTime + lockDurationMs : existing.lockedUntil,
    });
}

export function clearFailedAttemptsByIp(ipAddress: string): void {
    ipLockoutStore.delete(ipAddress);
}
