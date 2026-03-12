import { NextRequest } from 'next/server';
import {
    calculateProcedurePricingController,
    getProcedurePricing,
} from '@/server/controllers/procedures';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedurePricing(request, slugOrId);
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return calculateProcedurePricingController(request, slugOrId);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
