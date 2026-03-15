import { useState, useEffect } from 'react';
import { logger } from '@/lib/client-logger';
import { adminApi, type GalleryImage } from '../services/adminApi';
import { galleryApi } from '../services/galleryApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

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
            const PAGE_SIZE = 50;

            const [images, categories] = await fetchWithRetry(() =>
                Promise.all([
                    adminApi.fetchAllPages<GalleryImage>((page) =>
                        adminApi.getImages(category, page, PAGE_SIZE)
                    ),
                    galleryApi.getGalleryCategories(),
                ])
            );

            setState({
                images,
                categories,
                loading: false,
                error: null,
            });
        } catch (error) {
            logger.error('Failed to load gallery:', { error });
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
