import { NextResponse } from 'next/server';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { getVirtualLocalSeoShardInfo } from '@/server/services/localSeoVirtualCatalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function xmlEscape(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;');
}

export async function GET() {
    const info = await getVirtualLocalSeoShardInfo();
    const siteUrl = getSiteUrlForLocale('pl');
    const lastmod = new Date().toISOString();
    const entries = Array.from({ length: info.shardCount }, (_, index) => {
        const shard = index + 1;
        return `  <sitemap>\n    <loc>${xmlEscape(`${siteUrl}/local-seo-sitemap/${shard}.xml`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>`;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</sitemapindex>`;

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
