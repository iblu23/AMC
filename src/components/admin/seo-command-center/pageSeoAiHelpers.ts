/**
 * Shared pure helpers for the **SEO Command Center** AI + meter widgets.
 *
 * Split out so both the full `PageSeoEditor` (Basic On-Page tab) and the
 * compact `PageSeoAiAssistant` widget (Technical / Overview / Sitemap / …)
 * render the exact same breakdown and call the same AI pipeline without
 * duplicating logic.
 *
 * The AI pipeline reuses the existing `POST /api/ai/local-seo-assist`
 * endpoint (`mode: 'generate'`) — the same one that powers the `/cennik`
 * `PriceListSeoConfig` "Generuj z AI" flow. No new route is introduced.
 */
import type { SeoScore, SeoScoreItem } from '@/features/news/types';
import {
    parsePageHreflangOverrides,
    parsePageSchemaMarkup,
    type PageSeoKey,
    type PageSeoLocale,
    type PageSeoOverride,
} from '@/lib/pageSeoOverrides';
import { adminApi, type LocalSeoAiGeneratedFields } from '@/services/adminApi';

export const AI_SUPPORTED_LANGS = ['pl', 'en', 'de'] as const;
export type AiLang = (typeof AI_SUPPORTED_LANGS)[number];

export const SITE_URL =
    (typeof process !== 'undefined' &&
        (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL)) ||
    'https://artmedicalcenter.com';

export function toAiLang(locale: PageSeoLocale): AiLang {
    const normalized = (locale || '').toLowerCase();
    return (AI_SUPPORTED_LANGS as readonly string[]).includes(normalized)
        ? (normalized as AiLang)
        : 'pl';
}

export function computeCanonicalFallback(
    pageKey: PageSeoKey,
    locale: PageSeoLocale
): string {
    const base = SITE_URL.replace(/\/+$/, '');
    const localeSegment = locale ? `/${locale}` : '';
    const pathSegment = pageKey === 'home' ? '' : `/${pageKey}`;
    return `${base}${localeSegment}${pathSegment}`;
}

export function stringifyAiJsonPayload(value: unknown): string {
    if (value == null) return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return '';
        try {
            return JSON.stringify(JSON.parse(trimmed), null, 2);
        } catch {
            return trimmed;
        }
    }
    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return '';
    }
}

/**
 * Adapter: turns the opaque 0–100 score computed by `scorePageSeoOverride`
 * into the structured `SeoScore` shape consumed by the reused
 * `SeoScorePanel` meter (originally built for the news editor).
 *
 * Per-bucket weights are kept identical to `scorePageSeoOverride` so
 * `overall` here matches the canonical score used elsewhere in the
 * Command Center and the DB `page_seo_overrides.seo_score` column.
 */
export function buildPageSeoOverrideBreakdown(override: PageSeoOverride): SeoScore {
    const titleLen = override.titleTag.length;
    const descLen = override.metaDescription.length;

    const titleScore =
        (titleLen > 0 ? 15 : 0) + (titleLen > 0 && titleLen <= 60 ? 10 : 0);
    const descScore =
        (descLen > 0 ? 15 : 0) + (descLen > 0 && descLen <= 160 ? 10 : 0);
    const ogPairScore =
        override.ogTitle.length > 0 && override.ogDescription.length > 0 ? 15 : 0;
    const ogImageScore = override.ogImageUrl.length > 0 ? 10 : 0;
    const canonicalScore = override.canonicalUrl.length > 0 ? 10 : 0;
    const keywordsScore = override.focusKeywords.length > 0 ? 5 : 0;
    const schemaScore = parsePageSchemaMarkup(override.schemaMarkup) !== null ? 10 : 0;

    const status = (score: number, max: number): SeoScoreItem['status'] => {
        if (score >= max) return 'good';
        if (score === 0) return 'error';
        return 'warning';
    };

    const breakdown: SeoScoreItem[] = [
        {
            id: 'title',
            label: 'Title tag',
            score: titleScore,
            maxScore: 25,
            status: status(titleScore, 25),
            suggestion:
                titleLen === 0
                    ? 'Dodaj znacznik title (50–60 znaków), aby uniknąć domyślnego fallback-u strony.'
                    : titleLen > 60
                      ? `Title ma ${titleLen} znaków — skróć do ≤ 60, aby uniknąć obcięcia w SERP.`
                      : 'Długość title mieści się w zalecanym zakresie 1–60 znaków.',
        },
        {
            id: 'description',
            label: 'Meta description',
            score: descScore,
            maxScore: 25,
            status: status(descScore, 25),
            suggestion:
                descLen === 0
                    ? 'Dodaj meta description (120–160 znaków) opisujący wartość strony.'
                    : descLen > 160
                      ? `Meta description ma ${descLen} znaków — skróć do ≤ 160.`
                      : 'Długość meta description mieści się w zalecanym zakresie.',
        },
        {
            id: 'canonical',
            label: 'Canonical URL',
            score: canonicalScore,
            maxScore: 10,
            status: status(canonicalScore, 10),
            suggestion:
                canonicalScore === 0
                    ? 'Ustaw canonical URL — zapobiega problemom z duplikatami treści.'
                    : 'Canonical URL jest ustawiony — dobra robota.',
        },
        {
            id: 'og-pair',
            label: 'Open Graph (title + opis)',
            score: ogPairScore,
            maxScore: 15,
            status: status(ogPairScore, 15),
            suggestion:
                ogPairScore === 0
                    ? 'Uzupełnij OG title i OG description, aby poprawić udostępnienia w social media.'
                    : 'OG title i description są uzupełnione.',
        },
        {
            id: 'og-image',
            label: 'OG image',
            score: ogImageScore,
            maxScore: 10,
            status: status(ogImageScore, 10),
            suggestion:
                ogImageScore === 0
                    ? 'Dodaj URL obrazu OG (1200×630) dla atrakcyjnych podglądów w social media.'
                    : 'Obraz OG jest ustawiony.',
        },
        {
            id: 'keywords',
            label: 'Focus keywords',
            score: keywordsScore,
            maxScore: 5,
            status: status(keywordsScore, 5),
            suggestion:
                keywordsScore === 0
                    ? 'Dodaj 3–5 fraz kluczowych (rozdzielone przecinkami) dla spójności treści.'
                    : 'Słowa kluczowe są ustawione.',
        },
        {
            id: 'schema',
            label: 'Structured data (JSON-LD)',
            score: schemaScore,
            maxScore: 10,
            status: status(schemaScore, 10),
            suggestion:
                schemaScore === 0
                    ? 'Dodaj blok JSON-LD (np. MedicalWebPage / Organization), aby wzbogacić SERP.'
                    : 'JSON-LD jest poprawny.',
        },
    ];

    const overall =
        titleScore +
        descScore +
        ogPairScore +
        ogImageScore +
        canonicalScore +
        keywordsScore +
        schemaScore;

    return {
        overall: Math.max(0, Math.min(100, overall)),
        breakdown,
    };
}

