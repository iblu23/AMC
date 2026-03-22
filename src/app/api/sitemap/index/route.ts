import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = getSiteUrlForLocale('pl');

const SITEMAPS = [
    `${SITE_URL}/sitemap.xml`,
    `${SITE_URL}/api/sitemap/procedures`,
    `${SITE_URL}/api/sitemap/staff`,
    `${SITE_URL}/api/sitemap/news`,
    `${SITE_URL}/api/sitemap/patients`,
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
