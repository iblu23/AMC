import { NextRequest } from 'next/server';

import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { loadSitemapConfig } from '@/lib/globalSeoConfig.server';
import { pingBingIndexNow } from '@/lib/sitemapPing';
import { extractLocsFromXml } from '@/lib/sitemapExclude';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import {
    buildLocaleSitemapXml,
    buildNewsSitemapXml,
    buildImageSitemapXml,
    buildVideoSitemapXml,
} from '@/app/sitemap-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/sitemap/ping';

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const config = await loadSitemapConfig();

    if (!config.bingIndexNowEnabled) {
        return error('IndexNow is not enabled in sitemap configuration', 400);
    }

    if (!config.bingIndexNowApiKey) {
        return error('IndexNow API key is not configured', 400);
    }

    try {
        const xmls = await Promise.all([
            buildLocaleSitemapXml('pl'),
            buildLocaleSitemapXml('en'),
            buildLocaleSitemapXml('de'),
            buildNewsSitemapXml(),
            buildImageSitemapXml(),
            buildVideoSitemapXml(),
        ]);

        const allUrls = new Set<string>();
        for (const xml of xmls) {
            for (const loc of extractLocsFromXml(xml)) {
                allUrls.add(loc);
            }
        }

        const siteUrl = getSiteUrlForLocale('pl');
        const host = new URL(siteUrl).host;
        const result = await pingBingIndexNow([...allUrls], config.bingIndexNowApiKey, host);

        log.info('IndexNow ping triggered by admin', {
            route: ROUTE,
            adminId: auth.user.id,
            urlCount: result.urlCount,
            success: result.success,
        });

        return success(result);
    } catch (e) {
        log.error('IndexNow ping failed', { route: ROUTE, error: e });
        return error('IndexNow ping failed', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
