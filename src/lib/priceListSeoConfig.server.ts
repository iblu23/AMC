import 'server-only';

import { log } from '@/lib/logger';
import { type PageSeoLocale } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride, savePageSeoOverride } from '@/lib/pageSeoOverrides.server';

import {
    createEmptyPriceListSeoConfig,
    PRICE_LIST_SEO_LOCALES,
    type PriceListSeoConfig,
} from './priceListSeoConfig';

const CENNIK_KEY = 'cennik' as const;

/**
 * Load the `/cennik` SEO configuration from `page_seo_overrides` (one row per
 * locale). This is now the single source of truth — the legacy
 * `site_settings['price_list_seo_config']` key is no longer written or read.
 *
 * Per-locale fields (title, description, keywords) come from each row's
 * `title_tag`, `meta_description`, and `focus_keywords` columns.
 *
 * The page-global fields (`jsonLd`, `hreflangOverrides`) are stored identically
 * on every locale row (`schema_markup` / `hreflang_overrides`). On read the `pl`
 * row is preferred; the first non-empty row is used as fallback.
 */
export async function loadPriceListSeoConfig(): Promise<PriceListSeoConfig> {
    try {
        const overrides = await Promise.all(
            PRICE_LIST_SEO_LOCALES.map((locale) =>
                loadPageSeoOverride(CENNIK_KEY, locale as PageSeoLocale)
            )
        );

        const config = createEmptyPriceListSeoConfig();
        let latestUpdatedAt: string | null = null;

        for (const override of overrides) {
            config.perLocale[override.locale] = {
                title: override.titleTag,
                description: override.metaDescription,
                keywords: override.focusKeywords,
            };
            if (override.updatedAt != null) {
                if (latestUpdatedAt === null || override.updatedAt > latestUpdatedAt) {
                    latestUpdatedAt = override.updatedAt;
                }
            }
        }

        const primary =
            overrides.find((o) => o.locale === 'pl' && o.schemaMarkup.trim().length > 0) ??
            overrides.find((o) => o.schemaMarkup.trim().length > 0) ??
            overrides.find((o) => o.locale === 'pl') ??
            overrides[0];

        if (primary) {
            config.jsonLd = primary.schemaMarkup;
            config.hreflangOverrides = primary.hreflangOverrides;
        }

        config.updatedAt = latestUpdatedAt;
        return config;
    } catch (e) {
        log.error('Failed to load cennik SEO config from page_seo_overrides', { error: e });
        return createEmptyPriceListSeoConfig();
    }
}

/**
 * Persist the `/cennik` SEO configuration as per-locale rows in
 * `page_seo_overrides`. Cache invalidation for the `cennik` page key is
 * handled automatically by `savePageSeoOverride`.
 *
 * Per-locale fields map to `title_tag`, `meta_description`, `focus_keywords`.
 * Page-global fields (`jsonLd`, `hreflangOverrides`) are written identically
 * to every locale row so any row can serve as the canonical source on read.
 */
export async function savePriceListSeoConfig(
    config: PriceListSeoConfig,
    updatedBy: number | null = null
): Promise<PriceListSeoConfig> {
    await Promise.all(
        PRICE_LIST_SEO_LOCALES.map((locale) => {
            const localeData = config.perLocale[locale] ?? {
                title: '',
                description: '',
                keywords: '',
            };
            return savePageSeoOverride(
                CENNIK_KEY,
                locale as PageSeoLocale,
                {
                    pageKey: CENNIK_KEY,
                    locale: locale as PageSeoLocale,
                    titleTag: localeData.title,
                    metaDescription: localeData.description,
                    focusKeywords: localeData.keywords,
                    schemaMarkup: config.jsonLd,
                    hreflangOverrides: config.hreflangOverrides,
                },
                updatedBy
            );
        })
    );
    return loadPriceListSeoConfig();
}
