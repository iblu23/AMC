import { NextResponse } from 'next/server';
import { buildProceduresSitemapXml } from '../sitemap-shared';
import { loadCustomSitemapXml } from '@/lib/globalSeoConfig.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMPTY_XML =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"></urlset>';

export async function GET() {
    try {
        const custom = await loadCustomSitemapXml('procedures-sitemap');
        const xml = custom?.xml ?? (await buildProceduresSitemapXml());
        return new NextResponse(xml, {
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            },
        });
    } catch {
        return new NextResponse(EMPTY_XML, {
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'Cache-Control': 'no-store',
            },
        });
    }
}
