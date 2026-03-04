import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter-vision.vercel.app';

interface NewsRow {
    slug: string;
    updated_at: string;
    published_at: string | null;
}

export async function GET() {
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
    <loc>${SITE_URL}/aktualnosci/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.75</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/aktualnosci/${slug}" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/aktualnosci/${slug}" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/aktualnosci/${slug}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE_URL}/aktualnosci</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/aktualnosci" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/aktualnosci" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/aktualnosci" />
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
