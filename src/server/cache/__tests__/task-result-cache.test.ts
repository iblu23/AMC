import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TaskResultCache } from '../task-result-cache';

const task = (payload: Record<string, unknown> = {}) => ({
    task_type: 'api',
    payload,
});

describe('TaskResultCache', () => {
    let cache: TaskResultCache;

    beforeEach(() => {
        cache = new TaskResultCache();
    });

    afterEach(() => {
        cache.clear();
    });

    it('returns null for an uncached task', () => {
        expect(cache.get(task({ id: 1 }))).toBeNull();
    });

    it('stores and retrieves a value', () => {
        const t = task({ id: 42 });
        cache.set(t, { result: 'hello' });
        expect(cache.get(t)).toEqual({ result: 'hello' });
    });

    it('returns null after TTL has elapsed', async () => {
        const t = task({ id: 99 });
        cache.set(t, 'cached', 50); // 50 ms TTL
        await new Promise((r) => setTimeout(r, 60));
        expect(cache.get(t)).toBeNull();
    });

    it('does not expire before TTL', async () => {
        const t = task({ id: 77 });
        cache.set(t, 'alive', 200);
        await new Promise((r) => setTimeout(r, 50));
        expect(cache.get(t)).toBe('alive');
    });

    it('differentiates tasks by payload', () => {
        cache.set(task({ a: 1 }), 'first');
        cache.set(task({ a: 2 }), 'second');
        expect(cache.get(task({ a: 1 }))).toBe('first');
        expect(cache.get(task({ a: 2 }))).toBe('second');
    });

    it('differentiates tasks by task_type', () => {
        const a = { task_type: 'ui', payload: {} };
        const b = { task_type: 'seo', payload: {} };
        cache.set(a, 'ui-result');
        cache.set(b, 'seo-result');
        expect(cache.get(a)).toBe('ui-result');
        expect(cache.get(b)).toBe('seo-result');
    });

    it('invalidate() removes a specific entry', () => {
        const t = task({ id: 5 });
        cache.set(t, 'to-remove');
        cache.invalidate(t);
        expect(cache.get(t)).toBeNull();
    });

    it('evictExpired() removes stale entries and returns count', async () => {
        cache.set(task({ id: 1 }), 'a', 30);
        cache.set(task({ id: 2 }), 'b', 30);
        cache.set(task({ id: 3 }), 'c', 5_000); // still alive

        await new Promise((r) => setTimeout(r, 40));
        const removed = cache.evictExpired();

        expect(removed).toBe(2);
        expect(cache.size).toBe(1);
    });

    it('size reflects current number of (unexpired) entries', () => {
        cache.set(task({ id: 1 }), 'a');
        cache.set(task({ id: 2 }), 'b');
        expect(cache.size).toBe(2);
        cache.clear();
        expect(cache.size).toBe(0);
    });

    it('overwriting an existing key replaces the value', () => {
        const t = task({ id: 10 });
        cache.set(t, 'first');
        cache.set(t, 'updated');
        expect(cache.get(t)).toBe('updated');
    });
});
