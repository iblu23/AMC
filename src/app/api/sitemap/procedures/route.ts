import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildCanonicalUrl } from '@/lib/seoConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ProcedureRow {
    slug: string;
    updated_at: string;
    seo_score: number | null;
    category: string | null;
}

export async function GET() {
    try {
        const { rows } = await query<ProcedureRow>(
            `SELECT slug, updated_at, seo_score, category
             FROM procedures
             WHERE is_active = 1
             ORDER BY order_index ASC, name ASC`
        );

        const procedureEntries = rows.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
            return `  <url>
            <loc>${buildCanonicalUrl(`/zabiegi/${row.slug}`, 'pl')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
            <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl(`/zabiegi/${row.slug}`, 'pl')}" />
            <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl(`/en/zabiegi/${row.slug}`, 'en')}" />
            <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl(`/de/zabiegi/${row.slug}`, 'de')}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
        <loc>${buildCanonicalUrl('/zabiegi', 'pl')}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
        <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl('/zabiegi', 'pl')}" />
        <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl('/en/zabiegi', 'en')}" />
        <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl('/de/zabiegi', 'de')}" />
  </url>
${procedureEntries.join('\n')}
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
