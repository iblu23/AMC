import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildCanonicalUrl } from '@/lib/seoConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PatientContentRow {
    slug: string;
    updated_at: string;
}

async function GETHandler() {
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
            <loc>${buildCanonicalUrl(`/dla-pacjentow/${slug}`, 'pl')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
            <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl(`/dla-pacjentow/${slug}`, 'pl')}" />
            <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl(`/en/dla-pacjentow/${slug}`, 'en')}" />
            <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl(`/de/dla-pacjentow/${slug}`, 'de')}" />
  </url>`;
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
        <loc>${buildCanonicalUrl('/dla-pacjentow', 'pl')}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
        <xhtml:link rel="alternate" hreflang="pl" href="${buildCanonicalUrl('/dla-pacjentow', 'pl')}" />
        <xhtml:link rel="alternate" hreflang="en" href="${buildCanonicalUrl('/en/dla-pacjentow', 'en')}" />
        <xhtml:link rel="alternate" hreflang="de" href="${buildCanonicalUrl('/de/dla-pacjentow', 'de')}" />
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

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/patients' });
