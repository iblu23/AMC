import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceArchiveRequestSchema } from '@/domains/price-management/validation';
import {
    permanentlyDeletePriceEntries,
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
        const validated = priceArchiveRequestSchema.parse(body);

        const result = await permanentlyDeletePriceEntries(validated.ids);
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof PriceManagementError) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: error.statusCode }
            );
        }

        const message = error instanceof Error ? error.message : 'Permanent delete failed';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/price-management/delete' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const PATCH = methodNotAllowed('PATCH');
export const DELETE = methodNotAllowed('DELETE');
