import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requirePriceManage } from '../auth';
import { priceUpdateSchema } from '@/domains/price-management/validation';
import {
    updatePriceEntry,
    permanentlyDeletePriceEntries,
    PriceManagementError,
} from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { log } from '@/lib/logger';
import { invalidateProceduresContent } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? 'unknown';

    try {
        const { id } = await params;
        const entryId = Number.parseInt(id, 10);
        if (Number.isNaN(entryId)) {
            return NextResponse.json(
                { success: false, error: 'Invalid price entry ID' },
                { status: 400 }
            );
        }

        const body = await request.json();
        const validated = priceUpdateSchema.parse(body);
        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        await updatePriceEntry(entryId, validated, auth.user.id, auth.user.email, ipAddress);

        invalidateProceduresContent();
        return NextResponse.json({ success: true });
    } catch (error) {
        if (error instanceof ZodError) {
            log.warn('Price management update validation failed', {
                route: '/api/price-management/[id]',
                requestId,
                issues: error.issues,
                userId: auth.user.id,
            });

            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid request payload',
                    details: error.issues,
                },
                { status: 400 }
            );
        }

        if (error instanceof PriceManagementError) {
            log.warn('Price management update rejected', {
                route: '/api/price-management/[id]',
                requestId,
                statusCode: error.statusCode,
                message: error.message,
                userId: auth.user.id,
            });

            return NextResponse.json(
                { success: false, error: error.message },
                { status: error.statusCode }
            );
        }

        log.error('Price management update failed unexpectedly', {
            route: '/api/price-management/[id]',
            requestId,
            error,
            userId: auth.user.id,
        });

        const message = error instanceof Error ? error.message : 'Price update failed';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/price-management/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? 'unknown';

    try {
        const { id } = await params;
        const entryId = Number.parseInt(id, 10);
        if (Number.isNaN(entryId)) {
            return NextResponse.json(
                { success: false, error: 'Invalid price entry ID' },
                { status: 400 }
            );
        }

        const result = await permanentlyDeletePriceEntries([entryId]);
        invalidateProceduresContent();

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof PriceManagementError) {
            log.warn('Price management delete rejected', {
                route: '/api/price-management/[id]',
                requestId,
                statusCode: error.statusCode,
                message: error.message,
                userId: auth.user.id,
            });

            return NextResponse.json(
                { success: false, error: error.message },
                { status: error.statusCode }
            );
        }

        log.error('Price management delete failed unexpectedly', {
            route: '/api/price-management/[id]',
            requestId,
            error,
            userId: auth.user.id,
        });

        const message = error instanceof Error ? error.message : 'Price delete failed';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/price-management/[id]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
