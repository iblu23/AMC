import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildCanonicalUrl } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface NewsRow {
    slug: string;
    updated_at: string;
    published_at: string | null;
}

async function GETHandler() {
    try {
        const { rows } = await query<NewsRow>(
            `SELECT slug, updated_at, published_at
             FROM news
             WHERE is_published = 1
             ORDER BY published_at DESC NULLS LAST, updated_at DESC`
        );

        const newsEntries = rows.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const slug = String(row.slug).trim();
            return `  <url>
            <loc>${buildCanonicalUrl(`/aktualnosci/${slug}`, 'pl')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.75</priority>
            <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl(`/aktualnosci/${slug}`, 'pl')}" />
            <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl(`/en/aktualnosci/${slug}`, 'en')}" />
            <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl(`/de/aktualnosci/${slug}`, 'de')}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
        <loc>${buildCanonicalUrl('/aktualnosci', 'pl')}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
        <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl('/aktualnosci', 'pl')}" />
        <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl('/en/aktualnosci', 'en')}" />
        <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl('/de/aktualnosci', 'de')}" />
  </url>
${newsEntries.join('\n')}
</urlset>`;

        return new NextResponse(xml, {
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            },
        });
    } catch {
        return NextResponse.json({ error: 'Failed to generate sitemap' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/news' });
