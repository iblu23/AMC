import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildCanonicalUrl } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface StaffRow {
    slug: string | null;
    updated_at: string;
    seo_score: number | null;
}

async function GETHandler() {
    try {
        const { rows } = await query<StaffRow>(
            `SELECT slug, updated_at, seo_score
             FROM staff
             WHERE is_active = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY order_index ASC, name ASC`
        );

        const staffEntries = rows.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const slug = String(row.slug);
            const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
            return `  <url>
            <loc>${buildCanonicalUrl(`/zespol/${slug}`, 'pl')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
            <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl(`/zespol/${slug}`, 'pl')}" />
            <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl(`/en/zespol/${slug}`, 'en')}" />
            <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl(`/de/zespol/${slug}`, 'de')}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
        <loc>${buildCanonicalUrl('/zespol', 'pl')}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
        <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl('/zespol', 'pl')}" />
        <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl('/en/zespol', 'en')}" />
        <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl('/de/zespol', 'de')}" />
  </url>
${staffEntries.join('\n')}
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

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/staff' });
