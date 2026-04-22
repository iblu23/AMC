/**
 * Shared types and normalisation helpers for the **SEO Command Center** hub.
 *
 * Each pillar page on the marketing site (`home`, `kontakt`, `zespol`, …) can
 * have **per-locale overrides** authored from the superadmin admin hub. These
 * overrides are persisted in the `page_seo_overrides` table and merged over
 * the hardcoded fallback in the corresponding `page.tsx` during SSR.
 *
 * Contract with the rest of the codebase:
 *  - `normalizePageSeoOverride()` accepts any payload (DB row or HTTP body)
 *    and returns a well-formed `PageSeoOverride` — never throws.
 *  - Callers never have to null-check individual fields. Empty strings mean
 *    "no override" and downstream consumers (`generatePageMetadata`,
 *    `generateMetadata` in pages) must fall back to their hardcoded defaults.
 *  - JSON fields (`schemaMarkup`, `hreflangOverrides`) round-trip as raw
 *    strings so the admin UI can keep invalid drafts without losing them.
 */
import { SUPPORTED_LANGUAGES } from '@/features/seo/services/seoConfig';

export type PageSeoLocale = string;

/** Canonical list of locales accepted by the hub. Mirrors `SUPPORTED_LANGUAGES`. */
export const PAGE_SEO_LOCALES: readonly PageSeoLocale[] =
    SUPPORTED_LANGUAGES as readonly PageSeoLocale[];

/**
 * Stable key enum for pages that can be overridden. Keep in sync with the
 * pillar pages inventoried in `SEO_LOCATIONS_MAP.md`. New keys added here are
 * safe — the DB column is `text`, not a pg enum, so no migration is required.
 */
export const PAGE_SEO_KEYS = [
    'home',
    'zabiegi',
    'aktualnosci',
    'dla-pacjentow',
    'zespol',
    'galeria',
    'kontakt',
    'nasze-centrum',
    'konsultacja',
    'cennik',
    'booking',
    'medical-travel',
    'international-plastic-surgery-poland',
    'plastic-surgery-germany-patients',
    'plastic-surgery-uk-patients',
    'plastic-surgery-usa-patients',
    'polityka-prywatnosci',
    'regulamin',
    'polityka-cookies',
] as const;

export type PageSeoKey = (typeof PAGE_SEO_KEYS)[number];

export function isPageSeoKey(value: unknown): value is PageSeoKey {
    return typeof value === 'string' && (PAGE_SEO_KEYS as readonly string[]).includes(value);
}

export function isPageSeoLocale(value: unknown): value is PageSeoLocale {
    return typeof value === 'string' && (PAGE_SEO_LOCALES as readonly string[]).includes(value);
}

export type MetaRobotsValue =
    | 'index, follow'
    | 'index, nofollow'
    | 'noindex, follow'
    | 'noindex, nofollow';

export const META_ROBOTS_OPTIONS: readonly MetaRobotsValue[] = [
    'index, follow',
    'index, nofollow',
    'noindex, follow',
    'noindex, nofollow',
];

export type TwitterCardType = 'summary' | 'summary_large_image' | 'app' | 'player';
export const TWITTER_CARD_OPTIONS: readonly TwitterCardType[] = [
    'summary',
    'summary_large_image',
    'app',
    'player',
];

export interface PageSeoOverride {
    pageKey: PageSeoKey;
    locale: PageSeoLocale;
    titleTag: string;
    metaDescription: string;
    canonicalUrl: string;
    h1Override: string;
    focusKeywords: string;
    metaRobots: string;
    noindex: boolean;
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    ogImageAlt: string;
    twitterCard: string;
    twitterTitle: string;
    twitterDescription: string;
    /** Raw JSON string — round-trips losslessly. */
    hreflangOverrides: string;
    /** Raw JSON string — round-trips losslessly. */
    schemaMarkup: string;
    breadcrumbsEnabled: boolean;
    seoScore: number | null;
    updatedAt: string | null;
    updatedBy: number | null;
}

