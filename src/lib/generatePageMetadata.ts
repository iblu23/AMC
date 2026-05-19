import type { Metadata } from 'next';
import {
    SEO_CONFIG,
    LOCALE_MAP,
    DEFAULT_LANGUAGE,
    buildCanonicalUrl,
    buildImageUrl,
} from './seoConfig';
import {
    buildHreflangLanguageUrls,
    normalizeInternalCanonicalPath,
    toLocalePrefixedPath,
} from './localePublicPaths';

export interface PageMetadataOptions {
    title: string;
    description: string;
    canonical?: string;
    keywords?: string[];
    image?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
    type?: 'website' | 'article';
    noIndex?: boolean;
    locale?: string;
    ogType?: 'procedure' | 'news' | 'page';
    medical?: {
        reviewedBy?: string;
        lastReviewed?: string;
        contentType?: string;
    };
}

const SITE_URL =
    (typeof process !== 'undefined' &&
        (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL)) ||
    'https://artmedicalcenter.com';

function buildDynamicOgUrl({
    title,
    description,
    locale,
    ogType,
}: {
    title: string;
    description?: string;
    locale: string;
    ogType: 'procedure' | 'news' | 'page';
}): string {
    const base = SITE_URL.replace(/\/$/, '');
    const params = new URLSearchParams({
        type: ogType,
        locale,
        title: title.slice(0, 80),
        ...(description ? { subtitle: description.slice(0, 140) } : {}),
    });
    return `${base}/api/og?${params.toString()}`;
}

/**
 * Builds a Next.js Metadata object for a marketing page.
 * Replaces the client-side <SEO> / react-helmet-async pattern.
 * Use this in generateMetadata() exports from Server Component pages.
 */
export function generatePageMetadata({
    title,
    description,
    canonical,
    keywords = [],
    image,
    imageAlt,
    imageWidth = 1200,
    imageHeight = 630,
    type = 'website',
    noIndex = false,
    locale = DEFAULT_LANGUAGE,
    ogType,
    medical,
}: PageMetadataOptions): Metadata {
    const fullTitle = `${title} | ${SEO_CONFIG.siteName}`;
    const normalizedPath = normalizeInternalCanonicalPath(canonical);
    const canonicalUrl = buildCanonicalUrl(toLocalePrefixedPath(normalizedPath, locale), locale);
    const resolvedOgType: 'procedure' | 'news' | 'page' = ogType ?? (medical?.contentType === 'MedicalProcedure' ? 'procedure' : medical?.contentType === 'MedicalArticle' ? 'news' : 'page');
    const imageUrl = image
        ? buildImageUrl(image)
        : buildDynamicOgUrl({ title, description, locale, ogType: resolvedOgType });
    const localeInfo = LOCALE_MAP[locale] ?? LOCALE_MAP[DEFAULT_LANGUAGE];

    const { hreflang, xDefault } = buildHreflangLanguageUrls(normalizedPath);

    return {
        title: fullTitle,
        description,
        ...(keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
        robots: noIndex
            ? { index: false, follow: false }
            : {
                  index: true,
                  follow: true,
                  googleBot: {
                      index: true,
                      follow: true,
                      'max-image-preview': 'large',
                      'max-snippet': -1,
                      'max-video-preview': -1,
                  },
              },
        alternates: {
            canonical: canonicalUrl,
            languages: {
                ...hreflang,
                'x-default': xDefault,
            },
        },
        openGraph: {
            type,
            url: canonicalUrl,
            title: fullTitle,
            description,
            images: [
                {
                    url: imageUrl,
                    ...(imageWidth != null ? { width: imageWidth } : {}),
                    ...(imageHeight != null ? { height: imageHeight } : {}),
                    alt: imageAlt ?? title,
                },
            ],
            siteName: SEO_CONFIG.siteName,
            locale: localeInfo.locale,
        },
        twitter: {
            card: 'summary_large_image',
            title: fullTitle,
            description,
            images: [imageUrl],
        },
        other: {
            ...(medical?.reviewedBy ? { 'medical-reviewer': medical.reviewedBy } : {}),
            ...(medical?.lastReviewed ? { 'last-reviewed': medical.lastReviewed } : {}),
            ...(medical?.contentType ? { 'content-type': medical.contentType } : {}),
            'geo.region': 'PL-32',
            'geo.placename': 'Szczecin',
            'geo.position': `${SEO_CONFIG.clinic.geo.latitude};${SEO_CONFIG.clinic.geo.longitude}`,
            ICBM: `${SEO_CONFIG.clinic.geo.latitude}, ${SEO_CONFIG.clinic.geo.longitude}`,
        },
    };
}
