import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceDuplicateRequestSchema } from '@/domains/price-management/validation';
import { duplicatePriceEntry } from '@/server/services/priceManagementService';
import { generateSeoSlug } from '@/lib/procedureSeo';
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
        const validated = priceDuplicateRequestSchema.parse(body);
        const ipAddress =
            request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;

        const slug = validated.slug || generateSeoSlug(validated.name);
        const result = await duplicatePriceEntry(
            validated.source_id,
            validated.name,
            slug,
            validated.price_multiplier ?? 1,
            auth.user.id,
            auth.user.email,
            ipAddress
        );

        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Duplicate operation failed';
        const status = message.includes('not found') ? 404 : 400;
        return NextResponse.json({ success: false, error: message }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/price-management/duplicate' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
