import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { buildLocalizedAbsoluteUrl, buildSitemapHreflangXml } from '@/lib/localePublicPaths';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface StaffRow {
    slug: string | null;
    updated_at: string;
    seo_score: number | null;
    bio: string | null;
    canonical_url: string | null;
}

const MIN_STAFF_WORDS = 35;

function countWords(raw: string | null | undefined): number {
    const s = String(raw || '').trim();
    return s ? s.split(/\s+/).filter(Boolean).length : 0;
}

function isCanonicalMatch(canonicalUrl: string | null | undefined, slug: string): boolean {
    if (!canonicalUrl || canonicalUrl.trim() === '') return true;
    const stripped = canonicalUrl.trim().replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '');
    return stripped === '' || stripped === `/team/${slug}` || stripped === `/zespol/${slug}`;
}

async function GETHandler() {
    try {
        const { rows } = await query<StaffRow>(
            `SELECT slug, updated_at, seo_score, bio, canonical_url
             FROM staff
             WHERE is_active = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY order_index ASC, name ASC`
        );

        const eligible = rows.filter(
            (row) =>
                isCanonicalMatch(row.canonical_url, String(row.slug)) &&
                countWords(row.bio) >= MIN_STAFF_WORDS
        );

        const staffEntries = eligible.map((row) => {
            const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
            const slug = String(row.slug);
            const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
            const internalPath = `/team/${slug}`;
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

        const indexInternal = '/team';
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
    <priority>0.95</priority>
${indexHreflang}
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
        const empty =
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';
        return new NextResponse(empty, {
            headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/staff' });
