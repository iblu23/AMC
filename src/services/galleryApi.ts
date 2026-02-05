const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Helper function to construct full image URLs
export const getImageUrl = (url: string): string => {
    // If URL is already absolute, return as-is
    if (url.startsWith('http')) {
        return url;
    }
    // Return relative URL - Vite proxy will forward to backend
    return url.startsWith('/') ? url : `/${url}`;
};

interface GalleryImage {
    id: number;
    filename: string;
    original_name: string;
    url: string;
    alt_text?: string;
    category?: string;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
}

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

class GalleryApiService {
    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
        const url = `${API_BASE_URL}${endpoint}`;

        const config: RequestInit = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        };

        try {
            const response = await fetch(url, config);
            let data;
            try {
                const text = await response.text();
                if (!text) {
                    throw new Error('Empty response from server');
                }
                data = JSON.parse(text);
            } catch (parseError) {
                const errorMessage =
                    parseError instanceof Error ? parseError.message : 'Unknown parse error';
                throw new Error(`Invalid JSON response: ${errorMessage}`);
            }

            if (!response.ok) {
                throw new Error(data.error || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('Gallery API request failed:', error);
            throw error;
        }
    }

    async getGalleryImages(category?: string, page = 1, limit = 50): Promise<GalleryImage[]> {
        const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
        if (category) params.append('category', category);

        const response = await this.request<GalleryImage[]>(`/images?${params}`);
        return response.data || [];
    }

    async getGalleryCategories(): Promise<{ category: string; count: number }[]> {
        const response =
            await this.request<{ category: string; count: number }[]>('/images/categories');
        return response.data || [];
    }
}

export const galleryApi = new GalleryApiService();
export type { GalleryImage };
