import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceArchiveRequestSchema } from '@/domains/price-management/validation';
import {
    archivePriceEntries,
    restorePriceEntries,
    PriceManagementError,
} from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { invalidateProceduresContent } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const action = body.action as string;
        const validated = priceArchiveRequestSchema.parse(body);
        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        if (action === 'restore') {
            const result = await restorePriceEntries(
                validated.ids,
                auth.user.id,
                auth.user.email,
                ipAddress
            );
            invalidateProceduresContent();
            return NextResponse.json({ success: true, data: result });
        }

        const result = await archivePriceEntries(
            validated.ids,
            validated.reason,
            auth.user.id,
            auth.user.email,
            ipAddress
        );
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof PriceManagementError) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: error.statusCode }
            );
        }

        const message = error instanceof Error ? error.message : 'Archive operation failed';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/price-management/archive' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
