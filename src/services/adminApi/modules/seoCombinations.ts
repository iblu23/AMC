import type { AdminApiRequestClient } from '../core/types';
import type {
    EntityOption,
    CombinationConfig,
    CombinationPreview,
} from '@/types/seoCombinations';

export interface SeoCombinationGenerationReport {
    generatedAt: string;
    totalCombinations: number;
    combinationsGenerated: number;
    combinationsAlreadyExisted: number;
    combinationsSkipped: number;
    errors: Array<{
        combination: string;
        error: string;
    }>;
    performance: {
        durationMs: number;
        combinationsPerSecond: number;
    };
}

export interface SeoCombinationsApi {
    getEntities(
        type: 'location' | 'procedure' | 'doctor',
        baseDimension?: 'location' | 'procedure' | 'doctor',
        selectedBaseIds?: number[]
    ): Promise<EntityOption[]>;
    previewCombinations(config: CombinationConfig): Promise<CombinationPreview>;
    generateCombinations(config: CombinationConfig): Promise<SeoCombinationGenerationReport>;
}

export const createSeoCombinationsModule = (
    client: Pick<AdminApiRequestClient, 'request'>
): SeoCombinationsApi => ({
    async getEntities(type, baseDimension, selectedBaseIds) {
        const params = new URLSearchParams({ type });
        if (baseDimension && selectedBaseIds && selectedBaseIds.length > 0) {
            params.append('baseDimension', baseDimension);
            params.append('selectedBaseIds', selectedBaseIds.join(','));
        }

        const response = await client.request<EntityOption[]>(
            `/seo-combinations/entities?${params}`
        );

        if (!response.success || !response.data) {
            throw new Error(response.error || 'Failed to fetch entities');
        }

        return response.data;
    },

    async previewCombinations(config) {
        const response = await client.request<CombinationPreview>('/seo-combinations/preview', {
            method: 'POST',
            body: JSON.stringify(config),
        });

        if (!response.success || !response.data) {
            throw new Error(response.error || 'Failed to preview combinations');
        }

        return response.data;
    },

    async generateCombinations(config) {
        const response = await client.request<SeoCombinationGenerationReport>(
            '/seo-combinations/generate',
            {
                method: 'POST',
                body: JSON.stringify(config),
            }
        );

        if (!response.success || !response.data) {
            throw new Error(response.error || 'Failed to generate combinations');
        }

        return response.data;
    },
});
