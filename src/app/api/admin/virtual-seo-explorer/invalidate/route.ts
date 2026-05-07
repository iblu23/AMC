/**
 * POST /api/admin/virtual-seo-explorer/invalidate
 *
 * Invalidate cache for virtual SEO pages.
 * Admin only. Supports invalidation by URL, tag, procedure ID, or location ID.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { invalidateVirtualSeoPages } from '@/server/services/virtualSeoExplorerService';
import type {
    VirtualSeoInvalidateRequest,
    VirtualSeoApiResponse,
    VirtualSeoInvalidateResult,
} from '@/lib/virtualSeoExplorer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/virtual-seo-explorer/invalidate';

async function POSTHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    const payload = body as Partial<VirtualSeoInvalidateRequest>;

    // Validate that at least one criteria is provided
    const hasUrls = Array.isArray(payload.urls) && payload.urls.length > 0;
    const hasTags = Array.isArray(payload.tags) && payload.tags.length > 0;
    const hasProcedureIds = Array.isArray(payload.procedureIds) && payload.procedureIds.length > 0;
    const hasLocationIds = Array.isArray(payload.locationIds) && payload.locationIds.length > 0;

    if (!hasUrls && !hasTags && !hasProcedureIds && !hasLocationIds) {
        return error(
            'At least one criteria required: urls, tags, procedureIds, or locationIds. ' +
            'Use empty arrays to invalidate all local SEO cache.',
            400
        );
    }

    const invalidateRequest: VirtualSeoInvalidateRequest = {
        urls: payload.urls?.filter(u => typeof u === 'string'),
        tags: payload.tags?.filter(t => typeof t === 'string'),
        procedureIds: payload.procedureIds?.filter(id => typeof id === 'number'),
        locationIds: payload.locationIds?.filter(id => typeof id === 'number'),
    };

    log.info('Virtual SEO explorer cache invalidation initiated', {
        requestId,
        route: ROUTE,
        actorId: auth.user.id,
        urlCount: invalidateRequest.urls?.length,
        tagCount: invalidateRequest.tags?.length,
        procedureCount: invalidateRequest.procedureIds?.length,
        locationCount: invalidateRequest.locationIds?.length,
    });

    try {
        const result = await invalidateVirtualSeoPages(invalidateRequest, requestId);

        const response: VirtualSeoApiResponse<VirtualSeoInvalidateResult> = {
            success: true,
            data: result,
            requestId,
        };

        return success(response);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Virtual SEO explorer cache invalidation failed', {
            requestId,
            route: ROUTE,
            error: errorMessage,
        });
        return error('Failed to invalidate cache', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
