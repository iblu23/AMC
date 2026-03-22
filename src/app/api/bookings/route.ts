import { NextRequest } from 'next/server';
import { getBookingsHandler } from '@/domains/booking/api/handlers';
import { createBooking } from '@/server/controllers/booking';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { requireAdminRole } from '../_lib/adminAuth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { rateLimitErrorResponse } from '@/server/utils/validationResponses';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdminRole(request);
        if (!auth.allowed) return auth.response;

        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `bookings:list:${clientIp}`,
            limit: 180,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return rateLimitErrorResponse({
                route: '/api/bookings',
                retryAfterSeconds: rateLimit.retryAfterSeconds,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        return getBookingsHandler(request);
    },
    {
        route: '/api/bookings',
    }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `bookings:create:${clientIp}`,
            limit: 20,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return rateLimitErrorResponse({
                route: '/api/bookings',
                retryAfterSeconds: rateLimit.retryAfterSeconds,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        return createBooking(request);
    },
    {
        route: '/api/bookings',
    }
);

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
