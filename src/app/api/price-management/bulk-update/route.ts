import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { bulkPriceUpdateRequestSchema } from '@/domains/price-management/validation';
import { bulkUpdatePriceEntries } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { invalidateProceduresContent } from '@/lib/cache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const validated = bulkPriceUpdateRequestSchema.parse(body);

        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;
        const result = await bulkUpdatePriceEntries(
            validated.updates,
            validated.reason,
            auth.user.id,
            auth.user.email,
            ipAddress
        );

        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Bulk update failed';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