export function createEmptyPageSeoOverride(
    pageKey: PageSeoKey,
    locale: PageSeoLocale
): PageSeoOverride {
    return {
        pageKey,
        locale,
        titleTag: '',
        metaDescription: '',
        canonicalUrl: '',
        h1Override: '',
        focusKeywords: '',
        metaRobots: '',
        noindex: false,
        ogTitle: '',
        ogDescription: '',
        ogImageUrl: '',
        ogImageAlt: '',
        twitterCard: '',
        twitterTitle: '',
        twitterDescription: '',
        hreflangOverrides: '',
        schemaMarkup: '',
        breadcrumbsEnabled: true,
        seoScore: null,
        updatedAt: null,
        updatedBy: null,
    };
}

function coerceString(value: unknown, maxLength: number): string {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (trimmed.length === 0) return '';
    return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function coerceBoolean(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (v === 'true' || v === '1') return true;
        if (v === 'false' || v === '0') return false;
    }
    return fallback;
}

function coerceRawJsonString(value: unknown, maxLength: number): string {
    if (value == null) return '';
    if (typeof value === 'string') {
        return value.length > maxLength ? value.slice(0, maxLength) : value;
    }
    // DB JSON columns return already-parsed objects — re-serialize.
    try {
        const serialized = JSON.stringify(value, null, 2);
        return serialized.length > maxLength ? serialized.slice(0, maxLength) : serialized;
    } catch {
        return '';
    }
}

export interface NormalizeOptions {
    pageKey: PageSeoKey;
    locale: PageSeoLocale;
}

/**
 * Normalise an unknown payload (DB row or HTTP body) into a well-formed
 * `PageSeoOverride`. Never throws — all type/length violations are silently
 * clamped or reset to the safe default. The `options.pageKey` and
 * `options.locale` always win over whatever the input claims, because the
 * caller has already authoritatively scoped the write.
 */
export function normalizePageSeoOverride(
    input: unknown,
    options: NormalizeOptions
): PageSeoOverride {
    const base = createEmptyPageSeoOverride(options.pageKey, options.locale);
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return base;
    }

    const src = input as Record<string, unknown>;

    base.titleTag = coerceString(src.titleTag ?? src.title_tag, 200);
    base.metaDescription = coerceString(src.metaDescription ?? src.meta_description, 400);
    base.canonicalUrl = coerceString(src.canonicalUrl ?? src.canonical_url, 2_000);
    base.h1Override = coerceString(src.h1Override ?? src.h1_override, 200);
    base.focusKeywords = coerceString(src.focusKeywords ?? src.focus_keywords, 600);
    base.metaRobots = coerceString(src.metaRobots ?? src.meta_robots, 80);
    base.noindex = coerceBoolean(src.noindex, false);

    base.ogTitle = coerceString(src.ogTitle ?? src.og_title, 200);
    base.ogDescription = coerceString(src.ogDescription ?? src.og_description, 400);
    base.ogImageUrl = coerceString(src.ogImageUrl ?? src.og_image_url, 2_000);
    base.ogImageAlt = coerceString(src.ogImageAlt ?? src.og_image_alt, 200);
    base.twitterCard = coerceString(src.twitterCard ?? src.twitter_card, 40);
    base.twitterTitle = coerceString(src.twitterTitle ?? src.twitter_title, 200);
    base.twitterDescription = coerceString(
        src.twitterDescription ?? src.twitter_description,
        400
    );

    base.hreflangOverrides = coerceRawJsonString(
        src.hreflangOverrides ?? src.hreflang_overrides,
        4_000
    );
    base.schemaMarkup = coerceRawJsonString(src.schemaMarkup ?? src.schema_markup, 20_000);
    base.breadcrumbsEnabled = coerceBoolean(
        src.breadcrumbsEnabled ?? src.breadcrumbs_enabled,
        true
    );

    const score = Number(src.seoScore ?? src.seo_score);
    base.seoScore = Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : null;

    if (typeof src.updatedAt === 'string' && src.updatedAt.trim().length > 0) {
        base.updatedAt = src.updatedAt.trim();
    } else if (src.updated_at instanceof Date) {
        base.updatedAt = src.updated_at.toISOString();
    }

    const updatedBy = Number(src.updatedBy ?? src.updated_by);
    base.updatedBy = Number.isFinite(updatedBy) && updatedBy > 0 ? updatedBy : null;

    return base;
}

/**
 * Parse the `schemaMarkup` JSON string — returns the parsed object (or array)
 * when valid, otherwise `null`. Pages must fall back to their default schema
 * when `null`. An empty string also yields `null`.
 */
