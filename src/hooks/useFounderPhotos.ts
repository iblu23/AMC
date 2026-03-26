import { useState, useEffect } from 'react';
import { adminApi, type FounderPhoto } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

const founderPhotosCache: { data: FounderPhoto[] | null; timestamp: number } = {
    data: null,
    timestamp: 0,
};
const CACHE_TTL_MS = 60_000;

function getCached(): FounderPhoto[] | null {
    if (!founderPhotosCache.data) return null;
    if (Date.now() - founderPhotosCache.timestamp > CACHE_TTL_MS) {
        founderPhotosCache.data = null;
        return null;
    }
    return founderPhotosCache.data;
}

function setCache(data: FounderPhoto[]): void {
    founderPhotosCache.data = data;
    founderPhotosCache.timestamp = Date.now();
}

export function useFounderPhotos() {
    const [photos, setPhotos] = useState<FounderPhoto[]>(() => getCached() ?? []);
    const [loading, setLoading] = useState(() => getCached() === null);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            const cached = getCached();
            if (cached && cached.length > 0) {
                setLoading(false);
            } else {
                setLoading(true);
            }

            try {
                const response = await fetchWithRetry(() => adminApi.getFounderPhotos());
                if (!cancelled && response.data) {
                    const active = response.data.filter((p: FounderPhoto) => p.is_active === 1);
                    setPhotos(active);
                    setCache(active);
                } else if (!cancelled) {
                    setPhotos([]);
                }
            } catch {
                if (!cancelled) {
                    const fallback = getCached();
                    setPhotos(fallback ?? []);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, []);

    return { photos, loading };
}
