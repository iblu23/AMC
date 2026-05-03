import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildLocalizedAbsoluteUrl, buildSitemapHreflangXml } from '@/lib/localePublicPaths';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PatientContentRow {
    slug: string;
    updated_at: string;
    summary: string | null;
    content: string | null;
}

const MIN_PATIENT_WORDS = 80;

function countWords(raw: string | null | undefined): number {
    const s = String(raw || '').trim();
    return s ? s.split(/\s+/).filter(Boolean).length : 0;
}

async function GETHandler() {
    try {
        const { rows } = await query<PatientContentRow>(
            `SELECT slug, updated_at, summary, content
             FROM patient_content
             WHERE is_published = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY order_index ASC, updated_at DESC`
        );

        const eligible = rows.filter(
            (row) => countWords(row.summary) + countWords(row.content) >= MIN_PATIENT_WORDS
        );

        const patientEntries = eligible.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const slug = String(row.slug).trim();
            const internalPath = `/patients/${slug}`;
            const loc = buildLocalizedAbsoluteUrl(internalPath, 'pl');
            const hreflang = buildSitemapHreflangXml(internalPath);
            return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
${hreflang}
  </url>`;
        });

        const indexInternal = '/patients';
        const indexLoc = buildLocalizedAbsoluteUrl(indexInternal, 'pl');
        const indexHreflang = buildSitemapHreflangXml(indexInternal);
        const today =
            process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${indexLoc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
${indexHreflang}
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
        const empty =
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';
        return new NextResponse(empty, {
            headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/patients' });
