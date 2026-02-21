import { adminApi, type GalleryImage } from './adminApi';

// Helper function to construct full image URLs
export const getImageUrl = (url: string): string => {
    // If URL is already absolute, return as-is
    if (url.startsWith('http')) {
        return url;
    }
    // Return relative URL - Vite proxy will forward to backend
    return url.startsWith('/') ? url : `/${url}`;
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
