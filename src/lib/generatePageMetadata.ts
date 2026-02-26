import type { Metadata } from 'next';
import {
    SEO_CONFIG,
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
    DEFAULT_LANGUAGE,
    buildCanonicalUrl,
    buildImageUrl,
} from './seoConfig';

export interface PageMetadataOptions {
    title: string;
    description: string;
    canonical?: string;
    keywords?: string[];
    image?: string;
    imageAlt?: string;
    type?: 'website' | 'article';
    noIndex?: boolean;
    locale?: string;
    medical?: {
        reviewedBy?: string;
        lastReviewed?: string;
        contentType?: string;
    };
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
    type = 'website',
    noIndex = false,
    locale = DEFAULT_LANGUAGE,
    medical,
}: PageMetadataOptions): Metadata {
    const fullTitle = `${title} | ${SEO_CONFIG.siteName}`;
    const canonicalUrl = canonical ? buildCanonicalUrl(canonical) : SEO_CONFIG.siteUrl;
    const imageUrl = image ? buildImageUrl(image) : SEO_CONFIG.defaultImage;
    const localeInfo = LOCALE_MAP[locale] ?? LOCALE_MAP[DEFAULT_LANGUAGE];

    const hreflangAlternates = Object.fromEntries(
        SUPPORTED_LANGUAGES.map((lang) => {
            const langPrefix = lang === DEFAULT_LANGUAGE ? '' : `/${lang}`;
            const pagePath = canonical ?? '/';
            const url = `${SEO_CONFIG.siteUrl}${langPrefix}${pagePath === '/' ? '' : pagePath}`;
            return [LOCALE_MAP[lang].hreflang, url];
        })
    );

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
            languages: hreflangAlternates,
        },
        openGraph: {
            type,
            url: canonicalUrl,
            title: fullTitle,
            description,
            images: [
                {
                    url: imageUrl,
                    width: 1200,
                    height: 630,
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
