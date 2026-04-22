import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { loadMobileUxConfig, saveMobileUxConfig } from '@/lib/mobileUxConfig.server';
import { normalizeMobileUxConfig } from '@/lib/mobileUxConfig';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/mobile-ux-config';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const config = await loadMobileUxConfig();
        return success({ config });
    } catch (e) {
        log.error('Failed to load mobile UX config', { route: ROUTE, error: e });
        return error('Failed to load mobile UX config', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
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

    const normalized = normalizeMobileUxConfig(candidate);

    try {
        const saved = await saveMobileUxConfig(normalized);
        log.info('Mobile UX config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
        });
        return success({ config: saved });
    } catch (e) {
        log.error('Failed to save mobile UX config', { route: ROUTE, error: e });
        return error('Failed to save mobile UX config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
