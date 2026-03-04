import { useState, useEffect } from 'react';
import { adminApi, type GallerySection, type GallerySectionPhoto } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export type GallerySectionPublic = GallerySection;
export type { GallerySectionPhoto };

const DEFAULT_SECTION_KEYS = ['home_featured', 'home_team', 'our_center', 'gallery_main'] as const;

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
                const response = await fetchWithRetry(() => adminApi.getGallerySections());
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
    const [photos, setPhotos] = useState<GallerySectionPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!sectionKey) return;
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError(null);

            try {
                const response = await fetchWithRetry(() => adminApi.getSectionPhotos(sectionKey));
                if (!cancelled && response.data && response.data.length > 0) {
                    setPhotos(response.data);
                } else if (!cancelled) {
                    setPhotos([]);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(e instanceof Error ? e.message : 'Failed to load section photos');
                    setPhotos([]);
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
