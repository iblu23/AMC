/** Content Domain — Staff Types */

/** Staff consultation availability status. */
export type ConsultationStatus = 'available' | 'unavailable' | 'by_appointment';

/** API-facing staff profile shape (public-facing, includes SEO fields). */
export interface StaffProfile {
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
