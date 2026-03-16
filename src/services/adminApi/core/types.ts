export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    code?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type UploadProgressCallback = (progressPercent: number) => void;

export interface InMemoryCacheEntry<T> {
    value: ApiResponse<T>;
    freshUntil: number;
    staleUntil: number;
}

export interface AdminApiRequestClient {
    request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>>;
    requestWithSWRCache<T>(
        cacheKey: string,
        endpoint: string,
        options: RequestInit,
        config: { ttlMs: number; swrMs: number },
        bypassCache?: boolean
    ): Promise<ApiResponse<T>>;
    requestWithUploadProgress<T>(
        endpoint: string,
        formData: FormData,
        onProgress?: UploadProgressCallback
    ): Promise<ApiResponse<T>>;
}
