import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Mock Redis
// ---------------------------------------------------------------------------

vi.mock('../redis', () => ({
    redisGet: vi.fn(),
    redisSet: vi.fn(),
    redisDel: vi.fn(),
    redisInvalidateByPattern: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

import { redisGet, redisSet, redisDel, redisInvalidateByPattern } from '../redis';
import { apiCache } from '../memory';
import {
    cacheGet,
    cacheSet,
    cacheFetch,
    cacheInvalidateByPrefix,
    cacheDelete,
} from '../distributed';

const mockRedisGet = vi.mocked(redisGet);
const mockRedisSet = vi.mocked(redisSet);
const mockRedisDel = vi.mocked(redisDel);
const mockRedisInvalidate = vi.mocked(redisInvalidateByPattern);

describe('src/lib/cache/distributed.ts', () => {
    beforeEach(() => {
        apiCache.clear();
        mockRedisGet.mockReset();
        mockRedisSet.mockReset();
        mockRedisDel.mockReset();
        mockRedisInvalidate.mockReset();

        // Default: Redis operations succeed
        mockRedisSet.mockResolvedValue(true);
        mockRedisDel.mockResolvedValue(1);
        mockRedisInvalidate.mockResolvedValue(0);
    });

    afterEach(() => {
        apiCache.clear();
    });

    describe('cacheGet', () => {
        it('should return L1 hit without querying Redis', async () => {
            apiCache.set('key:1', { data: 'l1' }, 60);
            const result = await cacheGet<{ data: string }>('key:1');
            expect(result).toEqual({ data: 'l1' });
            expect(mockRedisGet).not.toHaveBeenCalled();
        });

        it('should fall through to Redis on L1 miss', async () => {
            mockRedisGet.mockResolvedValueOnce({ data: 'l2' });
            const result = await cacheGet<{ data: string }>('key:2');
            expect(result).toEqual({ data: 'l2' });
            expect(mockRedisGet).toHaveBeenCalledWith('key:2');

            // Should warm L1
            const l1 = apiCache.get('key:2');
            expect(l1).toEqual({ data: 'l2' });
        });

        it('should return null on full miss', async () => {
            mockRedisGet.mockResolvedValueOnce(null);
            const result = await cacheGet('key:miss');
            expect(result).toBeNull();
        });

        it('should skip Redis when memoryOnly is true', async () => {
            const result = await cacheGet('key:mem', { memoryOnly: true });
            expect(result).toBeNull();
            expect(mockRedisGet).not.toHaveBeenCalled();
        });
    });

    describe('cacheSet', () => {
        it('should write to both L1 and L2', async () => {
            await cacheSet('key:w', { v: 1 }, { ttlSeconds: 300 });

            expect(apiCache.get('key:w')).toEqual({ v: 1 });
            // Wait for fire-and-forget
            await vi.waitFor(() => {
                expect(mockRedisSet).toHaveBeenCalledWith('key:w', { v: 1 }, 300);
            });
        });

        it('should skip Redis when memoryOnly is true', async () => {
            await cacheSet('key:mo', 'data', { ttlSeconds: 60, memoryOnly: true });

            expect(apiCache.get('key:mo')).toBe('data');
            expect(mockRedisSet).not.toHaveBeenCalled();
        });
    });

    describe('cacheFetch', () => {
        it('should return cached value on hit', async () => {
            apiCache.set('cf:1', { cached: true }, 60);
            const fetcher = vi.fn().mockResolvedValue({ cached: false });

            const result = await cacheFetch('cf:1', fetcher, { ttlSeconds: 300 });
            expect(result).toEqual({ cached: true });
            expect(fetcher).not.toHaveBeenCalled();
        });

        it('should call fetcher on miss and cache the result', async () => {
            mockRedisGet.mockResolvedValueOnce(null);
            const fetcher = vi.fn().mockResolvedValue({ fresh: true });

            const result = await cacheFetch('cf:2', fetcher, { ttlSeconds: 300 });
            expect(result).toEqual({ fresh: true });
            expect(fetcher).toHaveBeenCalledOnce();

            // Verify L1 was populated
            expect(apiCache.get('cf:2')).toEqual({ fresh: true });
        });

        it('should fall through to Redis L2 on L1 miss', async () => {
            mockRedisGet.mockResolvedValueOnce({ from: 'redis' });
            const fetcher = vi.fn();

            const result = await cacheFetch('cf:3', fetcher, { ttlSeconds: 300 });
            expect(result).toEqual({ from: 'redis' });
            expect(fetcher).not.toHaveBeenCalled();
        });
    });

    describe('cacheInvalidateByPrefix', () => {
        it('should invalidate both L1 and L2', async () => {
            apiCache.set('api:news:a', 'data-a', 60);
            apiCache.set('api:news:b', 'data-b', 60);

            await cacheInvalidateByPrefix('api:news:');

            expect(apiCache.get('api:news:a')).toBeNull();
            expect(apiCache.get('api:news:b')).toBeNull();

            await vi.waitFor(() => {
                expect(mockRedisInvalidate).toHaveBeenCalledWith('api:news:*');
            });
        });
    });

    describe('cacheDelete', () => {
        it('should delete specific keys from both tiers', async () => {
            apiCache.set('del:1', 'data', 60);

            await cacheDelete('del:1');

            expect(apiCache.get('del:1')).toBeNull();
            await vi.waitFor(() => {
                expect(mockRedisDel).toHaveBeenCalledWith('del:1');
            });
        });
    });
});
