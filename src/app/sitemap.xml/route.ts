import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { loadSitemapConfig } from '@/lib/globalSeoConfig.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const now = new Date().toISOString();
    const plSiteUrl = getSiteUrlForLocale('pl');
    const enSiteUrl = getSiteUrlForLocale('en');
    const deSiteUrl = getSiteUrlForLocale('de');
    const config = await loadSitemapConfig();
    const enabled = new Set(config.enabledSegments);

    const entries: string[] = [];
    const add = (segment: string, loc: string) => {
        if (enabled.has(segment as never)) {
            entries.push(`  <sitemap>\n    <loc>${loc}</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>`);
        }
    };

    add('international', `${plSiteUrl}/sitemap-international.xml`);
    add('en', `${enSiteUrl}/sitemap-en.xml`);
    add('pl', `${plSiteUrl}/sitemap-pl.xml`);
    add('de', `${deSiteUrl}/sitemap-de.xml`);
    add('root', `${plSiteUrl}/api/sitemap/index`);
    add('procedures', `${plSiteUrl}/procedures-sitemap.xml`);
    add('procedures', `${plSiteUrl}/local-seo-sitemap.xml`);
    add('staff', `${plSiteUrl}/staff-sitemap.xml`);
    add('news', `${plSiteUrl}/api/sitemap/news`);
    add('patients', `${plSiteUrl}/api/sitemap/patients`);
    add('image-sitemap', `${plSiteUrl}/image-sitemap.xml`);
    add('news-sitemap', `${plSiteUrl}/news-sitemap.xml`);
    add('video-sitemap', `${plSiteUrl}/video-sitemap.xml`);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</sitemapindex>`;

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
