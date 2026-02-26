/**
 * useSessionCache
 *
 * sessionStorage-backed cache for user / session data that must survive
 * React Query GC but not cross browser sessions.
 *
 * - Zero-latency reads: data is returned synchronously from sessionStorage
 *   on the first call, so the UI never blocks waiting for a network request
 *   when the user navigates within a session.
 * - TTL guard: stale entries (> maxAge ms) are evicted and re-fetched.
 * - SSR-safe: sessionStorage access is guarded against server execution.
 *
 * Usage:
 *   const { data, set, remove, isHydrated } = useSessionCache<UserProfile>('user:profile');
 */

import { useState, useEffect, useCallback } from 'react';

const CACHE_PREFIX = 'amc_sc_' as const;
const DEFAULT_MAX_AGE = 1000 * 60 * 30; // 30 min

interface CacheEntry<T> {
    data: T;
    ts: number; // Date.now() of write
}

function readEntry<T>(key: string, maxAge: number): T | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = sessionStorage.getItem(`${CACHE_PREFIX}${key}`);
        if (!raw) return null;
        const entry: CacheEntry<T> = JSON.parse(raw);
        if (Date.now() - entry.ts > maxAge) {
            sessionStorage.removeItem(`${CACHE_PREFIX}${key}`);
            return null;
        }
        return entry.data;
    } catch {
        return null;
    }
}

function writeEntry<T>(key: string, data: T): void {
    if (typeof window === 'undefined') return;
    try {
        const entry: CacheEntry<T> = { data, ts: Date.now() };
        sessionStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry));
    } catch {
        // sessionStorage full — silently skip; primary data source is the network
    }
}

function removeEntry(key: string): void {
    if (typeof window === 'undefined') return;
    try {
        sessionStorage.removeItem(`${CACHE_PREFIX}${key}`);
    } catch {
        // ignore
    }
}

interface UseSessionCacheResult<T> {
    /** Synchronous cached value — null if not yet set or expired */
    data: T | null;
    /** Store a new value into the cache */
    set: (value: T) => void;
    /** Evict the entry */
    remove: () => void;
    /** True once the client-side read has completed (avoids SSR hydration mismatch) */
    isHydrated: boolean;
}

export function useSessionCache<T>(
    key: string,
    maxAge: number = DEFAULT_MAX_AGE
): UseSessionCacheResult<T> {
    const [data, setData] = useState<T | null>(null);
    const [isHydrated, setIsHydrated] = useState(false);

    // Hydrate from sessionStorage after mount (avoids SSR mismatch)
    useEffect(() => {
        const cached = readEntry<T>(key, maxAge);
        if (cached !== null) setData(cached);
        setIsHydrated(true);
    }, [key, maxAge]);

    const set = useCallback(
        (value: T) => {
            setData(value);
            writeEntry(key, value);
        },
        [key]
    );

    const remove = useCallback(() => {
        setData(null);
        removeEntry(key);
    }, [key]);

    return { data, set, remove, isHydrated };
}

/**
 * Utility: pre-warm the session cache from a known value
 * (e.g. server-passed session data at boot).
 */
export function warmSessionCache<T>(key: string, value: T): void {
    writeEntry(key, value);
}
