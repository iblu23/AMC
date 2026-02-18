import type { Metadata } from 'next';

const LOCALE_OG_MAP: Record<string, string> = {
    pl: 'pl_PL',
    en: 'en_US',
    de: 'de_DE',
};

const BASE_URL = 'https://artmedicalcenter.pl';

interface SeoParams {
    locale: string;
    path: string;
    title: string;
    description: string;
    keywords: string;
    ogImageAlt?: string;
}

export function buildPageMetadata({
    locale,
    path,
    title,
    description,
    keywords,
    ogImageAlt,
}: SeoParams): Metadata {
    const canonical = path ? `/${locale}${path}` : `/${locale}`;
    const locales = ['pl', 'en', 'de'] as const;

    return {
        title,
        description,
        keywords: keywords.split(',').map((k) => k.trim()),
        alternates: {
            canonical,
            languages: {
                ...Object.fromEntries(
                    locales.map((l) => [l, path ? `/${l}${path}` : `/${l}`])
                ),
                'x-default': path ? `/pl${path}` : '/pl',
            },
        },
        openGraph: {
            title,
            description,
            locale: LOCALE_OG_MAP[locale] || 'pl_PL',
            alternateLocale: locales
                .filter((l) => l !== locale)
                .map((l) => LOCALE_OG_MAP[l]),
            url: `${BASE_URL}${canonical}`,
            siteName: 'Art Medical Center',
            images: [
                {
                    url: '/images/brand/og-image.jpg',
                    width: 1200,
                    height: 630,
                    alt: ogImageAlt || title,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
        },
    };
}
