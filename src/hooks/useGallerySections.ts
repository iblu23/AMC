import { useState, useEffect } from 'react';
import type { GallerySection, GallerySectionPhoto } from '@/services/adminApi';
import { getGallerySections, getSectionPhotos } from '@/services/publicApiClient';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export type GallerySectionPublic = GallerySection;
export type { GallerySectionPhoto };

const DEFAULT_SECTION_KEYS = ['home_featured', 'home_team', 'our_center', 'gallery_main'] as const;

/** In-memory cache for section photos to avoid redundant API calls.
 *  Multiple components (FeaturedGallery, PhotoGridCarousel, TeamPhotosCarousel)
 *  often request the same sections — caching eliminates duplicate fetches. */
const sectionPhotosCache = new Map<string, { data: GallerySectionPhoto[]; timestamp: number }>();
const SECTION_CACHE_TTL_MS = 60_000; // 1 minute

function getCachedPhotos(key: string): GallerySectionPhoto[] | null {
    const entry = sectionPhotosCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > SECTION_CACHE_TTL_MS) {
        sectionPhotosCache.delete(key);
        return null;
    }
    return entry.data;
}

function setCachedPhotos(key: string, data: GallerySectionPhoto[]): void {
    sectionPhotosCache.set(key, { data, timestamp: Date.now() });
}

const createFallbackSections = (): GallerySectionPublic[] =>
    DEFAULT_SECTION_KEYS.map((sectionKey, index) => ({
        id: -(index + 1),
        section_key: sectionKey,
        title:
            sectionKey === 'home_featured'
                ? 'Featured'
                : sectionKey === 'home_team'
                  ? 'Team'
                  : sectionKey === 'our_center'
                    ? 'Our Center'
                    : 'Gallery',
        description: undefined,
        order_index: index,
        is_active: true,
        created_at: '',
        updated_at: '',
    }));

export function useGallerySections() {
    const [sections, setSections] = useState<GallerySectionPublic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await fetchWithRetry(() => getGallerySections());
                const activeSections = response.data?.filter(
                    (s: GallerySectionPublic) => s.is_active
                );
                if (activeSections && activeSections.length > 0) {
                    setSections(activeSections);
                } else {
                    setSections(createFallbackSections());
                }
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load sections');
                setSections(createFallbackSections());
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    return { sections, loading, error };
}

export function useSectionPhotos(sectionKey: string) {
    const [photos, setPhotos] = useState<GallerySectionPhoto[]>(() => {
        // Synchronously initialise from cache to avoid a loading flash
        return getCachedPhotos(sectionKey) ?? [];
    });
    const [loading, setLoading] = useState(() => getCachedPhotos(sectionKey) === null);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!sectionKey) return;
        let cancelled = false;

        const load = async () => {
            // If cached data already populated state synchronously, skip the
            // loading spinner but still fetch in the background for freshness.
            const cached = getCachedPhotos(sectionKey);
            if (cached && cached.length > 0 && reloadKey === 0) {
                // Already initialised from cache — silently refresh
                setLoading(false);
            } else {
                setLoading(true);
            }
            setError(null);

            try {
                const response = await fetchWithRetry(() => getSectionPhotos(sectionKey));
                if (!cancelled && response.data && response.data.length > 0) {
                    setPhotos(response.data);
                    setCachedPhotos(sectionKey, response.data);
                } else if (!cancelled) {
                    setPhotos([]);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(e instanceof Error ? e.message : 'Failed to load section photos');
                    // Fall back to cached data if available
                    const fallback = getCachedPhotos(sectionKey);
                    if (fallback) {
                        setPhotos(fallback);
                    } else {
                        setPhotos([]);
                    }
                }
            }

            if (!cancelled) setLoading(false);
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [sectionKey, reloadKey]);

    const retry = () => setReloadKey((prev) => prev + 1);

    return { photos, loading, error, retry };
}
