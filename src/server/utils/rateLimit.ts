type FixedWindowRateLimitEntry = {
    count: number;
    resetAt: number;
};

type TokenBucketEntry = {
    tokens: number;
    capacity: number;
    refillRatePerMs: number;
    lastRefillAt: number;
    staleAt: number;
};

type IpLockoutEntry = {
    failedAttempts: number;
    lockedUntil: number;
};

type RateLimitOptions = {
    key: string;
    limit: number;
    windowMs: number;
    burstAllowance?: number;
};

type RateLimitResult = {
    allowed: boolean;
    retryAfterSeconds: number;
    remaining: number;
    limit?: number;
};

const globalForRateLimit = globalThis as unknown as {
    __amcRateLimitStore?: Map<string, FixedWindowRateLimitEntry>;
    __amcTokenBucketRateLimitStore?: Map<string, TokenBucketEntry>;
    __amcIpLockoutStore?: Map<string, IpLockoutEntry>;
    __amcSlidingWindowRateLimitStore?: Map<string, number[]>;
};

const fixedWindowStore =
    globalForRateLimit.__amcRateLimitStore ?? new Map<string, FixedWindowRateLimitEntry>();
globalForRateLimit.__amcRateLimitStore = fixedWindowStore;

const tokenBucketStore =
    globalForRateLimit.__amcTokenBucketRateLimitStore ?? new Map<string, TokenBucketEntry>();
globalForRateLimit.__amcTokenBucketRateLimitStore = tokenBucketStore;

const ipLockoutStore = globalForRateLimit.__amcIpLockoutStore ?? new Map<string, IpLockoutEntry>();
globalForRateLimit.__amcIpLockoutStore = ipLockoutStore;

const slidingWindowStore =
    globalForRateLimit.__amcSlidingWindowRateLimitStore ?? new Map<string, number[]>();
globalForRateLimit.__amcSlidingWindowRateLimitStore = slidingWindowStore;

function nowMs(): number {
    return Date.now();
}

function normalizeLimit(limit: number): number {
    if (!Number.isFinite(limit)) {
        return 1;
    }

    return Math.max(1, Math.floor(limit));
}

function normalizeWindowMs(windowMs: number): number {
    if (!Number.isFinite(windowMs)) {
        return 60_000;
    }

    return Math.max(1_000, Math.floor(windowMs));
}

function normalizeBurstAllowance(burstAllowance?: number): number {
    if (!Number.isFinite(burstAllowance ?? 0)) {
        return 0;
    }

    return Math.max(0, Math.floor(burstAllowance ?? 0));
}

function pruneExpiredEntries(currentTime: number): void {
    if (fixedWindowStore.size <= 5000) {
        return;
    }

    for (const [entryKey, entry] of fixedWindowStore.entries()) {
        if (entry.resetAt <= currentTime) {
            fixedWindowStore.delete(entryKey);
        }
    }
}

function pruneExpiredTokenBucketEntries(currentTime: number): void {
    if (tokenBucketStore.size <= 5000) {
        return;
    }

    for (const [entryKey, entry] of tokenBucketStore.entries()) {
        if (entry.staleAt <= currentTime) {
            tokenBucketStore.delete(entryKey);
        }
    }
}

function pruneExpiredSlidingWindowEntries(currentTime: number): void {
    if (slidingWindowStore.size <= 5000) {
        return;
    }

    const retentionMs = 24 * 60 * 60 * 1000;
    const staleCutoff = currentTime - retentionMs;

    for (const [entryKey, timestamps] of slidingWindowStore.entries()) {
        if (timestamps.length === 0 || timestamps[timestamps.length - 1] < staleCutoff) {
            slidingWindowStore.delete(entryKey);
        }
    }
}

