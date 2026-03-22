import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { login } from '@/server/controllers/auth';
import {
    checkProgressiveRateLimit,
    clearFailedAttemptsByIp,
    getClientIp,
    isIpLockedOut,
    recordFailedAttemptByIp,
} from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        const clientIp = getClientIp(request);
        const ipLockout = isIpLockedOut(clientIp);
        if (ipLockout.locked) {
            return Response.json(
                {
                    success: false,
                    error: 'IP temporarily locked due to suspicious authentication activity.',
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(ipLockout.retryAfterSeconds),
                    },
                }
            );
        }

        const rateLimit = checkProgressiveRateLimit({
            key: `auth-login:${clientIp}`,
            limit: 8,
            windowMs: 60_000,
            maxBackoffMs: 10 * 60 * 1000,
        });

        if (!rateLimit.allowed) {
            recordFailedAttemptByIp(clientIp);
            return Response.json(
                {
                    success: false,
                    error: 'Too many login attempts. Please try again later.',
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                    },
                }
            );
        }

        const response = await login(request);
        if (response.status === 401 || response.status === 423) {
            recordFailedAttemptByIp(clientIp);
        } else if (response.status === 200) {
            clearFailedAttemptsByIp(clientIp);
        }

        return response;
    },
    { route: '/api/auth/login' }
);

export const POST = withErrorHandling(async (request: NextRequest) => postHandler(request), {
    route: '/api/auth/login',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
