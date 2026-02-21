/** NEXT.JS PREP: [Status: REPLACE]
 * Replace entirely with generateMetadata() in each page.tsx.
 * react-helmet-async is not needed in Next.js — metadata API is built-in.
 * 
 * BLOCKERS:
 * - react-helmet-async <Helmet> → export async function generateMetadata()
 * - useTranslation() → getTranslations() from next-intl/server
 * - import.meta.env.VITE_SITE_URL → process.env.NEXT_PUBLIC_SITE_URL
 * - hreflang tags → metadata.alternates.languages in generateMetadata
 * - Structured data → JSON-LD in layout.tsx or page.tsx
 * 
 * SEE: next-skeletons/src/app/[locale]/page.tsx for generateMetadata example.
 * SEE: amc-next/src/lib/seo.ts for buildPageMetadata() helper (already built).
 */
/**
 * SEO Component — Art Medical Center AMC
 *
 * Enterprise-grade, YMYL-compliant `<head>` injection component using
 * react-helmet-async. Handles titles, meta descriptions, canonical URLs,
 * Open Graph, Twitter Cards, hreflang, robots, and structured data.
 */

import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import {
    SEO_CONFIG,
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
    DEFAULT_LANGUAGE,
    buildCanonicalUrl,
    buildImageUrl,
} from '@/lib/seoConfig';
import type { JsonLd } from '@/lib/medicalSchema';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface SEOProps {
    /** Page title (appended with site name) */
    title: string;
    /** Meta description (150–160 chars recommended) */
    description: string;
    /** Override canonical URL path (default: current window.location) */
    canonical?: string;
    /** OG/Twitter image path or URL */
    image?: string;
    /** Alt text for the OG image */
    imageAlt?: string;
    /** Page type for OG */
    type?: 'website' | 'article';
    /** Set to true to add noindex, nofollow */
    noIndex?: boolean;
    /** Medical/SEO keywords */
    keywords?: string[];
    /** JSON-LD structured data objects to inject */
    structuredData?: JsonLd[];
    /** Article metadata (for blog/news pages) */
    article?: {
        publishedTime: string;
        modifiedTime?: string;
        author: string;
        section?: string;
    };
    /** Custom alternate language URLs (overrides auto-generation) */
    alternateLanguages?: { lang: string; url: string }[];
    /** Medical content metadata */
    medical?: {
        reviewedBy?: string;
        lastReviewed?: string;
        contentType?: string;
    };
}

// ─── Component ──────────────────────────────────────────────────────────────────

export const SEO = ({
    title,
    description,
    canonical,
    image,
    imageAlt,
    type = 'website',
    noIndex = false,
    keywords = [],
    structuredData = [],
    article,
    alternateLanguages,
    medical,
}: SEOProps) => {
    const { i18n } = useTranslation();
    const currentLang = i18n.language || DEFAULT_LANGUAGE;
    const localeInfo = LOCALE_MAP[currentLang] || LOCALE_MAP[DEFAULT_LANGUAGE];

    // Build full title with brand suffix
    const fullTitle = title ? `${title} | ${SEO_CONFIG.siteName}` : SEO_CONFIG.defaultTitle;

    // Resolve canonical URL
    const canonicalUrl = canonical
        ? buildCanonicalUrl(canonical)
        : typeof window !== 'undefined'
          ? `${SEO_CONFIG.siteUrl}${window.location.pathname}`
          : SEO_CONFIG.siteUrl;

    // Resolve image URL
    const imageUrl = image ? buildImageUrl(image) : SEO_CONFIG.defaultImage;

    // Enforce description length warning in dev
    if (
        import.meta.env.DEV &&
        description &&
        (description.length < 100 || description.length > 165)
    ) {
        console.warn(
            `[SEO] Description length (${description.length}) outside recommended 100–165 chars for: "${title}"`
        );
    }

    // Use meta description or default
    const metaDescription = description || SEO_CONFIG.defaultDescription;

    // Build robots directive
    const robotsContent = noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    // Build hreflang links
    const hreflangLinks =
        alternateLanguages ||
        SUPPORTED_LANGUAGES.map((lang) => {
            const langPath = lang === DEFAULT_LANGUAGE ? '' : `/${lang}`;
            const pagePath = typeof window !== 'undefined' ? window.location.pathname : '/';
            return {
                lang: LOCALE_MAP[lang].hreflang,
                url: `${SEO_CONFIG.siteUrl}${langPath}${pagePath === '/' ? '' : pagePath}`,
            };
        });

    return (
        <Helmet>
            {/* ── Primary Meta Tags ── */}
            <title>{fullTitle}</title>
            <meta name="description" content={metaDescription} />
            <meta name="robots" content={robotsContent} />
            <link rel="canonical" href={canonicalUrl} />

            {/* Keywords (still used by some search engines) */}
            {keywords.length > 0 && <meta name="keywords" content={keywords.join(', ')} />}

            {/* ── Medical YMYL Signals ── */}
            {medical?.reviewedBy && <meta name="medical-reviewer" content={medical.reviewedBy} />}
            {medical?.lastReviewed && <meta name="last-reviewed" content={medical.lastReviewed} />}
            {medical?.contentType && <meta name="content-type" content={medical.contentType} />}

            {/* ── Open Graph ── */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={canonicalUrl} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={metaDescription} />
            <meta property="og:image" content={imageUrl} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            {imageAlt && <meta property="og:image:alt" content={imageAlt} />}
            <meta property="og:site_name" content={SEO_CONFIG.siteName} />
            <meta property="og:locale" content={localeInfo.locale} />
            {SEO_CONFIG.localeAlternates
                .filter((loc) => loc !== localeInfo.locale)
                .map((loc) => (
                    <meta key={loc} property="og:locale:alternate" content={loc} />
                ))}

            {/* ── Article-specific OG (blog/news) ── */}
            {article && (
                <>
                    <meta property="article:published_time" content={article.publishedTime} />
                    {article.modifiedTime && (
                        <meta property="article:modified_time" content={article.modifiedTime} />
                    )}
                    <meta property="article:author" content={article.author} />
                    {article.section && (
                        <meta property="article:section" content={article.section} />
                    )}
                </>
            )}

            {/* ── Twitter Card ── */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={canonicalUrl} />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={metaDescription} />
            <meta name="twitter:image" content={imageUrl} />
            {imageAlt && <meta name="twitter:image:alt" content={imageAlt} />}

            {/* ── hreflang (international SEO) ── */}
            {hreflangLinks.map(({ lang, url }) => (
                <link key={lang} rel="alternate" hrefLang={lang} href={url} />
            ))}
            <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />

            {/* ── Geo Meta (Local SEO) ── */}
            <meta name="geo.region" content="PL-32" />
            <meta name="geo.placename" content="Szczecin" />
            <meta
                name="geo.position"
                content={`${SEO_CONFIG.clinic.geo.latitude};${SEO_CONFIG.clinic.geo.longitude}`}
            />
            <meta
                name="ICBM"
                content={`${SEO_CONFIG.clinic.geo.latitude}, ${SEO_CONFIG.clinic.geo.longitude}`}
            />

            {/* ── JSON-LD Structured Data ── */}
            {structuredData.map((data, index) => (
                <script key={`ld-${index}`} type="application/ld+json">
                    {JSON.stringify(data)}
                </script>
            ))}
        </Helmet>
    );
};

export default SEO;
