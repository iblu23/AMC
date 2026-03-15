import { NextRequest } from 'next/server';
import { createPaymentIntentHandler } from '@/domains/payments/api/handlers';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.PAYMENTS_CREATE_INTENT);
    if (!auth.allowed) return auth.response;

    return createPaymentIntentHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
