import { NextRequest } from 'next/server';
import {
    calculateProcedurePricingController,
    getProcedurePricing,
} from '@/server/controllers/procedures';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedurePricing(request, slugOrId);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/[slugOrId]/pricing' });

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return calculateProcedurePricingController(request, slugOrId);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedures/[slugOrId]/pricing' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
