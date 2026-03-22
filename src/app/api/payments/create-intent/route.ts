import { NextRequest } from 'next/server';
import { createPaymentIntentHandler } from '@/domains/payments/api/handlers';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requirePermission(request, PERMISSIONS.PAYMENTS_CREATE_INTENT);
        if (!auth.allowed) return auth.response;

        return createPaymentIntentHandler(request);
    },
    {
        route: '/api/payments/create-intent',
    }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
