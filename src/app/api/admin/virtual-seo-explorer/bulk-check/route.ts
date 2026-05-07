/**
 * POST /api/admin/virtual-seo-explorer/bulk-check
 *
 * Bulk check multiple virtual SEO URLs.
 * Admin only. Limited to 100 URLs per request.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { bulkCheckVirtualSeoUrls } from '@/server/services/virtualSeoExplorerService';
import type {
    VirtualSeoBulkCheckRequest,
    VirtualSeoApiResponse,
    VirtualSeoBulkCheckResult,
} from '@/lib/virtualSeoExplorer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/virtual-seo-explorer/bulk-check';
const MAX_BULK_URLS = 100;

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

    const payload = body as Partial<VirtualSeoBulkCheckRequest>;

    // Validate URLs array
    if (!Array.isArray(payload.urls) || payload.urls.length === 0) {
        return error('Missing required field: urls (array)', 400);
    }

    if (payload.urls.length > MAX_BULK_URLS) {
        return error(`Too many URLs. Maximum is ${MAX_BULK_URLS}`, 400);
    }

    // Validate URL format
    const validUrls = payload.urls.filter(url => typeof url === 'string' && url.length > 0);
    if (validUrls.length === 0) {
        return error('No valid URLs provided', 400);
    }

    const checkRequest: VirtualSeoBulkCheckRequest = {
        urls: validUrls,
        includeDebug: payload.includeDebug ?? false,
    };

    log.info('Virtual SEO explorer bulk check initiated', {
        requestId,
        route: ROUTE,
        actorId: auth.user.id,
        urlCount: validUrls.length,
        includeDebug: checkRequest.includeDebug,
    });

    try {
        const result = await bulkCheckVirtualSeoUrls(checkRequest, requestId);

        const response: VirtualSeoApiResponse<VirtualSeoBulkCheckResult> = {
            success: true,
            data: result,
            requestId,
        };

        return success(response);
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        log.error('Virtual SEO explorer bulk check failed', {
            requestId,
            route: ROUTE,
            error: errorMessage,
        });
        return error('Failed to execute bulk check', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
