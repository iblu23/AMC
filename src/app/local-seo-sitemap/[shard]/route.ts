import { NextRequest, NextResponse } from 'next/server';
import {
    LOCAL_SEO_SITEMAP_SHARD_SIZE,
    getVirtualLocalSeoShardInfo,
    listVirtualLocalSeoSitemapItems,
} from '@/server/services/localSeoVirtualCatalog';
import { buildLocalizedAbsoluteUrl, buildSitemapHreflangXml } from '@/lib/localePublicPaths';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';

function xmlEscape(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;');
}

function parseShard(value: string): number | null {
    const normalized = value.replace(/\.xml$/i, '');
    const parsed = Number(normalized);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ shard: string }> }
) {
    const { shard: rawShard } = await params;
    const shard = parseShard(rawShard);

    if (!shard) {
        return new NextResponse(EMPTY_XML, {
            status: 404,
            headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }

    const info = await getVirtualLocalSeoShardInfo();
    if (info.shardCount > 0 && shard > info.shardCount) {
        return new NextResponse(EMPTY_XML, {
            status: 404,
            headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }

    const items = await listVirtualLocalSeoSitemapItems(shard);
    const urls = items.slice(0, LOCAL_SEO_SITEMAP_SHARD_SIZE).map((item) => {
        const internalPath = `/zabiegi/${item.procedure_slug}/${item.location_slug}`;
        const loc = buildLocalizedAbsoluteUrl(internalPath, 'pl');
        const hreflang = buildSitemapHreflangXml(internalPath);
        const lastmod = new Date(item.updated_at).toISOString().split('T')[0];
        return `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.55</priority>\n${hreflang}\n  </url>`;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
