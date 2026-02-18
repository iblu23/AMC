import { useState, useEffect } from 'react';
import { adminApi, type GallerySection, type GallerySectionPhoto } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { galleryImages as staticGalleryImages } from '../data/galleryImages';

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

export function useSectionPhotos(sectionKey: string, options?: { fallbackToImages?: boolean }) {
    const [photos, setPhotos] = useState<GallerySectionPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fallback = options?.fallbackToImages ?? false;

    useEffect(() => {
        if (!sectionKey) return;
        let cancelled = false;

        const toStaticPhotos = (): GallerySectionPhoto[] =>
            staticGalleryImages.map((url, i) => ({
                id: -(i + 1),
                section_key: sectionKey,
                filename: url.split('/').pop() || `gallery-${i}.jpg`,
                original_name: url.split('/').pop() || `gallery-${i}.jpg`,
                url,
                alt_text: undefined,
                order_index: i,
                size: 0,
                mime_type: 'image/jpeg',
                width: undefined,
                height: undefined,
                created_at: '',
            }));

        const load = async () => {
            setLoading(true);
            setError(null);

            let hasPhotos = false;
            try {
                const response = await fetchWithRetry(() => adminApi.getSectionPhotos(sectionKey));
                if (!cancelled && response.data && response.data.length > 0) {
                    setPhotos(response.data);
                    hasPhotos = true;
                }
            } catch {
                // API unavailable or section doesn't exist — use fallback
            }

            if (!cancelled && !hasPhotos && fallback && staticGalleryImages.length > 0) {
                setPhotos(toStaticPhotos());
            }

            if (!cancelled) setLoading(false);
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [sectionKey, fallback]);

    return { photos, loading, error };
}
