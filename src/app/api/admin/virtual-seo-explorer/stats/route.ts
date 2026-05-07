/**
 * GET /api/admin/virtual-seo-explorer/stats
 *
 * Get aggregated statistics for virtual SEO pages.
 * Admin only. Cached with 5-minute TTL.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { getVirtualSeoStatistics } from '@/server/services/virtualSeoExplorerService';
import type {
    VirtualSeoApiResponse,
    VirtualSeoStats,
} from '@/lib/virtualSeoExplorer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/virtual-seo-explorer/stats';

async function GETHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    log.info('Virtual SEO explorer stats requested', {
        requestId,
        route: ROUTE,
        actorId: auth.user.id,
    });

    try {
        const stats = await getVirtualSeoStatistics(requestId);

        const response: VirtualSeoApiResponse<VirtualSeoStats> = {
            success: true,
            data: stats,
            requestId,
        };

        return success(response);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Virtual SEO explorer stats failed', {
            requestId,
            route: ROUTE,
            error: errorMessage,
        });
        return error('Failed to retrieve virtual SEO statistics', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
