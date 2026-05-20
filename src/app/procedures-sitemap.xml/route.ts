import { NextResponse } from 'next/server';
import { buildProceduresSitemapXml } from '../sitemap-shared';
import { log } from '@/lib/logger';
import { resolveSitemapBody, SITEMAP_XML_HEADERS } from '@/lib/sitemapServe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';

export async function GET() {
    try {
        const { xml, source, rejectedCustomOverride } = await resolveSitemapBody(
            'procedures-sitemap',
            buildProceduresSitemapXml
        );

        if (rejectedCustomOverride) {
            log.warn('Rejected invalid procedures-sitemap custom override; serving generated XML', {
                route: '/procedures-sitemap.xml',
            });
        }

        return new NextResponse(xml, {
            headers: {
                ...SITEMAP_XML_HEADERS,
                'Cache-Control': 'public, max-age=3600, s-maxage=3600',
                'X-Sitemap-Source': source,
            },
        });
    } catch (error) {
        log.error('procedures-sitemap generation failed', { route: '/procedures-sitemap.xml', error });
        return new NextResponse(EMPTY_XML, {
            headers: {
                ...SITEMAP_XML_HEADERS,
                'Cache-Control': 'no-store',
            },
        });
    }
}
