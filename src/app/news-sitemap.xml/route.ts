import { NextResponse } from 'next/server';

import { buildNewsSitemapXml } from '../sitemap-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const xml = await buildNewsSitemapXml();

    return new NextResponse(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=1800, s-maxage=1800',
        },
    });
}
