import { useState, useEffect } from 'react';
import { galleryApi, type GalleryImage } from '../services/galleryApi';

interface UseGalleryState {
    images: GalleryImage[];
    loading: boolean;
    error: string | null;
    categories: { category: string; count: number }[];
}

export function useGallery(category?: string) {
    const [state, setState] = useState<UseGalleryState>({
        images: [],
        loading: true,
        error: null,
        categories: [],
    });

    useEffect(() => {
        loadGallery();
    }, [category]);

    const loadGallery = async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));

        try {
            const [imagesResponse, categoriesResponse] = await Promise.all([
                galleryApi.getGalleryImages(category, 1, 50),
                galleryApi.getGalleryCategories(),
            ]);

            setState({
                images: imagesResponse,
                categories: categoriesResponse,
                loading: false,
                error: null,
            });
        } catch (error) {
            console.error('Failed to load gallery:', error);
            setState((prev) => ({
                ...prev,
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to load gallery',
            }));
        }
    };

    const refresh = () => {
        loadGallery();
    };

    return {
        ...state,
        refresh,
    };
}
