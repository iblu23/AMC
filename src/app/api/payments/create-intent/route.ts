import { NextRequest } from 'next/server';
import { createPaymentIntentHandler } from '@/domains/payments/api/handlers';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    return createPaymentIntentHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
