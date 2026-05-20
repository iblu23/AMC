import { NextResponse } from 'next/server';

import { buildVideoSitemapXml } from '../sitemap-shared';
import { log } from '@/lib/logger';
import { resolveSitemapBody, SITEMAP_XML_HEADERS } from '@/lib/sitemapServe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"></urlset>';

export async function GET() {
    try {
        const { xml, rejectedCustomOverride } = await resolveSitemapBody(
            'video-sitemap',
            buildVideoSitemapXml
        );
        if (rejectedCustomOverride) {
            log.warn('Rejected invalid video-sitemap custom override', { route: '/video-sitemap.xml' });
        }
        return new NextResponse(xml, {
            headers: {
                ...SITEMAP_XML_HEADERS,
                'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            },
        });
    } catch (error) {
        log.error('video-sitemap generation failed', { route: '/video-sitemap.xml', error });
        return new NextResponse(EMPTY_XML, {
            headers: { ...SITEMAP_XML_HEADERS, 'Cache-Control': 'no-store' },
        });
    }
}
