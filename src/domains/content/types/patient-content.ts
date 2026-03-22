/** Content Domain — Patient Content Types */

import type { ContentSeoMetadata } from './common';

/** Valid patient content type categories. */
export const PATIENT_CONTENT_TYPES = ['guide', 'preparation', 'faq', 'resource'] as const;
export type PatientContentType = (typeof PATIENT_CONTENT_TYPES)[number];

/** Valid patient content categories. */
export const PATIENT_CONTENT_CATEGORIES = [
    'before-visit',
    'post-op',
    'stay',
    'finance',
    'general',
] as const;
export type PatientContentCategory = (typeof PATIENT_CONTENT_CATEGORIES)[number];

/** API-facing patient content item shape. */
export interface PatientContentItem {
    id: number;
    content_type: string;
    title: string;
    slug: string;
    summary: string | null;
    content: string | null;
    icon_key: string | null;
    category: string | null;
    file_url: string | null;
    file_name: string | null;
    image_url: string | null;
    seo_metadata: ContentSeoMetadata | null;
    order_index: number;
    is_published: number;
    published_at: string | null;
    created_at: string;
    updated_at: string;
}
