import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const now = new Date().toISOString();
    const primarySiteUrl = getSiteUrlForLocale('pl');
    const germanSiteUrl = getSiteUrlForLocale('de');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${primarySiteUrl}/sitemap-international.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${primarySiteUrl}/sitemap-en.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${primarySiteUrl}/sitemap-pl.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${germanSiteUrl}/sitemap-de.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
</sitemapindex>`;

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
