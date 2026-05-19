import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
    confirmParameter,
    isManualSelectionQueueAvailable,
    type ConfirmParameterInput,
} from '@/server/services/localSeoManualSelectionService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const confirmSchema = z.object({
    parameter: z.enum(['doctor', 'procedure', 'location']),
    confirmed: z.boolean(),
});

/**
 * PATCH /api/local-seo/selections/[id]/confirm
 * Confirm or unconfirm a specific parameter for a selection.
 */
async function PATCHHandler(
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

        const body = await request.json();
        const validation = confirmSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid request data',
                    details: validation.error.flatten(),
                },
                { status: 400, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        const { parameter, confirmed } = validation.data;

        const input: ConfirmParameterInput = {
            selectionId,
            parameter,
            confirmed,
        };

        const updated = await confirmParameter(input);

        if (!updated) {
            return NextResponse.json(
                { success: false, error: 'Selection not found' },
                { status: 404, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        log.info('Selection parameter confirmed', {
            requestId,
            route: '/api/local-seo/selections/[id]/confirm',
            adminId: auth.user.id,
            selectionId,
            parameter,
            confirmed,
            newStatus: updated.status,
        });

        return NextResponse.json(
            {
                success: true,
                data: updated,
                message: confirmed
                    ? `${parameter} confirmed. ${updated.status === 'confirmed' ? 'All parameters confirmed - ready for generation!' : ''}`
                    : `${parameter} unconfirmed.`,
            },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        log.error('Failed to confirm selection parameter', {
            requestId,
            route: '/api/local-seo/selections/[id]/confirm',
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        return NextResponse.json(
            { success: false, error: 'Failed to confirm parameter' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/local-seo/selections/[id]/confirm' });
export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
