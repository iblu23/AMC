import { NextRequest, NextResponse } from 'next/server';
import {
    cancelSelection,
    deleteSelection,
    isManualSelectionQueueAvailable,
} from '@/server/services/localSeoManualSelectionService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * DELETE /api/local-seo/selections/[id]
 * Cancel a pending/confirmed selection or delete a cancelled/failed one.
 */
async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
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
                    success: false,
                    error: 'Manual selection queue not available. Please run database migrations.',
                    code: 'SCHEMA_NOT_READY',
                },
                { status: 503, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        const { id } = await params;
        const selectionId = parseInt(id, 10);

        if (Number.isNaN(selectionId)) {
            return NextResponse.json(
                { success: false, error: 'Invalid selection ID' },
                { status: 400, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        // Try cancel first (for pending/confirmed)
        const cancelled = await cancelSelection(selectionId);
        if (cancelled) {
            log.info('Selection cancelled', {
                requestId,
                route: '/api/local-seo/selections/[id]',
                adminId: auth.user.id,
                selectionId,
            });
            return NextResponse.json(
                { success: true, message: 'Selection cancelled successfully' },
                { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        // Try delete (for cancelled/failed)
        const deleted = await deleteSelection(selectionId);
        if (deleted) {
            log.info('Selection deleted', {
                requestId,
                route: '/api/local-seo/selections/[id]',
                adminId: auth.user.id,
                selectionId,
            });
            return NextResponse.json(
                { success: true, message: 'Selection deleted successfully' },
                { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        // Selection not found or not in a deletable state
        return NextResponse.json(
            {
                success: false,
                error: 'Selection not found or cannot be deleted (must be pending, confirmed, cancelled, or failed)',
            },
            { status: 404, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        log.error('Failed to delete/cancel selection', {
            requestId,
            route: '/api/local-seo/selections/[id]',
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        return NextResponse.json(
            { success: false, error: 'Failed to delete selection' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/local-seo/selections/[id]' });
export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const PATCH = methodNotAllowed('PATCH');
