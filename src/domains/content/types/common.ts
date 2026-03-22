/** Content Domain — Shared Types */

/** All recognized content sub-domain categories. */
export type ContentSubDomain = 'news' | 'patient-content' | 'testimonials' | 'gallery' | 'staff';

/** Generic content entity status. */
export type PublishStatus = 'draft' | 'published';

/** Shared SEO metadata shape used across content sub-domains. */
export interface ContentSeoMetadata {
    seoTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    schemaMarkup?: unknown;
    hreflangOverrides?: Record<string, string>;
}

/** API-level pagination shape returned by content list endpoints. */
export interface ContentPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
