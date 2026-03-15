import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Mock logger to avoid noise
// ---------------------------------------------------------------------------

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

// ---------------------------------------------------------------------------
// Import SUT
// ---------------------------------------------------------------------------

import { apiCache, buildCacheKey, CACHE_PREFIX, CACHE_TTL } from '../memory';

describe('src/lib/cache/memory.ts', () => {
    beforeEach(() => {
        apiCache.clear();
    });

    afterEach(() => {
        apiCache.clear();
    });

    describe('apiCache', () => {
        it('should store and retrieve a value', () => {
            apiCache.set('test:key', { hello: 'world' }, 60);
            expect(apiCache.get('test:key')).toEqual({ hello: 'world' });
        });

        it('should return null for expired entries', () => {
            // Set with -1 TTL to guarantee expiration
            apiCache.set('test:expired', 'data', -1);
            expect(apiCache.get('test:expired')).toBeNull();
        });

        it('should return null for missing keys', () => {
            expect(apiCache.get('nonexistent')).toBeNull();
        });

        it('should invalidate by prefix', () => {
            apiCache.set('api:news:a', 'data-a', 60);
            apiCache.set('api:news:b', 'data-b', 60);
            apiCache.set('api:staff:a', 'staff-data', 60);

            const removed = apiCache.invalidateByPrefix('api:news:');
            expect(removed).toBe(2);
            expect(apiCache.get('api:news:a')).toBeNull();
            expect(apiCache.get('api:news:b')).toBeNull();
            expect(apiCache.get('api:staff:a')).toEqual('staff-data');
        });

        it('should clear all entries', () => {
            apiCache.set('a', 1, 60);
            apiCache.set('b', 2, 60);
            apiCache.clear();
            expect(apiCache.size).toBe(0);
        });

        it('should evict oldest entry when at capacity', () => {
            for (let i = 0; i < 200; i++) {
                apiCache.set(`fill:${i}`, i, 60);
            }
            expect(apiCache.size).toBe(200);

            apiCache.set('fill:200', 200, 60);
            expect(apiCache.size).toBe(200);
            expect(apiCache.get('fill:0')).toBeNull();
            expect(apiCache.get('fill:200')).toBe(200);
        });
    });

    describe('buildCacheKey', () => {
        it('should build a deterministic key with sorted params', () => {
            const key = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
                lang: 'pl',
                active_only: 'true',
            });
            expect(key).toBe('api:procedures:active_only=true&lang=pl');
        });

        it('should skip undefined values', () => {
            const key = buildCacheKey(CACHE_PREFIX.NEWS, {
                page: '1',
                limit: '10',
                lang: undefined,
            });
            expect(key).toBe('api:news:limit=10&page=1');
        });

        it('should produce empty param string when all undefined', () => {
            const key = buildCacheKey(CACHE_PREFIX.STAFF, {
                lang: undefined,
            });
            expect(key).toBe('api:staff:');
        });
    });

    describe('CACHE_PREFIX', () => {
        it('should have expected prefixes', () => {
            expect(CACHE_PREFIX.PROCEDURES).toBe('api:procedures:');
            expect(CACHE_PREFIX.NEWS).toBe('api:news:');
            expect(CACHE_PREFIX.STAFF).toBe('api:staff:');
            expect(CACHE_PREFIX.BOOKINGS).toBe('api:bookings:');
            expect(CACHE_PREFIX.ANALYTICS).toBe('api:analytics:');
            expect(CACHE_PREFIX.SESSIONS).toBe('session:');
            expect(CACHE_PREFIX.DASHBOARD).toBe('api:dashboard:');
            expect(CACHE_PREFIX.LOCATIONS).toBe('api:locations:');
        });
    });

    describe('CACHE_TTL', () => {
        it('should have positive TTL values', () => {
            for (const [, value] of Object.entries(CACHE_TTL)) {
                expect(value).toBeGreaterThan(0);
            }
        });

        it('should have expected default values', () => {
            expect(CACHE_TTL.PROCEDURES_LIST).toBe(300);
            expect(CACHE_TTL.NEWS_LIST).toBe(300);
            expect(CACHE_TTL.STAFF_LIST).toBe(300);
            expect(CACHE_TTL.BOOKINGS).toBe(60);
            expect(CACHE_TTL.ANALYTICS).toBe(600);
            expect(CACHE_TTL.SESSIONS).toBe(1800);
        });
    });
});
