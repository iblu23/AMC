import { NextRequest, NextResponse } from 'next/server';
import {
    getSelectionCounts,
    isManualSelectionQueueAvailable,
} from '@/server/services/localSeoManualSelectionService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/local-seo/selections/counts
 * Get counts of selections by status for dashboard display.
 */
async function GETHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        const available = await isManualSelectionQueueAvailable();
        if (!available) {
            return NextResponse.json(
                {
                    success: true,
                    data: {
                        pending: 0,
                        confirmed: 0,
                        generating: 0,
                        completed: 0,
                        failed: 0,
                        cancelled: 0,
                        readyToGenerate: 0,
                    },
                    message: 'Manual selection queue not available yet',
                    code: 'SCHEMA_NOT_READY',
                },
                { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        const counts = await getSelectionCounts();

        return NextResponse.json(
            { success: true, data: counts },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        log.error('Failed to fetch selection counts', {
            requestId,
            route: '/api/local-seo/selections/counts',
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        return NextResponse.json(
            { success: false, error: 'Failed to fetch counts' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/local-seo/selections/counts' });
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
