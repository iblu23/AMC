import { listStaffInService } from '@/server/services/staffService';

export interface StaffProfileRow {
    id: number;
    name: string;
    title: string;
    specialization: string | null;
    specialties: string | null;
    top_skills: string | null;
    achievements: string | null;
    patient_style: string | null;
    groups_clubs: string | null;
    best_procedures: string | null;
    total_surgeries: number | null;
    happy_patients_percent: number | null;
    bio: string | null;
    image_url: string | null;
    image_alt: string | null;
    email: string | null;
    phone: string | null;
    slug: string;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    canonical_url: string | null;
    seo_data?: unknown;
    is_active?: number | boolean;
}

function normalizeLocale(locale?: string): string | undefined {
    if (!locale) return undefined;
    const normalized = locale.trim().toLowerCase();
    if (!normalized || normalized === 'pl') return undefined;
    return normalized;
}

export async function getActiveStaffBySlug(
    slug: string,
    locale?: string
): Promise<StaffProfileRow | null> {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) return null;

    const rows = (await listStaffInService({
        activeOnly: true,
        lang: normalizeLocale(locale),
    })) as StaffProfileRow[];

    return (
        rows.find((row) => {
            const rowSlug = String(row.slug ?? '')
                .trim()
                .toLowerCase();
            const activeValue = row.is_active;
            const active =
                activeValue === undefined
                    ? true
                    : typeof activeValue === 'boolean'
                      ? activeValue
                      : Number(activeValue) === 1;
            return active && rowSlug === normalizedSlug;
        }) ?? null
    );
}
