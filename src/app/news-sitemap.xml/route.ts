import { NextResponse } from 'next/server';

import { buildNewsSitemapXml } from '../sitemap-shared';
import { log } from '@/lib/logger';
import { resolveSitemapBody, SITEMAP_XML_HEADERS } from '@/lib/sitemapServe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"></urlset>';

export async function GET() {
    try {
        const { xml, rejectedCustomOverride } = await resolveSitemapBody(
            'news-sitemap',
            buildNewsSitemapXml
        );
        if (rejectedCustomOverride) {
            log.warn('Rejected invalid news-sitemap custom override', { route: '/news-sitemap.xml' });
        }
        return new NextResponse(xml, {
            headers: {
                ...SITEMAP_XML_HEADERS,
                'Cache-Control': 'public, max-age=1800, s-maxage=1800',
            },
        });
    } catch (error) {
        log.error('news-sitemap generation failed', { route: '/news-sitemap.xml', error });
        return new NextResponse(EMPTY_XML, {
            headers: { ...SITEMAP_XML_HEADERS, 'Cache-Control': 'no-store' },
        });
    }
}
