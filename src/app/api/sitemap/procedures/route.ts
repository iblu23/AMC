import { NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import {
    buildLocalizedAbsoluteUrl,
    buildSitemapHreflangXml,
    normalizeInternalCanonicalPath,
} from '@/lib/localePublicPaths';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ProcedureRow {
    slug: string;
    updated_at: string;
    seo_score: number | null;
    category: string | null;
    canonical_url: string | null;
    description: string | null;
    detailed_description: string | null;
}

interface ContentLocationRow {
    procedure_slug: string;
    location_slug: string;
    updated_at: string;
    canonical_url: string | null;
    content_source: string | null;
}

const MIN_PROCEDURE_WORDS = 80;
const MIN_LOCATION_WORDS = 80;
const DEFAULT_MAX_LOCATION_URLS_PER_PROCEDURE = 12;

function countWords(raw: string | null | undefined): number {
    const normalized = String(raw || '').trim();
    if (!normalized) {
        return 0;
    }
    return normalized.split(/\s+/).filter(Boolean).length;
}

function hasEnoughWords(raw: string | null | undefined, minWords: number): boolean {
    return countWords(raw) >= minWords;
}

function matchesCanonical(canonicalUrl: string | null | undefined, internalPath: string): boolean {
    const normalizedCanonical = normalizeInternalCanonicalPath(canonicalUrl || undefined);
    return normalizedCanonical === '/' || normalizedCanonical === internalPath;
}

function resolveMaxLocationUrlsPerProcedure(): number {
    const raw = Number(process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE || '');
    if (!Number.isFinite(raw) || raw < 1) {
        return DEFAULT_MAX_LOCATION_URLS_PER_PROCEDURE;
    }
    return Math.floor(raw);
}

async function GETHandler() {
    try {
        const { rows: procedures } = await query<ProcedureRow>(
            `SELECT slug, updated_at, seo_score, category, canonical_url, description, detailed_description
             FROM procedures
             WHERE is_active = 1
               AND COALESCE(is_archived, 0) = 0
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY order_index ASC, name ASC`
        );

        const { rows: contentLocations } = await query<ContentLocationRow>(
            `SELECT p.slug as procedure_slug,
                    l.slug as location_slug,
                    cl.updated_at,
                    cl.canonical_url,
                    TRIM(CONCAT_WS(' ', cl.description_variant, cl.content_variant, cl.ai_generated_content)) AS content_source
             FROM content_locations cl
             JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
             JOIN locations l ON l.id = cl.location_id
             WHERE p.is_active = 1
               AND COALESCE(p.is_archived, 0) = 0
               AND l.is_active = 1
               AND COALESCE(cl.is_deleted, 0) = 0
               AND COALESCE(cl.is_published, 1) = 1
               AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
               AND (cl.is_canonical = 1 OR cl.canonical_url IS NULL OR TRIM(cl.canonical_url) = '')
             ORDER BY cl.updated_at DESC`
        );

        const today =
            process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];
        const maxLocationUrlsPerProcedure = resolveMaxLocationUrlsPerProcedure();

        const indexWorthyProcedures = procedures.filter((row) => {
            const internalPath = `/procedures/${row.slug}`;
            const textSource = `${row.description || ''} ${row.detailed_description || ''}`.trim();
            return (
                matchesCanonical(row.canonical_url, internalPath) &&
                hasEnoughWords(textSource, MIN_PROCEDURE_WORDS)
            );
        });

        const procedureEntries = indexWorthyProcedures.map((row) => {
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

        const indexedLocationEntries: ContentLocationRow[] = [];
        const perProcedureCount = new Map<string, number>();
        const seenLocationPaths = new Set<string>();

        for (const row of contentLocations) {
            const internalPath = `/procedures/${row.procedure_slug}/${row.location_slug}`;
            if (!matchesCanonical(row.canonical_url, internalPath)) {
                continue;
            }
            if (!hasEnoughWords(row.content_source, MIN_LOCATION_WORDS)) {
                continue;
            }
            if (seenLocationPaths.has(internalPath)) {
                continue;
            }

            const used = perProcedureCount.get(row.procedure_slug) || 0;
            if (used >= maxLocationUrlsPerProcedure) {
                continue;
            }

            seenLocationPaths.add(internalPath);
            perProcedureCount.set(row.procedure_slug, used + 1);
            indexedLocationEntries.push(row);
        }

        const locationProcedureEntries = indexedLocationEntries.map((row) => {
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
        const empty =
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';
        return new NextResponse(empty, {
            headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sitemap/procedures' });
