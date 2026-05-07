/**
 * Lightweight public-facing API client.
 *
 * Covers only the endpoints needed by public marketing pages
 * (gallery sections, section photos). Importing
 * this file pulls in ~3 KB instead of the full adminApi barrel
 * (~51 KB: index + types + SEO/pricing/staff modules).
 *
 * Auth-free: both endpoints are public and require no token.
 */

import { runtimeEnv } from '@/lib/runtimeEnv';
import type { ApiResponse } from '@/services/adminApi/core/types';
import type { GallerySection, GallerySectionPhoto } from '@/services/adminApi';

const BASE = runtimeEnv.apiUrl;

async function apiFetch<T>(endpoint: string): Promise<ApiResponse<T>> {
    const response = await fetch(`${BASE}${endpoint}`, {
        headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
        return { success: false, error: `HTTP ${response.status}` };
    }
    return response.json() as Promise<ApiResponse<T>>;
}

export async function getGallerySections(): Promise<ApiResponse<GallerySection[]>> {
    return apiFetch<GallerySection[]>('/gallery-sections');
}

export async function getSectionPhotos(
    sectionKey: string
): Promise<ApiResponse<GallerySectionPhoto[]>> {
    return apiFetch<GallerySectionPhoto[]>(`/gallery-sections/${sectionKey}/photos`);
}
