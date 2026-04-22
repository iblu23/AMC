import { NextResponse } from 'next/server';

import { buildImageSitemapXml } from '../sitemap-shared';
import { loadCustomSitemapXml } from '@/lib/globalSeoConfig.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const custom = await loadCustomSitemapXml('image-sitemap');
    const xml = custom?.xml ?? await buildImageSitemapXml();

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
