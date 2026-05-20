import { NextResponse } from 'next/server';
import { buildLocaleSitemapXml } from '../sitemap-shared';
import { log } from '@/lib/logger';
import { resolveSitemapBody, SITEMAP_XML_HEADERS } from '@/lib/sitemapServe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>';

export async function GET() {
    try {
        const { xml, rejectedCustomOverride } = await resolveSitemapBody('pl', () =>
            buildLocaleSitemapXml('pl')
        );
        if (rejectedCustomOverride) {
            log.warn('Rejected invalid pl sitemap custom override; serving generated XML', {
                route: '/sitemap-pl.xml',
            });
        }
        return new NextResponse(xml, {
            headers: {
                ...SITEMAP_XML_HEADERS,
                'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            },
        });
    } catch (error) {
        log.error('sitemap-pl generation failed', { route: '/sitemap-pl.xml', error });
        return new NextResponse(EMPTY_XML, {
            headers: { ...SITEMAP_XML_HEADERS, 'Cache-Control': 'no-store' },
        });
    }
}
