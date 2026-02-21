/** NEXT.JS PREP: [Status: NEEDS_FIX]
 * Base API service. Used by all public-facing data fetches.
 * 
 * BLOCKERS:
 * - process.env.NEXT_PUBLIC_API_URL → process.env.NEXT_PUBLIC_API_URL (or just '/api')
 * - In Next.js, API routes are same-origin — VITE_API_URL is likely unnecessary
 * 
 * ACTION: Replace process.env.NEXT_PUBLIC_API_URL with process.env.NEXT_PUBLIC_API_URL || '/api'
 * This file works in 'use client' components as-is after the env fix.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

interface ContactFormData {
    name: string;
    email: string;
    phone?: string;
    message: string;
    subject?: string;
}

interface DataItem {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    updatedAt?: string;
}

interface PriceItem {
    name: string;
    price: string;
}

interface PriceCategory {
    category: string;
    items: PriceItem[];
}

class ApiService {
    private baseUrl: string;

    constructor(baseUrl: string = API_BASE_URL) {
        this.baseUrl = baseUrl;
    }

    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
        const url = `${this.baseUrl}${endpoint}`;

        const config: RequestInit = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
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
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Contact form
    async submitContactForm(formData: ContactFormData): Promise<ApiResponse<null>> {
        return this.request('/contact', {
            method: 'POST',
            body: JSON.stringify(formData),
        });
    }

    // Data CRUD operations
    async getItems(params?: {
        page?: number;
        limit?: number;
        search?: string;
    }): Promise<ApiResponse<DataItem[]>> {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', params.page.toString());
        if (params?.limit) queryParams.append('limit', params.limit.toString());
        if (params?.search) queryParams.append('search', params.search);

        const queryString = queryParams.toString();
        return this.request(`/data${queryString ? `?${queryString}` : ''}`);
    }

    async getItem(id: number): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`);
    }

    async createItem(data: {
        title: string;
        description?: string;
    }): Promise<ApiResponse<DataItem>> {
        return this.request('/data', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateItem(
        id: number,
        data: { title?: string; description?: string }
    ): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteItem(id: number): Promise<ApiResponse<DataItem>> {
        return this.request(`/data/${id}`, {
            method: 'DELETE',
        });
    }

    // Health check
    async healthCheck(): Promise<{ status: string; timestamp: string }> {
        const response = await fetch(`${this.baseUrl.replace('/api', '')}/health`);
        try {
            const text = await response.text();
            if (!text) {
                throw new Error('Empty response from server');
            }
            return JSON.parse(text);
        } catch (parseError) {
            const errorMessage =
                parseError instanceof Error ? parseError.message : 'Unknown parse error';
            throw new Error(`Invalid JSON response: ${errorMessage}`);
        }
    }

    // Price list
    async getPriceList(lang?: string): Promise<ApiResponse<PriceCategory[]>> {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return this.request(`/procedures/price-list${params}`);
    }
}

export const apiService = new ApiService();
export type { ContactFormData, DataItem, ApiResponse, PriceCategory, PriceItem };
