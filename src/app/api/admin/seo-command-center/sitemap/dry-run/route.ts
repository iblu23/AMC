import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { loadSitemapConfig } from '@/lib/globalSeoConfig.server';
import { filterExcludedUrls, extractLocsFromXml } from '@/lib/sitemapExclude';
import {
    buildLocaleSitemapXml,
    buildNewsSitemapXml,
    buildImageSitemapXml,
    buildVideoSitemapXml,
} from '@/app/sitemap-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/sitemap/dry-run';

const LOCALE_SEGMENTS = new Set(['pl', 'en', 'de']);
const SUPPORTED_SEGMENTS = new Set([
    'pl', 'en', 'de',
    'news-sitemap', 'image-sitemap', 'video-sitemap',
]);

async function generateXmlForSegment(segment: string): Promise<string> {
    if (LOCALE_SEGMENTS.has(segment)) {
        return buildLocaleSitemapXml(segment as 'pl' | 'en' | 'de');
    }
    if (segment === 'news-sitemap') return buildNewsSitemapXml();
    if (segment === 'image-sitemap') return buildImageSitemapXml();
    if (segment === 'video-sitemap') return buildVideoSitemapXml();
    throw new Error(`Unsupported segment: ${segment}`);
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const segment = request.nextUrl.searchParams.get('segment') ?? 'pl';
    if (!SUPPORTED_SEGMENTS.has(segment)) {
        return error(
            `Unknown segment "${segment}". Allowed: ${[...SUPPORTED_SEGMENTS].join(', ')}`,
            400
        );
    }

    const patternsParam = request.nextUrl.searchParams.get('patterns');

    try {
        const config = await loadSitemapConfig();
        const patterns = patternsParam
            ? patternsParam.split('\n').map((p) => p.trim()).filter(Boolean)
            : config.excludePatterns;

        const xml = await generateXmlForSegment(segment);
        const allUrls = extractLocsFromXml(xml);
        const { included, excluded } = filterExcludedUrls(allUrls, patterns);

        return success({
            segment,
            total: allUrls.length,
            remaining: included.length,
            excludedCount: excluded.length,
            excludedUrls: excluded.slice(0, 200),
            patternsUsed: patterns,
        });
    } catch (e) {
        log.error('Dry-run failed', { route: ROUTE, segment, error: e });
        return error('Dry-run failed', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
