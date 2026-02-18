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

    useEffect(() => {
        if (!sectionKey) return;
        const load = async () => {
            setLoading(true);
            try {
                const response = await fetchWithRetry(() => adminApi.getSectionPhotos(sectionKey));
                if (response.data && response.data.length > 0) {
                    setPhotos(response.data);
                } else if (options?.fallbackToImages) {
                    // Section has no photos — fall back to general images table
                    try {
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
                    } catch {
                        // Fallback failed silently — section just stays empty
                    }
                }
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load photos');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [sectionKey, options?.fallbackToImages]);

    return { photos, loading, error };
}
