import { NextRequest } from 'next/server';
import { loginHandler } from '@/domains/auth/api/handlers';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `auth-login:${clientIp}`,
            limit: 10,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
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

        return loginHandler(request as NextRequest);
    },
    { route: '/api/auth/login' }
);

export async function POST(request: NextRequest) {
    return postHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
