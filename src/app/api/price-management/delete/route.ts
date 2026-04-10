import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePriceManage } from '../auth';
import { deletePriceEntries, PriceManagementError } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { log } from '@/lib/logger';
import { invalidateProceduresContent } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const batchDeleteSchema = z.object({
    ids: z.array(z.number().int().positive()).min(1).max(200),
});

async function DELETEHandler(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? 'unknown';

    try {
        const body = await request.json();
        const { ids } = batchDeleteSchema.parse(body);

        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        const result = await deletePriceEntries(ids, auth.user.id, auth.user.email, ipAddress);

        invalidateProceduresContent();

        return NextResponse.json({ success: true, deleted: result.deleted });
    } catch (error) {
        if (error instanceof z.ZodError) {
            log.warn('Batch delete price entries validation failed', {
                route: '/api/price-management/delete',
                requestId,
                issues: error.issues,
                userId: auth.user.id,
            });
            return NextResponse.json(
                { success: false, error: 'Invalid request payload', details: error.issues },
                { status: 400 }
            );
        }

        if (error instanceof PriceManagementError) {
            log.warn('Batch delete price entries rejected', {
                route: '/api/price-management/delete',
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

        log.error('Batch delete price entries failed unexpectedly', {
            route: '/api/price-management/delete',
            requestId,
            error,
            userId: auth.user.id,
        });

        return NextResponse.json({ success: false, error: 'Batch delete failed' }, { status: 500 });
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/price-management/delete' });
export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const PATCH = methodNotAllowed('PATCH');
