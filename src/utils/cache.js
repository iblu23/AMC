const CACHE_VERSION = 'v1';
const CACHE_EXPIRY_MS = 1000 * 60 * 60 * 24; // 24 hours

export class StorageCache {
    constructor(type = 'local') {
        this.storage = type === 'local' ? localStorage : sessionStorage;
    }

    set(key, data) {
        try {
            const item = {
                data,
                timestamp: Date.now(),
                version: CACHE_VERSION,
            };
            this.storage.setItem(key, JSON.stringify(item));
        } catch (error) {
            console.warn('Cache set failed:', error);
        }
    }

    get(key) {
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
            console.warn('Cache get failed:', error);
            return null;
        }
    }

    remove(key) {
        this.storage.removeItem(key);
    }

    clear() {
        this.storage.clear();
    }

    has(key) {
        return this.get(key) !== null;
    }
}

export const localCache = new StorageCache('local');
export const sessionCache = new StorageCache('session');

export const memoryCache = new Map();

export const getFromMemoryCache = (key) => {
    const item = memoryCache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > CACHE_EXPIRY_MS) {
        memoryCache.delete(key);
        return null;
    }

    return item.data;
};

export const setToMemoryCache = (key, data) => {
    memoryCache.set(key, {
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
    });
};
