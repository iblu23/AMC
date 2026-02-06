import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface GallerySectionPublic {
    id: number;
    section_key: string;
    title: string;
    description?: string;
    order_index: number;
    is_active: number;
    photo_count: number;
}

export interface GallerySectionPhoto {
    id: number;
    section_key: string;
    filename: string;
    original_name: string;
    url: string;
    alt_text?: string;
    order_index: number;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
}

export function useGallerySections() {
    const [sections, setSections] = useState<GallerySectionPublic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/gallery-sections`);
                const data = await res.json();
                if (data.success) {
                    setSections(data.data.filter((s: GallerySectionPublic) => s.is_active && s.section_key !== 'home_team'));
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
                const res = await fetch(`${API_BASE_URL}/gallery-sections/${sectionKey}/photos`);
                const data = await res.json();
                if (data.success) {
                    setPhotos(data.data);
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
