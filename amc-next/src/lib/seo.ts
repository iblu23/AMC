import type { Metadata } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl';
const SITE_NAME = 'Art Medical Center';

interface PageMetadataOptions {
  locale: string;
  path: string;
  title: string;
  description: string;
  keywords?: string;
  image?: string;
}

export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  keywords,
  image,
}: PageMetadataOptions): Metadata {
  const url = `${SITE_URL}/${locale}${path ? `/${path}` : ''}`;
  const ogImage = image || `${SITE_URL}/images/brand/og-image.jpg`;

  return {
    title,
    description,
    keywords: keywords || undefined,
    alternates: {
      canonical: url,
      languages: {
        pl: `${SITE_URL}/pl${path ? `/${path}` : ''}`,
        en: `${SITE_URL}/en${path ? `/${path}` : ''}`,
        de: `${SITE_URL}/de${path ? `/${path}` : ''}`,
        'x-default': `${SITE_URL}/pl${path ? `/${path}` : ''}`,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: locale === 'pl' ? 'pl_PL' : locale === 'de' ? 'de_DE' : 'en_US',
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}
