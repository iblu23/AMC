/**
 * Shared types and pure helpers for the Featured Procedures carousel.
 *
 * This file intentionally has NO 'use client' directive so it can be imported
 * by both Server Components (e.g. DeferredHomeSections) and Client Components
 * (FeaturedProceduresCarousel). Keep this file free of browser-only APIs.
 */

/**
 * Public-facing shape of a procedure as returned by `/api/procedures/featured`.
 * Mirrors the columns selected in
 * `src/server/repositories/procedures.repository.ts#listFeaturedProcedures`,
 * trimmed to the safe, non-PII subset the carousel actually needs.
 */
export interface FeaturedProcedurePublic {
    id: number;
    slug: string;
    name: string;
    description?: string | null;
    detailed_description?: string | null;
    category?: string | null;
    subcategory?: string | null;
    duration_minutes?: number | null;
    image_url?: string | null;
    image_alt?: string | null;
    is_featured?: number | boolean | null;
    order_index?: number | null;
}

export const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const PROCEDURES_ROUTE_SEGMENT: Record<SupportedLocale, 'zabiegi' | 'procedures'> = {
    pl: 'zabiegi',
    en: 'procedures',
    de: 'procedures',
};

/** Resolves the locale-aware base path for procedure detail links, e.g. `/pl/zabiegi`. */
export function resolveProceduresBasePathForLocale(locale: string): string {
    const safe: SupportedLocale = SUPPORTED_LOCALES.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : 'pl';
    return `/${safe}/${PROCEDURES_ROUTE_SEGMENT[safe]}`;
}