/**
 * Calls `POST /api/ai/local-seo-assist` (mode=generate) and returns a
 * partial `PageSeoOverride` patch that callers can merge over their
 * current draft. Never overwrites non-empty manual JSON (schema /
 * hreflang) — the caller decides via the returned `wouldReplace*` flags.
 */
export async function generatePageSeoWithAi(params: {
    pageKey: PageSeoKey;
    locale: PageSeoLocale;
    current: Pick<
        PageSeoOverride,
        | 'titleTag'
        | 'metaDescription'
        | 'focusKeywords'
        | 'h1Override'
        | 'canonicalUrl'
        | 'noindex'
        | 'schemaMarkup'
        | 'hreflangOverrides'
    >;
}): Promise<{
    patch: Partial<PageSeoOverride>;
    generated: LocalSeoAiGeneratedFields;
}> {
    const { pageKey, locale, current } = params;
    const canonicalFallback = computeCanonicalFallback(pageKey, locale);
    const res = await adminApi.generateLocalSeoWithAi({
        context: {
            entityType: 'patient_content',
            entityName: `Marketing pillar page: ${pageKey}`,
            entitySlug: pageKey,
            locationName: 'Art Medical Center',
            country: 'PL',
        },
        data: {
            titleVariant: current.titleTag || '',
            descriptionVariant: current.metaDescription || '',
            contentVariant: current.focusKeywords || current.h1Override || '',
            canonicalUrl: current.canonicalUrl || canonicalFallback,
            isCanonical: true,
            isPublished: !current.noindex,
            schemaMarkup: parsePageSchemaMarkup(current.schemaMarkup) ?? undefined,
            hreflangOverrides:
                parsePageHreflangOverrides(current.hreflangOverrides) ?? undefined,
        },
        lang: toAiLang(locale),
    });

    const generated = res.data?.generated;
    if (!generated) throw new Error('Empty AI response');

    const patch: Partial<PageSeoOverride> = {
        titleTag: generated.titleVariant?.trim() || current.titleTag,
        metaDescription: generated.descriptionVariant?.trim() || current.metaDescription,
        focusKeywords: generated.contentVariant?.trim() || current.focusKeywords,
        canonicalUrl: current.canonicalUrl || canonicalFallback,
    };

    if (generated.schemaMarkup !== undefined && generated.schemaMarkup !== null) {
        patch.schemaMarkup = current.schemaMarkup.trim()
            ? current.schemaMarkup
            : stringifyAiJsonPayload(generated.schemaMarkup);
    }
    if (
        generated.hreflangOverrides !== undefined &&
        generated.hreflangOverrides !== null
    ) {
        patch.hreflangOverrides = current.hreflangOverrides.trim()
            ? current.hreflangOverrides
            : stringifyAiJsonPayload(generated.hreflangOverrides);
    }

    return { patch, generated };
}
