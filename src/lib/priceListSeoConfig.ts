/**
 * Shared types + helpers for admin-managed SEO configuration of the `/cennik`
 * marketing price list page.
 *
 * The configuration is persisted as a single JSON blob in the `site_settings`
 * table under the `price_list_seo_config` key. Both the admin dashboard and
 * the marketing page consume this module so the read/write shape stays in
 * lockstep between the two surfaces.
 *
 * SEO concerns covered:
 *  - Per-locale meta title/description/keywords overrides
 *  - Admin-authored JSON-LD block (raw string, dynamically injected into the
 *    page head/body as `<script type="application/ld+json">`)
 *  - Admin-authored `hreflang` overrides (raw JSON map `{ [hreflang]: url }`
 *    merged into Next.js `alternates.languages`)
 *
 * All JSON inputs are stored as pretty-printed strings so the admin surface
 * can round-trip them losslessly (leading whitespace, trailing commas caught
 * by validation, etc.).
 */

import { LOCALE_MAP, SUPPORTED_LANGUAGES } from '@/features/seo/services/seoConfig';

/**
 * Narrowed locale type. `SUPPORTED_LANGUAGES` from `seoConfig` is typed as
 * `string[]`, so we keep our own string alias instead of doing a risky cast.
 */
export type PriceListSeoLocale = string;

/** Canonical key used in the `site_settings` table. */
export const PRICE_LIST_SEO_CONFIG_KEY = 'price_list_seo_config';

/** Internal canonical path for the price list page (before locale prefixing). */
export const PRICE_LIST_CANONICAL_PATH = '/cennik';

/** Locales supported by admin overrides. Mirrors `SUPPORTED_LANGUAGES`. */
export const PRICE_LIST_SEO_LOCALES: readonly PriceListSeoLocale[] =
    SUPPORTED_LANGUAGES as readonly PriceListSeoLocale[];

export interface PriceListSeoLocaleOverride {
    /** Page title override (without site name suffix). Empty → use defaults. */
    title: string;
    /** Meta description override. Empty → use defaults. */
    description: string;
    /** Keywords override (comma-separated string). Empty → use defaults. */
    keywords: string;
}

export interface PriceListSeoConfig {
    /**
     * Per-locale meta title/description/keywords overrides. Missing locales
     * fall back to the hard-coded defaults in the page.
     */
    perLocale: Record<PriceListSeoLocale, PriceListSeoLocaleOverride>;
    /**
     * Admin-authored JSON-LD payload, stored verbatim as a string so invalid
     * drafts round-trip cleanly. Injected into the `/cennik` page only when
     * it parses as valid JSON.
     */
    jsonLd: string;
    /**
     * Admin-authored `hreflang` override map (`{ [hreflang]: "https://…" }`),
     * stored verbatim. Merged into Next.js `alternates.languages` when valid
     * JSON. Missing keys fall back to the framework-generated hreflang set.
     */
    hreflangOverrides: string;
    /** ISO timestamp of the last admin save. Client-side display only. */
    updatedAt: string | null;
}

export function createEmptyPriceListSeoLocaleOverride(): PriceListSeoLocaleOverride {
    return { title: '', description: '', keywords: '' };
}

export function createEmptyPriceListSeoConfig(): PriceListSeoConfig {
    const perLocale = Object.fromEntries(
        PRICE_LIST_SEO_LOCALES.map((locale) => [
            locale,
            createEmptyPriceListSeoLocaleOverride(),
        ])
    ) as Record<PriceListSeoLocale, PriceListSeoLocaleOverride>;

    return {
        perLocale,
        jsonLd: '',
        hreflangOverrides: '',
        updatedAt: null,
    };
}