export function parsePageSchemaMarkup(rawSchemaMarkup: string): unknown | null {
    const trimmed = rawSchemaMarkup.trim();
    if (!trimmed) return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return null;
    }
}

/**
 * Parse the `hreflangOverrides` JSON string. Accepted shape:
 *   { "pl": "https://…", "en": "https://…", "x-default": "https://…" }
 */
export function parsePageHreflangOverrides(
    rawHreflangOverrides: string
): Record<string, string> | null {
    const trimmed = rawHreflangOverrides.trim();
    if (!trimmed) return null;

    let parsed: unknown;
    try {
        parsed = JSON.parse(trimmed);
    } catch {
        return null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const result: Record<string, string> = {};
    for (const [rawKey, rawValue] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof rawValue !== 'string') continue;
        const key = rawKey.trim();
        const value = rawValue.trim();
        if (!key || !value) continue;
        result[key] = value;
    }
    return Object.keys(result).length > 0 ? result : null;
}

/**
 * Compute a simple SEO score (0-100) for the override. Used for the overview
 * panel rollup and the header score pill.
 *
 * Scoring rubric (total 100):
 *   - Title present + ≤60 chars  → 25
 *   - Description present + ≤160 → 25
 *   - OG title + description     → 15
 *   - OG image                   → 10
 *   - Canonical URL              → 10
 *   - Focus keywords             → 5
 *   - Schema markup (valid JSON) → 10
 */
/**
 * Shape compatible with `PageMetadataOptions` from `generatePageMetadata.ts`.
 * Kept loose (no direct import) to keep this file runnable outside Next.js.
 */
export interface GeneratePageMetadataInput {
    title: string;
    description: string;
    canonical?: string;
    keywords?: string[];
    image?: string;
    imageAlt?: string;
    noIndex?: boolean;
    locale?: string;
    [key: string]: unknown;
}

/**
 * Merge an admin-authored `PageSeoOverride` over the hardcoded `options`
 * passed to `generatePageMetadata`. Any field left blank in the override
 * preserves the page's hardcoded fallback. Use this helper in
 * `generateMetadata` of every pillar page:
 *
 * ```ts
 * const override = await loadPageSeoOverride('home', locale);
 * return generatePageMetadata(applyPageSeoOverride({
 *   title: 'Home',
 *   description: '...',
 *   canonical: '/',
 *   locale,
 * }, override));
 * ```
 */
export function applyPageSeoOverride<T extends GeneratePageMetadataInput>(
    options: T,
    override: PageSeoOverride | null | undefined
): T {
    if (!override) return options;

    const merged = { ...options } as T & GeneratePageMetadataInput;

    if (override.titleTag) merged.title = override.titleTag;
    if (override.metaDescription) merged.description = override.metaDescription;
    if (override.canonicalUrl) merged.canonical = override.canonicalUrl;
    if (override.ogImageUrl) merged.image = override.ogImageUrl;
    if (override.ogImageAlt) merged.imageAlt = override.ogImageAlt;
    if (override.noindex) merged.noIndex = true;

    if (override.focusKeywords) {
        const extra = override.focusKeywords
            .split(',')
            .map((k) => k.trim())
            .filter((k) => k.length > 0);
        if (extra.length > 0) {
            const existing = Array.isArray(merged.keywords) ? merged.keywords : [];
            merged.keywords = [...new Set([...extra, ...existing])];
        }
    }

    return merged;
}

export function scorePageSeoOverride(override: PageSeoOverride): number {
    let score = 0;

    if (override.titleTag.length > 0) score += 15;
    if (override.titleTag.length > 0 && override.titleTag.length <= 60) score += 10;

    if (override.metaDescription.length > 0) score += 15;
    if (override.metaDescription.length > 0 && override.metaDescription.length <= 160) score += 10;

    if (override.ogTitle.length > 0 && override.ogDescription.length > 0) score += 15;
    if (override.ogImageUrl.length > 0) score += 10;
    if (override.canonicalUrl.length > 0) score += 10;
    if (override.focusKeywords.length > 0) score += 5;
    if (parsePageSchemaMarkup(override.schemaMarkup) !== null) score += 10;

    return Math.max(0, Math.min(100, score));
}
