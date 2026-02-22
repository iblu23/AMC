import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { register } from '@/server/controllers/auth';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';
const postHandler = withLogging(
    async (request: Request) => {
        const clientIp = getClientIp(request);
        const rateLimitKey = `auth-register:${clientIp}`;
        const rateLimit = checkRateLimit({ key: rateLimitKey, limit: 5, windowMs: 60_000 });

        if (!rateLimit.allowed) {
            return Response.json(
                {
                    success: false,
                    error: 'Too many registration attempts. Please try again later.',
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                    },
                }
            );
        }

        return register(request);
    },
    { route: '/api/auth/register' }
);

export async function POST(request: NextRequest) {
    return postHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
