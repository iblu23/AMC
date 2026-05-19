import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
    createManualSelection,
    executeGatedGeneration,
    getManualSelections,
    getSelectionCounts,
    isManualSelectionQueueAvailable,
    type CreateSelectionInput,
    type SelectionType,
    type EntityType,
    type SelectionStatus,
} from '@/server/services/localSeoManualSelectionService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Validation schemas
const createSelectionSchema = z.object({
    selectionType: z.enum(['doctor_procedure_location', 'content_location']),
    staffId: z.number().int().optional(),
    procedureId: z.number().int().optional(),
    entityType: z.enum(['procedure', 'staff', 'news', 'patient_content']).optional(),
    entityId: z.number().int().optional(),
    locationId: z.number().int(),
});

/**
 * GET /api/local-seo/selections
 * List manual selections with optional filtering.
 */
async function GETHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        // Check if feature is available (table exists)
        const available = await isManualSelectionQueueAvailable();
        if (!available) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Manual selection queue not available. Please run database migrations.',
                    code: 'SCHEMA_NOT_READY',
                },
                {
                    status: 503,
                    headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' },
                }
            );
        }

        const { searchParams } = request.nextUrl;
        const status = searchParams.get('status');
        const selectionType = searchParams.get('selectionType') as SelectionType | null;
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;

        const selections = await getManualSelections({
            status: status as SelectionStatus | undefined,
            selectionType: selectionType ?? undefined,
            limit,
        });

        return NextResponse.json(
            { success: true, data: selections },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        log.error('Failed to fetch manual selections', {
            requestId,
            route: '/api/local-seo/selections',
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        return NextResponse.json(
            { success: false, error: 'Failed to fetch selections' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

/**
 * POST /api/local-seo/selections
 * Create a new manual selection.
 */
async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        // Check if feature is available
        const available = await isManualSelectionQueueAvailable();
        if (!available) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Manual selection queue not available. Please run database migrations.',
                    code: 'SCHEMA_NOT_READY',
                },
                {
                    status: 503,
                    headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' },
                }
            );
        }

        const body = await request.json();
        const validation = createSelectionSchema.safeParse(body);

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

        const data = validation.data;

        // Validate based on selection type
        if (data.selectionType === 'doctor_procedure_location') {
            if (!data.staffId || !data.procedureId) {
                return NextResponse.json(
                    { success: false, error: 'Doctor-procedure-location selections require staffId and procedureId' },
                    { status: 400, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
                );
            }
        } else {
            if (!data.entityType || !data.entityId) {
                return NextResponse.json(
                    { success: false, error: 'Content-location selections require entityType and entityId' },
                    { status: 400, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
                );
            }
        }

        const input: CreateSelectionInput = {
            selectionType: data.selectionType,
            staffId: data.staffId,
            procedureId: data.procedureId,
            entityType: data.entityType as EntityType | undefined,
            entityId: data.entityId,
            locationId: data.locationId,
            selectedBy: auth.user.id,
        };

        const selection = await createManualSelection(input);

        log.info('Manual selection created', {
            requestId,
            route: '/api/local-seo/selections',
            adminId: auth.user.id,
            selectionId: selection.id,
            selectionType: selection.selectionType,
        });

        return NextResponse.json(
            { success: true, data: selection, message: 'Selection created successfully' },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        // Check for unique constraint violation
        if (errorMessage.includes('unique') || errorMessage.includes('duplicate')) {
            return NextResponse.json(
                { success: false, error: 'A pending selection already exists for this combination' },
                { status: 409, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        log.error('Failed to create manual selection', {
            requestId,
            route: '/api/local-seo/selections',
            error: errorMessage,
        });

        return NextResponse.json(
            { success: false, error: 'Failed to create selection' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/local-seo/selections' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/local-seo/selections' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
