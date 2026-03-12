import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceUpdateSchema } from '@/domains/price-management/validation';
import { updatePriceEntry, PriceManagementError } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const procedureId = Number.parseInt(id, 10);
        if (Number.isNaN(procedureId)) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const body = await request.json();
        const validated = priceUpdateSchema.parse(body);
        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        await updatePriceEntry(
            procedureId,
            validated.price,
            validated.price_text,
            validated.pricing_config,
            auth.user.id,
            auth.user.email,
            ipAddress
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        if (error instanceof PriceManagementError) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: error.statusCode }
            );
        }
        const message = error instanceof Error ? error.message : 'Price update failed';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
