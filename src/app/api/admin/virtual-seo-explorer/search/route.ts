/**
 * GET /api/admin/virtual-seo-explorer/search
 *
 * Search virtual SEO pages with filtering and pagination.
 * Admin only. Supports cache bypass for debugging.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    searchVirtualSeoPages,
    parseVirtualSeoUrl,
} from '@/server/services/virtualSeoExplorerService';
import {
    VirtualSeoSearchSchema,
    validateAndParse,
    sanitizeQueryParams,
    formatValidationError,
    formatNotFoundError,
    VirtualSeoValidationError,
    VirtualSeoNotFoundError,
} from '@/lib/virtualSeoValidation';
import type {
    VirtualSeoSearchRequest,
    VirtualSeoSearchFilters,
    VirtualSeoApiResponse,
    VirtualSeoSearchResult,
} from '@/lib/virtualSeoExplorer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/virtual-seo-explorer/search';

async function GETHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);

    try {
        // Sanitize and parse query parameters
        const sanitizedParams = sanitizeQueryParams(searchParams);
        
        // Add additional boolean parameters
        sanitizedParams.bypassCache = searchParams.get('bypass_cache') === 'true';
        sanitizedParams.includeDebug = searchParams.get('debug') === 'true';

        // Validate request parameters
        const validatedParams = await validateAndParse(VirtualSeoSearchSchema, sanitizedParams);

        // Build search request
        const searchRequest: VirtualSeoSearchRequest = {
            query: validatedParams.query,
            offset: validatedParams.offset,
            limit: validatedParams.limit,
            filters: validatedParams.filters,
            includeDebug: validatedParams.includeDebug,
            bypassCache: validatedParams.bypassCache,
        };

        log.info('Virtual SEO explorer search initiated', {
            requestId,
            route: ROUTE,
            actorId: auth.user.id,
            hasQuery: !!validatedParams.query,
            filters: validatedParams.filters,
            bypassCache: validatedParams.bypassCache,
        });

        const result = await searchVirtualSeoPages(searchRequest, requestId, validatedParams.bypassCache);

        const response: VirtualSeoApiResponse<VirtualSeoSearchResult> = {
            success: true,
            data: result,
            requestId,
            meta: {
                executionTimeMs: result.meta.executionTimeMs,
                cacheStatus: result.meta.searchCacheStatus,
            },
        };

        return success(response);
    } catch (error) {
        // Handle validation errors
        if (error instanceof VirtualSeoValidationError) {
            log.warn('Virtual SEO explorer search validation failed', {
                requestId,
                route: ROUTE,
                actorId: auth.user.id,
                field: error.field,
                code: error.code,
                error: error.message,
            });
            return Response.json(formatValidationError(error), { status: 400 });
        }

        // Handle not found errors
        if (error instanceof VirtualSeoNotFoundError) {
            log.warn('Virtual SEO explorer search resource not found', {
                requestId,
                route: ROUTE,
                actorId: auth.user.id,
                resource: error.resource,
                error: error.message,
            });
            return Response.json(formatNotFoundError(error), { status: 404 });
        }

        // Handle other errors
        const errorMessage = error instanceof Error ? error.message : String(error);
        log.error('Virtual SEO explorer search failed', {
            requestId,
            route: ROUTE,
            actorId: auth.user.id,
            error: errorMessage,
        });
        
        return Response.json(
            { success: false, error: 'Failed to search virtual SEO pages', requestId },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
