/**
 * GET /api/admin/virtual-seo-explorer/resolve
 *
 * Resolve a specific virtual SEO URL and return full details.
 * Admin only. Supports debug mode for troubleshooting.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { getVirtualSeoPageDetail, parseVirtualSeoUrl } from '@/server/services/virtualSeoExplorerService';
import {
    VirtualSeoResolveSchema,
    validateAndParse,
    formatValidationError,
    formatNotFoundError,
    VirtualSeoValidationError,
    VirtualSeoNotFoundError,
} from '@/lib/virtualSeoValidation';
import type {
    VirtualSeoPageIdentifier,
    VirtualSeoApiResponse,
    VirtualSeoPageDetail,
} from '@/lib/virtualSeoExplorer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/virtual-seo-explorer/resolve';

async function GETHandler(request: NextRequest) {
    const requestId = crypto.randomUUID();
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);

    try {
        // Parse and validate request parameters
        const rawParams = {
            url: searchParams.get('url'),
            includeDebug: searchParams.get('debug') === 'true',
        };

        const validatedParams = await validateAndParse(VirtualSeoResolveSchema, rawParams);

        log.info('Virtual SEO explorer resolve initiated', {
            requestId,
            route: ROUTE,
            actorId: auth.user.id,
            url: validatedParams.url,
            includeDebug: validatedParams.includeDebug,
        });

        // Parse URL to extract components
        const parsed = parseVirtualSeoUrl(validatedParams.url);
        if (!parsed) {
            throw new VirtualSeoValidationError(
                'Invalid virtual SEO URL format',
                'url',
                'INVALID_URL_FORMAT'
            );
        }

        const identifier: VirtualSeoPageIdentifier = {
            canonicalPath: parsed.canonicalPath,
            locale: parsed.locale,
            procedureSlug: parsed.procedureSlug,
            locationSlug: parsed.locationSlug,
        };

        const detail = await getVirtualSeoPageDetail(identifier, requestId, validatedParams.includeDebug);

        if (!detail) {
            throw new VirtualSeoNotFoundError('Virtual SEO page not found', 'page');
        }

        const response: VirtualSeoApiResponse<VirtualSeoPageDetail> = {
            success: true,
            data: detail,
            requestId,
        };

        return success(response);
    } catch (error) {
        // Handle validation errors
        if (error instanceof VirtualSeoValidationError) {
            log.warn('Virtual SEO explorer resolve validation failed', {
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
            log.warn('Virtual SEO explorer resolve resource not found', {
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
        log.error('Virtual SEO explorer resolve failed', {
            requestId,
            route: ROUTE,
            actorId: auth.user.id,
            error: errorMessage,
        });
        
        return Response.json(
            { success: false, error: 'Failed to resolve virtual SEO page', requestId },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
