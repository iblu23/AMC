import { useState, useEffect } from 'react';
import { adminApi, type GallerySection, type GallerySectionPhoto, type GalleryImage } from '../services/adminApi';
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

export function useSectionPhotos(sectionKey: string, options?: { fallbackToImages?: boolean }) {
    const [photos, setPhotos] = useState<GallerySectionPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fallback = options?.fallbackToImages ?? false;

    useEffect(() => {
        if (!sectionKey) return;

        const loadFallbackImages = async () => {
            // Try all gallery section photos first (where uploads actually live)
            const allResponse = await fetchWithRetry(() => adminApi.getAllGallerySectionPhotos());
            if (allResponse.data && allResponse.data.length > 0) {
                setPhotos(allResponse.data);
                return;
            }
            // Last resort: try the images table
            const imgResponse = await fetchWithRetry(() => adminApi.getImages(undefined, 1, 50));
            if (imgResponse.data && imgResponse.data.length > 0) {
                const mapped: GallerySectionPhoto[] = imgResponse.data.map((img: GalleryImage) => ({
                    id: img.id,
                    section_key: sectionKey,
                    filename: img.filename || img.original_name,
                    original_name: img.original_name,
                    url: img.url,
                    alt_text: img.alt_text || undefined,
                    order_index: 0,
                    size: img.size,
                    mime_type: img.mime_type,
                    width: img.width,
                    height: img.height,
                    created_at: img.created_at || '',
                }));
                setPhotos(mapped);
            }
        };

        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetchWithRetry(() => adminApi.getSectionPhotos(sectionKey));
                if (response.data && response.data.length > 0) {
                    setPhotos(response.data);
                } else if (fallback) {
                    await loadFallbackImages();
                }
            } catch {
                // Section may not exist (404) or other error — try fallback
                if (fallback) {
                    try {
                        await loadFallbackImages();
                    } catch (fallbackErr) {
                        setError(fallbackErr instanceof Error ? fallbackErr.message : 'Failed to load photos');
                    }
                } else {
                    setError('Failed to load section photos');
                }
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [sectionKey, fallback]);

    return { photos, loading, error };
}
