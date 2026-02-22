import { adminApi, type GalleryImage } from './adminApi';
import { resolveMediaUrl } from '../utils/mediaUrl';

// Helper function to construct full image URLs
export const getImageUrl = (url: string): string => {
    return resolveMediaUrl(url);
};

// Re-export GalleryImage from the single source of truth
export type { GalleryImage };

class GalleryApiService {
    async getGalleryImages(category?: string, page = 1, limit = 50): Promise<GalleryImage[]> {
        const response = await adminApi.getImages(category, page, limit);
        return (response.data as GalleryImage[]) || [];
    }

    async getGalleryCategories(): Promise<{ category: string; count: number }[]> {
        const response = await adminApi.getImageCategories();
        return (response.data as { category: string; count: number }[]) || [];
    }
}

export const galleryApi = new GalleryApiService();
