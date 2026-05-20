'use client';

import { buildRequestHeaders } from '@/lib/buildRequestHeaders';
import { adminApi } from '@/services/adminApi';
import type {
    CombinationConfig,
    CombinationPreview,
    EntityOption,
} from '@/types/seoCombinations';
import type { SeoCombinationGenerationReport } from '@/services/adminApi/modules/seoCombinations';

/**
 * Thin fetch wrapper for SEO combination routes.
 * Prefer `useAdminApi()` in React components — this client exists for non-hook call sites.
 */
class SimpleSeoApiClient {
    private baseUrl = '/api/seo-combinations';

    private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        const response = await fetch(url, {
            ...options,
            headers: buildRequestHeaders(options, adminApi.getToken()),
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

        let payload: { success: boolean; data?: T; error?: string };
        try {
            payload = JSON.parse(text) as { success: boolean; data?: T; error?: string };
        } catch (parseError) {
            throw new Error(
                `Invalid JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`
            );
        }

        if (!payload.success || payload.data === undefined) {
            throw new Error(payload.error || 'Request failed');
        }

        return payload.data;
    }

    async getEntities(
        type: 'location' | 'procedure' | 'doctor',
        baseDimension?: 'location' | 'procedure' | 'doctor',
        selectedBaseIds?: number[]
    ): Promise<EntityOption[]> {
        const params = new URLSearchParams({ type });
        if (baseDimension && selectedBaseIds && selectedBaseIds.length > 0) {
            params.append('baseDimension', baseDimension);
            params.append('selectedBaseIds', selectedBaseIds.join(','));
        }

        return this.request<EntityOption[]>(`/entities?${params}`);
    }

    async previewCombinations(config: CombinationConfig): Promise<CombinationPreview> {
        return this.request<CombinationPreview>('/preview', {
            method: 'POST',
            body: JSON.stringify(config),
        });
    }

    async generateCombinations(
        config: CombinationConfig
    ): Promise<SeoCombinationGenerationReport> {
        return this.request<SeoCombinationGenerationReport>('/generate', {
            method: 'POST',
            body: JSON.stringify(config),
        });
    }
}

export const simpleSeoApiClient = new SimpleSeoApiClient();
