import { logger } from '@/lib/client-logger';
const CACHE_VERSION = 'v1';
const CACHE_EXPIRY_MS = 1000 * 60 * 60 * 24; // 24 hours

interface CacheItem<T> {
    data: T;
    timestamp: number;
    version: string;
}

export class StorageCache {
    private storage: Storage | null;

    constructor(type: 'local' | 'session' = 'local') {
        // SSR safety: localStorage/sessionStorage only exist in browser
        if (typeof window === 'undefined') {
            this.storage = null;
        } else {
            this.storage = type === 'local' ? localStorage : sessionStorage;
        }
    }

    set<T>(key: string, data: T): void {
        if (!this.storage) return;
        try {
            const item = {
                data,
                timestamp: Date.now(),
                version: CACHE_VERSION,
            };
            this.storage.setItem(key, JSON.stringify(item));
        } catch (error) {
            logger.warn('Cache set failed:', { error: error });
        }
    }

    get<T>(key: string): T | null {
        if (!this.storage) return null;
        try {
            const item = this.storage.getItem(key);
            if (!item) return null;

            const cached = JSON.parse(item);

            if (cached.version !== CACHE_VERSION) {
                this.remove(key);
                return null;
            }

            if (Date.now() - cached.timestamp > CACHE_EXPIRY_MS) {
                this.remove(key);
                return null;
            }

            return cached.data;
        } catch (error) {
            logger.warn('Cache get failed:', { error: error });
            return null;
        }
    }

    remove(key: string): void {
        if (!this.storage) return;
        this.storage.removeItem(key);
    }

    clear(): void {
        if (!this.storage) return;
        this.storage.clear();
    }

    has(key: string): boolean {
        return this.get(key) !== null;
    }
}

export const localCache = new StorageCache('local');
export const sessionCache = new StorageCache('session');

export const memoryCache = new Map<string, CacheItem<unknown>>();

export const getFromMemoryCache = <T>(key: string): T | null => {
    const item = memoryCache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > CACHE_EXPIRY_MS) {
        memoryCache.delete(key);
        return null;
    }

    return item.data as T;
};

export const setToMemoryCache = <T>(key: string, data: T): void => {
    memoryCache.set(key, {
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
    });
};
