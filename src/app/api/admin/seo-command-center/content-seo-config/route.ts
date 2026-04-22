import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { loadContentSeoConfig, saveContentSeoConfig } from '@/lib/contentSeoConfig.server';
import { normalizeContentSeoConfig, type ContentSeoConfig } from '@/lib/contentSeoConfig';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/content-seo-config';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const config = await loadContentSeoConfig();
        return success({ config });
    } catch (e) {
        log.error('Failed to load content SEO config', { route: ROUTE, error: e });
        return error('Failed to load content SEO config', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON body', 400); }

    const raw = (body as { config?: unknown }).config;
    if (!raw || typeof raw !== 'object') {
        return error('config object is required', 400);
    }

    const normalized: ContentSeoConfig = normalizeContentSeoConfig(raw);

    try {
        const saved = await saveContentSeoConfig(normalized);
        log.info('Content SEO config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
        });
        return success({ config: saved });
    } catch (e) {
        log.error('Failed to save content SEO config', { route: ROUTE, error: e });
        return error('Failed to save content SEO config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