export function getClientIp(request: Request): string {
    const cfConnectingIp = request.headers.get('cf-connecting-ip');
    if (cfConnectingIp) {
        return cfConnectingIp.trim();
    }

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

export function checkTokenBucketRateLimit(options: RateLimitOptions): RateLimitResult {
    const currentTime = nowMs();
    pruneExpiredTokenBucketEntries(currentTime);

    const limit = normalizeLimit(options.limit);
    const windowMs = normalizeWindowMs(options.windowMs);
    const burstAllowance = normalizeBurstAllowance(options.burstAllowance);
    const capacity = limit + burstAllowance;
    const refillRatePerMs = limit / windowMs;
    const staleAt = currentTime + Math.max(windowMs * 2, 5 * 60 * 1000);

    const existing = tokenBucketStore.get(options.key);

    let entry: TokenBucketEntry;
    if (!existing) {
        entry = {
            tokens: capacity,
            capacity,
            refillRatePerMs,
            lastRefillAt: currentTime,
            staleAt,
        };
    } else {
        const elapsedMs = Math.max(0, currentTime - existing.lastRefillAt);
        const refilledTokens = Math.min(
            capacity,
            existing.tokens + elapsedMs * (existing.refillRatePerMs || refillRatePerMs)
        );

        entry = {
            tokens: refilledTokens,
            capacity,
            refillRatePerMs,
            lastRefillAt: currentTime,
            staleAt,
        };
    }

    if (entry.tokens >= 1) {
        entry.tokens -= 1;
        tokenBucketStore.set(options.key, entry);

        return {
            allowed: true,
            retryAfterSeconds: Math.max(1, Math.ceil(1 / entry.refillRatePerMs / 1000)),
            remaining: Math.max(0, Math.floor(entry.tokens)),
            limit,
        };
    }

    const deficit = 1 - entry.tokens;
    const retryAfterMs = Math.max(1, Math.ceil(deficit / entry.refillRatePerMs));
    tokenBucketStore.set(options.key, entry);

    return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
        remaining: 0,
        limit,
    };
}

export function checkRateLimit(options: RateLimitOptions): RateLimitResult {
    return checkTokenBucketRateLimit(options);
}

export function checkSlidingWindowRateLimit(options: RateLimitOptions): RateLimitResult {
    const currentTime = nowMs();
    pruneExpiredSlidingWindowEntries(currentTime);

    const limit = normalizeLimit(options.limit);
    const windowMs = normalizeWindowMs(options.windowMs);
    const burstAllowance = normalizeBurstAllowance(options.burstAllowance);
    const effectiveLimit = limit + burstAllowance;
    const windowStart = currentTime - windowMs;
    const existingTimestamps = slidingWindowStore.get(options.key) ?? [];
    const recentTimestamps = existingTimestamps.filter((timestamp) => timestamp > windowStart);

    if (recentTimestamps.length >= effectiveLimit) {
        const oldestTimestamp = recentTimestamps[0] ?? currentTime;
        const retryAfterMs = Math.max(1, windowMs - (currentTime - oldestTimestamp));
        slidingWindowStore.set(options.key, recentTimestamps);
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
            remaining: 0,
            limit,
        };
    }

    recentTimestamps.push(currentTime);
    slidingWindowStore.set(options.key, recentTimestamps);

    return {
        allowed: true,
        retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
        remaining: Math.max(0, effectiveLimit - recentTimestamps.length),
        limit,
    };
}

export function checkFixedWindowRateLimit(options: RateLimitOptions): RateLimitResult {
    const currentTime = nowMs();
    pruneExpiredEntries(currentTime);

    const limit = normalizeLimit(options.limit);
    const windowMs = normalizeWindowMs(options.windowMs);
    const existing = fixedWindowStore.get(options.key);

    if (!existing || existing.resetAt <= currentTime) {
        const resetAt = currentTime + windowMs;
        fixedWindowStore.set(options.key, { count: 1, resetAt });
        return {
            allowed: true,
            retryAfterSeconds: Math.ceil(windowMs / 1000),
            remaining: limit - 1,
            limit,
        };
    }

    if (existing.count >= limit) {
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
            remaining: 0,
            limit,
        };
    }

    existing.count += 1;
    fixedWindowStore.set(options.key, existing);

    return {
        allowed: true,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000)),
        remaining: limit - existing.count,
        limit,
    };
}

export function checkProgressiveRateLimit(options: RateLimitOptions & { maxBackoffMs: number }) {
    const currentTime = nowMs();
    pruneExpiredEntries(currentTime);

    const limit = normalizeLimit(options.limit);
    const windowMs = normalizeWindowMs(options.windowMs);
    const existing = fixedWindowStore.get(options.key);

    if (!existing || existing.resetAt <= currentTime) {
        const resetAt = currentTime + windowMs;
        fixedWindowStore.set(options.key, { count: 1, resetAt });
        return {
            allowed: true,
            retryAfterSeconds: Math.ceil(windowMs / 1000),
            remaining: limit - 1,
            penaltyLevel: 0,
        };
    }

    const nextCount = existing.count + 1;
    const overLimitBy = Math.max(0, nextCount - limit);
    const penaltyLevel = overLimitBy;
    const backoffMs = Math.min(options.maxBackoffMs, overLimitBy > 0 ? 2 ** overLimitBy * 1000 : 0);

    existing.count = nextCount;
    existing.resetAt = Math.max(existing.resetAt, currentTime + backoffMs);
    fixedWindowStore.set(options.key, existing);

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
        remaining: limit - existing.count,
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
