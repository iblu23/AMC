import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildCanonicalUrl } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ProcedureRow {
    slug: string;
    updated_at: string;
    seo_score: number | null;
    category: string | null;
}

interface LocationRow {
    slug: string;
    is_primary: number;
}

interface ContentLocationRow {
    procedure_slug: string;
    location_slug: string;
    updated_at: string;
}

async function GETHandler() {
    try {
        // Fetch all active procedures
        const { rows: procedures } = await query<ProcedureRow>(
            `SELECT slug, updated_at, seo_score, category
             FROM procedures
             WHERE is_active = 1
             ORDER BY order_index ASC, name ASC`
        );

        // Fetch primary locations for location-based URLs (for future use)
        await query<LocationRow>(
            `SELECT slug, is_primary
             FROM locations
             WHERE is_active = 1 AND is_primary = 1
             ORDER BY order_index ASC, name ASC
             LIMIT 50` // Limit to prevent sitemap bloat
        );

        // Fetch existing content-location mappings
        const { rows: contentLocations } = await query<ContentLocationRow>(
            `SELECT p.slug as procedure_slug, l.slug as location_slug, cl.updated_at
             FROM content_locations cl
             JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
             JOIN locations l ON l.id = cl.location_id
             WHERE p.is_active = 1 AND l.is_active = 1
             ORDER BY cl.updated_at DESC`
        );

        const today = new Date().toISOString().split('T')[0];

        // Generate base procedure entries
        const procedureEntries = procedures.map((row) => {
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

        // Generate location-based procedure entries for content that exists
        const locationProcedureEntries = contentLocations.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            return `  <url>
            <loc>${buildCanonicalUrl(`/zabiegi/${row.procedure_slug}/${row.location_slug}`, 'pl')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
            <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl(`/zabiegi/${row.procedure_slug}/${row.location_slug}`, 'pl')}" />
            <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl(`/en/zabiegi/${row.procedure_slug}/${row.location_slug}`, 'en')}" />
            <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl(`/de/zabiegi/${row.procedure_slug}/${row.location_slug}`, 'de')}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
        <loc>${buildCanonicalUrl('/zabiegi', 'pl')}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
        <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl('/zabiegi', 'pl')}" />
        <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl('/en/zabiegi', 'en')}" />
        <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl('/de/zabiegi', 'de')}" />
  </url>
${procedureEntries.join('\n')}
${locationProcedureEntries.join('\n')}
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

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/procedures' });
