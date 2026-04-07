/**
 * Task Result Cache — Phase 8 RISK-002 mitigation
 *
 * Memoises expensive task outputs (e.g. API auth, schema validation)
 * by hashing the task type + payload.  Reduces p99 latency by avoiding
 * re-computation on repeated identical requests.
 *
 * TTL:  5 minutes (configurable per entry).
 * Key:  deterministic base-64 of JSON({ task_type, payload }).
 */

import { createHash } from 'node:crypto';

const DEFAULT_TTL_MS = 5 * 60 * 1_000; // 5 minutes

interface CacheEntry<T> {
    value: T;
    createdAt: number;
    ttlMs: number;
}

interface CacheableTask {
    task_type: string;
    payload: Record<string, unknown>;
}

export class TaskResultCache {
    private readonly store = new Map<string, CacheEntry<unknown>>();

    private keyFor(task: CacheableTask): string {
        const json = JSON.stringify({ task_type: task.task_type, payload: task.payload });
        return createHash('sha256').update(json).digest('base64url');
    }

    /** Return a cached value or `null` if absent / expired. */
    get<T>(task: CacheableTask): T | null {
        const key = this.keyFor(task);
        const entry = this.store.get(key) as CacheEntry<T> | undefined;
        if (!entry) return null;

        if (Date.now() - entry.createdAt > entry.ttlMs) {
            this.store.delete(key);
            return null;
        }

        return entry.value;
    }

    /** Store a result.  Existing entries are overwritten. */
    set<T>(task: CacheableTask, value: T, ttlMs = DEFAULT_TTL_MS): void {
        const key = this.keyFor(task);
        this.store.set(key, { value, createdAt: Date.now(), ttlMs });
    }

    /** Delete a specific entry (e.g. after an upstream change). */
    invalidate(task: CacheableTask): void {
        this.store.delete(this.keyFor(task));
    }

    /** Evict all entries that have passed their TTL. */
    evictExpired(): number {
        const now = Date.now();
        let evicted = 0;
        for (const [key, entry] of this.store) {
            if (now - entry.createdAt > entry.ttlMs) {
                this.store.delete(key);
                evicted++;
            }
        }
        return evicted;
    }

    get size(): number {
        return this.store.size;
    }

    clear(): void {
        this.store.clear();
    }
}
