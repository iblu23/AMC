import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter-vision.vercel.app';

interface PatientContentRow {
    slug: string;
    updated_at: string;
}

export async function GET() {
    try {
        const { rows } = await query<PatientContentRow>(
            `SELECT slug, updated_at
             FROM patient_content
             WHERE is_published = 1
             ORDER BY order_index ASC, updated_at DESC`
        );

        const patientEntries = rows.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const slug = String(row.slug).trim();
            return `  <url>
    <loc>${SITE_URL}/dla-pacjentow/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/dla-pacjentow/${slug}" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/dla-pacjentow/${slug}" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/dla-pacjentow/${slug}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE_URL}/dla-pacjentow</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
    <xhtml:link rel="alternate" hreflang="pl" href="${SITE_URL}/dla-pacjentow" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/dla-pacjentow" />
    <xhtml:link rel="alternate" hreflang="de" href="${SITE_URL}/de/dla-pacjentow" />
  </url>
${patientEntries.join('\n')}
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
