import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter-vision.vercel.app';

interface StaffRow {
    slug: string | null;
    updated_at: string;
    seo_score: number | null;
}

export async function GET() {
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
    <loc>${SITE_URL}/zespol/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/zespol/${slug}" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/zespol/${slug}" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/zespol/${slug}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE_URL}/zespol</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/zespol" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/zespol" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/zespol" />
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
