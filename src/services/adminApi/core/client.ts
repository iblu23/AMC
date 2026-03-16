import { runtimeEnv } from '@/lib/runtimeEnv';

export const API_BASE_URL = runtimeEnv.apiUrl;

export const normalizeListResponse = (response: {
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
}): {
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
} => {
    if (response.pagination) {
        return { pagination: response.pagination };
    }

    if (
        typeof response.page === 'number' &&
        typeof response.limit === 'number' &&
        typeof response.total === 'number' &&
        typeof response.totalPages === 'number'
    ) {
        return {
            pagination: {
                page: response.page,
                limit: response.limit,
                total: response.total,
                totalPages: response.totalPages,
            },
        };
    }

    return {};
};
