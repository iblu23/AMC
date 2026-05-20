import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = getSiteUrlForLocale('pl');

const SITEMAPS = [
    `${SITE_URL}/sitemap.xml`,
    `${SITE_URL}/sitemap-international.xml`,
    `${SITE_URL}/sitemap-pl.xml`,
    `${SITE_URL}/sitemap-en.xml`,
    `${SITE_URL}/sitemap-de.xml`,
    `${SITE_URL}/procedures-sitemap.xml`,
    `${SITE_URL}/local-seo-sitemap.xml`,
    `${SITE_URL}/staff-sitemap.xml`,
    `${SITE_URL}/api/sitemap/news`,
    `${SITE_URL}/api/sitemap/patients`,
    `${SITE_URL}/image-sitemap.xml`,
    `${SITE_URL}/news-sitemap.xml`,
    `${SITE_URL}/video-sitemap.xml`,
];

async function GETHandler() {
    const now = new Date().toISOString();

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITEMAPS.map(
    (loc) => `  <sitemap>\n    <loc>${loc}</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>`
).join('\n')}
</sitemapindex>`;

    return new NextResponse(body, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/index' });
