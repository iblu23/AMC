'use client';

import type { 
    EntityOption, 
    CombinationConfig, 
    SeoCombination, 
    CombinationPreview,
    GenerationReport 
} from '@/server/services/seoCombinationEngine';

class SimpleSeoApiClient {
    private baseUrl: string;

    constructor() {
        this.baseUrl = '/api/seo-combinations';
    }

    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        
        const response = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            credentials: 'include',
            cache: 'no-store',
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const text = await response.text();
        if (!text) {
            throw new Error('Empty response from server');
        }

        try {
            return JSON.parse(text);
        } catch (parseError) {
            console.error('Parse error:', parseError);
            console.error('Response text:', text);
            throw new Error(`Invalid JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`);
        }
    }

    async getEntities(type: 'location' | 'procedure' | 'doctor', baseDimension?: 'location' | 'procedure' | 'doctor', selectedBaseIds?: number[]): Promise<EntityOption[]> {
        const params = new URLSearchParams({ type });
        if (baseDimension && selectedBaseIds && selectedBaseIds.length > 0) {
            params.append('baseDimension', baseDimension);
            params.append('selectedBaseIds', selectedBaseIds.join(','));
        }

        const response = await this.request<{ success: boolean; data: EntityOption[] }>(
            `/entities?${params}`
        );

        if (!response.success) {
            throw new Error(response.error || 'Failed to fetch entities');
        }

        return response.data;
    }

    async previewCombinations(config: CombinationConfig): Promise<CombinationPreview> {
        const response = await this.request<{ success: boolean; data: CombinationPreview }>(
            '/preview',
            {
                method: 'POST',
                body: JSON.stringify(config),
            }
        );

        if (!response.success) {
            throw new Error(response.error || 'Failed to preview combinations');
        }

        return response.data;
    }

    async generateCombinations(config: CombinationConfig): Promise<GenerationReport> {
        const response = await this.request<{ success: boolean; data: GenerationReport }>(
            '/generate',
            {
                method: 'POST',
                body: JSON.stringify(config),
            }
        );

        if (!response.success) {
            throw new Error(response.error || 'Failed to generate combinations');
        }

        return response.data;
    }
}

export const simpleSeoApiClient = new SimpleSeoApiClient();
