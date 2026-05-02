/**
 * In-memory TTL cache for API response data.
 *
 * Designed for read-heavy endpoints (procedures, news, staff) where the
 * underlying data changes infrequently. Entries are evicted automatically
 * after their TTL expires or when the cache reaches max capacity (oldest
 * entry is evicted first — simple FIFO).
 *
 * Invalidation is wired through {@link src/lib/cache/invalidation.ts} so
 * that any mutation (create / update / delete) busts the relevant entries
 * immediately.
 */

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

class MemoryCache {
    private readonly store = new Map<string, CacheEntry<unknown>>();
    private readonly maxEntries: number;

    constructor(maxEntries = 200) {
        this.maxEntries = maxEntries;
    }

    /** Return cached value or `null` if missing / expired. */
    get<T>(key: string): T | null {
        const entry = this.store.get(key);
        if (!entry) return null;

        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }

        return entry.data as T;
    }

    /** Store a value with a TTL in seconds. */
    set<T>(key: string, data: T, ttlSeconds: number): void {
        // Evict oldest entry when at capacity
        if (this.store.size >= this.maxEntries && !this.store.has(key)) {
            const oldest = this.store.keys().next();
            if (!oldest.done) {
                this.store.delete(oldest.value);
            }
        }

        this.store.set(key, {
            data,
            expiresAt: Date.now() + ttlSeconds * 1000,
        });
    }

    /**
     * Delete all entries whose key starts with `prefix`.
     * Returns the number of entries removed.
     */
    invalidateByPrefix(prefix: string): number {
        let removed = 0;
        for (const key of [...this.store.keys()]) {
            if (key.startsWith(prefix)) {
                this.store.delete(key);
                removed++;
            }
        }
        return removed;
    }

    /** Remove all entries. */
    clear(): void {
        this.store.clear();
    }

    get size(): number {
        return this.store.size;
    }
}

// ---------------------------------------------------------------------------
// Singleton instance shared across all API routes within the same process.
// On Vercel serverless each invocation gets its own process, so the cache
// acts as a per-invocation warm-up accelerator within the same lambda
// lifecycle rather than a globally shared store.
// ---------------------------------------------------------------------------

export const apiCache = new MemoryCache(200);

// ---------------------------------------------------------------------------
// Cache key prefixes — keep in sync with invalidation.ts
// ---------------------------------------------------------------------------

export const CACHE_PREFIX = {
    PROCEDURES: 'api:procedures:',
    PROCEDURE_DETAIL: 'api:procedures:detail:',
    NEWS: 'api:news:',
    STAFF: 'api:staff:',
    BOOKINGS: 'api:bookings:',
    ANALYTICS: 'api:analytics:',
    SESSIONS: 'session:',
    DASHBOARD: 'api:dashboard:',
    LOCATIONS: 'api:locations:',
    CHATBOT: 'api:chatbot:',
} as const;

// ---------------------------------------------------------------------------
// Default TTLs (seconds)
// ---------------------------------------------------------------------------

export const CACHE_TTL = {
    /** Procedures list — 5 minutes */
    PROCEDURES_LIST: 300,
    /** Individual procedure detail — 5 minutes (kept in sync with PROCEDURES_LIST) */
    PROCEDURE_DETAIL: 300,
    /** News list — 5 minutes */
    NEWS_LIST: 300,
    /** Staff list — 5 minutes */
    STAFF_LIST: 300,
    /** Bookings — 1 minute (more dynamic) */
    BOOKINGS: 60,
    /** Analytics dashboard — 10 minutes */
    ANALYTICS: 600,
    /** User sessions — 30 minutes */
    SESSIONS: 1800,
    /** Dashboard stats — 5 minutes */
    DASHBOARD: 300,
    /** Locations — 15 minutes (rarely change) */
    LOCATIONS: 900,
    /** Chatbot config — 5 minutes */
    CHATBOT_CONFIG: 300,
    /** Short-lived warm-up entry for L1 after L2 hit */
    L1_WARMUP: 60,
} as const;

/**
 * Build a deterministic cache key from a prefix and sorted query parameters.
 *
 * Example: `api:procedures:active_only=true&lang=pl`
 */
export function buildCacheKey(prefix: string, params: Record<string, string | undefined>): string {
    const sorted = Object.entries(params)
        .filter((entry): entry is [string, string] => entry[1] !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v}`)
        .join('&');

    return `${prefix}${sorted}`;
}
