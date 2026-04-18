import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const now = new Date().toISOString();
    const plSiteUrl = getSiteUrlForLocale('pl');
    const enSiteUrl = getSiteUrlForLocale('en');
    const deSiteUrl = getSiteUrlForLocale('de');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${plSiteUrl}/sitemap-international.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${enSiteUrl}/sitemap-en.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/sitemap-pl.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${deSiteUrl}/sitemap-de.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/api/sitemap/index</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/api/sitemap/procedures</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/api/sitemap/staff</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/api/sitemap/news</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${plSiteUrl}/api/sitemap/patients</loc>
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
