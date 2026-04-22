import { NextRequest } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { normalizeRobotsTxtConfig, renderRobotsTxt } from '@/lib/globalSeoConfig';
import {
    GLOBAL_SEO_CACHE_TAG,
    loadRobotsTxtConfig,
    saveRobotsTxtConfig,
} from '@/lib/globalSeoConfig.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/robots';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const config = await loadRobotsTxtConfig();
        return success({ config, preview: renderRobotsTxt(config) });
    } catch (e) {
        log.error('Failed to load robots.txt config', { route: ROUTE, error: e });
        return error('Failed to load robots.txt config', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const candidate =
        body && typeof body === 'object' && !Array.isArray(body)
            ? ((body as Record<string, unknown>).config ?? body)
            : body;

    const normalized = normalizeRobotsTxtConfig(candidate);

    try {
        const saved = await saveRobotsTxtConfig(normalized);
        revalidateTag(GLOBAL_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag('robots-txt', { expire: 0 });
        try {
            revalidatePath('/robots.txt');
        } catch {
            /* noop */
        }

        log.info('Robots.txt config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
            rules: saved.rules.length,
            sitemaps: saved.sitemaps.length,
        });
        return success({ config: saved, preview: renderRobotsTxt(saved) });
    } catch (e) {
        log.error('Failed to save robots.txt config', { route: ROUTE, error: e });
        return error('Failed to save robots.txt config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
