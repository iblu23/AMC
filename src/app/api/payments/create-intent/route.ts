import { NextRequest } from 'next/server';
import { createPaymentIntentHandler } from '@/domains/payments/api/handlers';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    return createPaymentIntentHandler(request);
}
