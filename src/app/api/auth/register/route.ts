import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { register } from '@/server/controllers/auth';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';
const postHandler = withLogging(
    async (request: Request) => {
        return register(request);
    },
    { route: '/api/auth/register' }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `auth-register:${clientIp}`,
            limit: 10,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return Response.json(
                {
                    success: false,
                    error: 'Rate limit exceeded. Please try again later.',
                },
                { status: 429 }
            );
        }

        return postHandler(request);
    },
    {
        route: '/api/auth/register',
    }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
