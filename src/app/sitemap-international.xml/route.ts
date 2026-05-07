import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { getInternationalSitemapEntries } from '@/lib/internationalMarkets';
import { getGeoAuthoritySitemapEntriesFromDb } from '@/lib/geoAuthority';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function urlTag(
    siteUrl: string,
    path: string,
    lastmod: string,
    priority: string,
    changefreq: 'daily' | 'weekly' | 'monthly'
): string {
    return `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

export async function GET() {
    const siteUrl = getSiteUrlForLocale('en');
    const staticLastmod =
        process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];
    const allEntries = [...getInternationalSitemapEntries(), ...(await getGeoAuthoritySitemapEntriesFromDb())];
    const uniqueEntries = allEntries.filter(
        (entry, index) => allEntries.findIndex((current) => current.path === entry.path) === index
    );
    const urls = uniqueEntries.map((entry) =>
        urlTag(siteUrl, entry.path, staticLastmod, entry.priority, entry.changefreq)
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
