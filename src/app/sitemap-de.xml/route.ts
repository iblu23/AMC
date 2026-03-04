import { NextResponse } from 'next/server';
import { buildLocaleSitemapXml } from '../sitemap-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const xml = await buildLocaleSitemapXml('de');

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