function coerceString(value: unknown, maxLength: number): string {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (trimmed.length === 0) return '';
    return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function coerceRawJsonString(value: unknown, maxLength: number): string {
    if (typeof value !== 'string') return '';
    if (value.length > maxLength) return value.slice(0, maxLength);
    return value;
}

/**
 * Normalise an unknown payload (from DB or an HTTP PUT request) into a
 * well-formed `PriceListSeoConfig`. Unknown locales are dropped. Values that
 * fail basic type checks fall back to empty strings so downstream consumers
 * can trust the shape without re-validating.
 */
export function normalizePriceListSeoConfig(input: unknown): PriceListSeoConfig {
    const base = createEmptyPriceListSeoConfig();
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return base;
    }

    const source = input as Record<string, unknown>;
    const sourcePerLocale =
        source.perLocale && typeof source.perLocale === 'object' && !Array.isArray(source.perLocale)
            ? (source.perLocale as Record<string, unknown>)
            : {};

    for (const locale of PRICE_LIST_SEO_LOCALES) {
        const localeSource = sourcePerLocale[locale];
        if (!localeSource || typeof localeSource !== 'object' || Array.isArray(localeSource)) {
            continue;
        }

        const record = localeSource as Record<string, unknown>;
        base.perLocale[locale] = {
            title: coerceString(record.title, 200),
            description: coerceString(record.description, 400),
            keywords: coerceString(record.keywords, 600),
        };
    }

    base.jsonLd = coerceRawJsonString(source.jsonLd, 20_000);
    base.hreflangOverrides = coerceRawJsonString(source.hreflangOverrides, 4_000);

    if (typeof source.updatedAt === 'string' && source.updatedAt.trim().length > 0) {
        base.updatedAt = source.updatedAt.trim();
    }

    return base;
}

/**
 * Attempt to parse `jsonLd` — returns the parsed object when valid, otherwise
 * `null`. Pages should fall back to their default schema when `null`.
 */
export function parseJsonLdOverride(rawJsonLd: string): unknown | null {
    const trimmed = rawJsonLd.trim();
    if (!trimmed) return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return null;
    }
}

/**
 * Parse the `hreflangOverrides` JSON map. Accepted shape:
 *   { "pl": "https://…", "en": "https://…", "x-default": "https://…", … }
 * Values must be non-empty strings. Returns a `Record<string, string>` or
 * `null` if the raw string is empty or invalid.
 */
export function parseHreflangOverrides(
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

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
    }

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
 * Merge admin hreflang overrides into the framework-generated hreflang map.
 * Admin overrides win; missing locales keep their generated values.
 */
export function mergeHreflangOverrides(
    generatedHreflang: Record<string, string>,
    overrides: Record<string, string> | null
): Record<string, string> {
    if (!overrides) return generatedHreflang;
    return { ...generatedHreflang, ...overrides };
}

/**
 * Build a sensible default hreflang override map for the price list page —
 * absolute URLs matching the site origin for every supported locale plus
 * `x-default`. Admins can then tweak individual URLs before saving.
 */
export function buildDefaultHreflangOverrides(siteUrl: string): Record<string, string> {
    const normalizedSite = siteUrl.replace(/\/+$/, '');
    const result: Record<string, string> = {};

    for (const locale of PRICE_LIST_SEO_LOCALES) {
        const hreflang = LOCALE_MAP[locale]?.hreflang ?? locale;
        result[hreflang] = `${normalizedSite}/${locale}${PRICE_LIST_CANONICAL_PATH}`;
    }
    result['x-default'] = `${normalizedSite}/en${PRICE_LIST_CANONICAL_PATH}`;

    return result;
}

/**
 * Build a best-effort default JSON-LD payload for the price list page.
 * Combines a `LocalBusiness` anchor (reused from `medicalSchema.ts` via a
 * `@id` reference so tooling can merge the two) with a `CollectionPage`
 * `mainEntity` describing the transparent price list.
 *
 * Intentionally schema-flexible: admins can trim or enrich the returned
 * object before pasting it into the textarea.
 */
export function buildDefaultPriceListJsonLd(opts: {
    siteUrl: string;
    siteName: string;
    clinicName: string;
    locale: PriceListSeoLocale;
    title: string;
    description: string;
}): Record<string, unknown> {
    const normalizedSite = opts.siteUrl.replace(/\/+$/, '');
    const pageUrl = `${normalizedSite}/${opts.locale}${PRICE_LIST_CANONICAL_PATH}`;

    return {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#price-list`,
        name: opts.title,
        description: opts.description,
        url: pageUrl,
        inLanguage: opts.locale,
        isPartOf: {
            '@type': 'WebSite',
            '@id': `${normalizedSite}/#website`,
            name: opts.siteName,
            url: normalizedSite,
        },
        about: {
            '@type': 'LocalBusiness',
            '@id': `${normalizedSite}/#local-business`,
            name: opts.clinicName,
        },
        mainEntity: {
            '@type': 'OfferCatalog',
            name: opts.title,
            provider: {
                '@type': 'MedicalClinic',
                '@id': `${normalizedSite}/#medical-clinic`,
                name: opts.clinicName,
            },
            inLanguage: opts.locale,
        },
        potentialAction: {
            '@type': 'ReadAction',
            target: [pageUrl],
        },
    };
}
