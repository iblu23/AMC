import { useState, useEffect } from 'react';
import { adminApi, type GallerySection, type GallerySectionPhoto } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export type GallerySectionPublic = GallerySection;
export type { GallerySectionPhoto };

export function useGallerySections() {
    const [sections, setSections] = useState<GallerySectionPublic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await fetchWithRetry(() => adminApi.getGallerySections());
                if (response.data) {
                    setSections(response.data.filter((s: GallerySectionPublic) => s.is_active));
                }
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load sections');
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

    useEffect(() => {
        if (!sectionKey) return;
        const load = async () => {
            setLoading(true);
            try {
                const response = await fetchWithRetry(() => adminApi.getSectionPhotos(sectionKey));
                if (response.data) {
                    setPhotos(response.data);
                }
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load photos');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [sectionKey]);

    return { photos, loading, error };
}
