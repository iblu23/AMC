import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildLocalizedAbsoluteUrl, buildSitemapHreflangXml } from '@/lib/localePublicPaths';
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
        const { rows: procedures } = await query<ProcedureRow>(
            `SELECT slug, updated_at, seo_score, category
             FROM procedures
             WHERE is_active = 1
             ORDER BY order_index ASC, name ASC`
        );

        await query<LocationRow>(
            `SELECT slug, is_primary
             FROM locations
             WHERE is_active = 1 AND is_primary = 1
             ORDER BY order_index ASC, name ASC
             LIMIT 50`
        );

        const { rows: contentLocations } = await query<ContentLocationRow>(
            `SELECT p.slug as procedure_slug, l.slug as location_slug, cl.updated_at
             FROM content_locations cl
             JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
             JOIN locations l ON l.id = cl.location_id
             WHERE p.is_active = 1 AND l.is_active = 1
             ORDER BY cl.updated_at DESC`
        );

        const today = new Date().toISOString().split('T')[0];

        const procedureEntries = procedures.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
            const internalPath = `/procedures/${row.slug}`;
            const loc = buildLocalizedAbsoluteUrl(internalPath, 'pl');
            const hreflang = buildSitemapHreflangXml(internalPath);
            return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
${hreflang}
  </url>`;
        });

        const locationProcedureEntries = contentLocations.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const internalPath = `/procedures/${row.procedure_slug}/${row.location_slug}`;
            const loc = buildLocalizedAbsoluteUrl(internalPath, 'pl');
            const hreflang = buildSitemapHreflangXml(internalPath);
            return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
${hreflang}
  </url>`;
        });

        const indexInternal = '/procedures';
        const indexLoc = buildLocalizedAbsoluteUrl(indexInternal, 'pl');
        const indexHreflang = buildSitemapHreflangXml(indexInternal);

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${indexLoc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
${indexHreflang}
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
