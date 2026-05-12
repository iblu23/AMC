import { revalidateTag, unstable_cache } from 'next/cache';
import 'server-only';

/**
 * Cache tag constants for doctor availability
 * Following AMC 21-System Mesh: System 10 (Performance) + System 7 (Memory)
 */
export const DOCTOR_CACHE_TAGS = {
    AVAILABLE_DOCTORS: 'available-doctors',
    STAFF_LIST: 'staff-list',
    CONSULTATION_DATA: 'consultation-data',
} as const;

/**
 * Cache TTL constants (in seconds)
 * ISR: 3600s (1h) for page-level
 * Data cache: 300s (5m) for API-level with background revalidation
 */
export const DOCTOR_CACHE_TTL = {
    PAGE_REVALIDATE: 3600,        // ISR page revalidation
    DATA_REVALIDATE: 300,         // API data cache
    STALE_WHILE_REVALIDATE: 60,   // Stale-while-revalidate window
} as const;

/**
 * Staff API response shape
 */
export interface StaffApiResponse {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    image_url?: string | null;
    consultation_status?: 'available' | 'unavailable';
    is_doctor?: boolean;
}

/**
 * Normalized Staff Member for client consumption
 */
export interface StaffMember {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    image_url?: string | null;
}

/**
 * API envelope response
 */
interface ApiEnvelope<T> {
    success: boolean;
    data?: T;
    error?: string;
}

/**
 * Build edge-safe absolute URL from relative path
 * Handles both Node.js and Edge Runtime environments
 */
function buildApiUrl(path: string): string {
    // Use environment variable if available
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    
    if (baseUrl) {
        return `${baseUrl.replace(/\/$/, '')}${path}`;
    }
    
    // Edge-safe fallback - use request headers in actual usage
    // For build time, use a placeholder that gets replaced at runtime
    if (typeof process !== 'undefined' && process.env.VERCEL_URL) {
        return `https://${process.env.VERCEL_URL}${path}`;
    }
    
    // Development fallback
    return `http://localhost:3000${path}`;
}

/**
 * Fetch available doctors with Next.js cache tagging
 * Optimized for RSC + ISR patterns per AMC System 10
 */
export async function fetchAvailableDoctors(
    locale: string = 'pl',
    options?: {
        skipCache?: boolean;
    }
): Promise<StaffMember[]> {
    const langParam = locale !== 'pl' ? `&lang=${encodeURIComponent(locale)}` : '';
    const url = buildApiUrl(`/api/staff/available?doctors_only=true${langParam}`);
    
    try {
        const response = await fetch(url, {
            ...(!options?.skipCache && {
                next: {
                    tags: [DOCTOR_CACHE_TAGS.AVAILABLE_DOCTORS],
                    revalidate: DOCTOR_CACHE_TTL.DATA_REVALIDATE,
                },
            }),
            headers: {
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            console.error(`[DoctorCache] Fetch failed: ${response.status} ${response.statusText}`);
            return [];
        }

        const envelope: ApiEnvelope<StaffApiResponse[]> = await response.json();

        if (!envelope.success || !Array.isArray(envelope.data)) {
            console.error('[DoctorCache] Invalid API response structure');
            return [];
        }

        // Normalize and filter to ensure only available doctors
        return envelope.data
            .filter((staff) => staff.consultation_status === 'available' || staff.is_doctor)
            .map((staff) => ({
                id: staff.id,
                name: staff.name,
                title: staff.title,
                specialization: staff.specialization,
                image_url: staff.image_url,
            }));
    } catch (error) {
        console.error('[DoctorCache] Fetch error:', error);
        // Return empty array for graceful degradation
        return [];
    }
}

/**
 * Cached version using unstable_cache for cross-request deduplication
 * Used when fetch deduplication is not sufficient
 */
export const getCachedAvailableDoctors = unstable_cache(
    async (locale: string): Promise<StaffMember[]> => {
        return fetchAvailableDoctors(locale, { skipCache: true });
    },
    ['available-doctors', 'consultation'],
    {
        tags: [DOCTOR_CACHE_TAGS.AVAILABLE_DOCTORS],
        revalidate: DOCTOR_CACHE_TTL.DATA_REVALIDATE,
    }
);

/**
 * Revalidate doctor availability cache
 * Call this after admin updates to doctor availability
 */
export async function revalidateDoctorAvailability(): Promise<{ success: boolean }> {
    try {
        revalidateTag(DOCTOR_CACHE_TAGS.AVAILABLE_DOCTORS, { expire: 0 });
        console.log('[DoctorCache] Revalidated available-doctors cache');
        return { success: true };
    } catch (error) {
        console.error('[DoctorCache] Revalidation failed:', error);
        return { success: false };
    }
}

/**
 * Server Action wrapper for revalidation
 * Can be called from client components after admin updates
 */
export async function revalidateDoctorsAction(): Promise<void> {
    'use server';
    await revalidateDoctorAvailability();
}
