import type { Metadata } from 'next';
import {
    SEO_CONFIG,
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
    DEFAULT_LANGUAGE,
    X_DEFAULT_SITE_URL,
    buildCanonicalUrl,
    buildImageUrl,
} from './seoConfig';

const LEGACY_SECTION_MAP: Array<[string, string]> = [
    ['/aktualnosci', '/news'],
    ['/zabiegi', '/procedures'],
    ['/dla-pacjentow', '/patients'],
    ['/zespol', '/team'],
];

function normalizeSectionPath(path: string): string {
    let normalized = path.startsWith('/') ? path : `/${path}`;

    const localePrefixMatch = normalized.match(/^\/(pl|en|de)(\/.*|$)/);
    if (localePrefixMatch) {
        normalized = localePrefixMatch[2] || '/';
    }

    if (normalized === '') {
        normalized = '/';
    }

    for (const [legacyPrefix, targetPrefix] of LEGACY_SECTION_MAP) {
        if (normalized === legacyPrefix || normalized.startsWith(`${legacyPrefix}/`)) {
            return `${targetPrefix}${normalized.slice(legacyPrefix.length)}`;
        }
    }

    return normalized;
}

function normalizeCanonicalPath(canonical: string | undefined): string {
    if (!canonical) {
        return '/';
    }

    if (canonical.startsWith('http://') || canonical.startsWith('https://')) {
        try {
            const url = new URL(canonical);
            return normalizeSectionPath(url.pathname);
        } catch {
            return '/';
        }
    }

    return normalizeSectionPath(canonical);
}

function toLocalePath(path: string, locale: string): string {
    if (path === '/') {
        return `/${locale}`;
    }
    return `/${locale}${path}`;
}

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
    imageWidth = 1200,
    imageHeight = 630,
    type = 'website',
    noIndex = false,
    locale = DEFAULT_LANGUAGE,
    medical,
}: PageMetadataOptions): Metadata {
    const fullTitle = `${title} | ${SEO_CONFIG.siteName}`;
    const normalizedPath = normalizeCanonicalPath(canonical);
    const canonicalUrl = buildCanonicalUrl(toLocalePath(normalizedPath, locale), locale);
    const imageUrl = image ? buildImageUrl(image) : SEO_CONFIG.defaultImage;
    const localeInfo = LOCALE_MAP[locale] ?? LOCALE_MAP[DEFAULT_LANGUAGE];

    const hreflangAlternates = Object.fromEntries(
        SUPPORTED_LANGUAGES.map((lang) => {
            const url = buildCanonicalUrl(toLocalePath(normalizedPath, lang), lang);
            return [LOCALE_MAP[lang].hreflang, url];
        })
    );

    const xDefaultUrl = `${X_DEFAULT_SITE_URL}${toLocalePath(normalizedPath, 'en')}`;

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
                ...hreflangAlternates,
                'x-default': xDefaultUrl,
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
