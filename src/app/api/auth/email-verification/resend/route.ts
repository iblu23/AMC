import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { resendAdminEmailVerification } from '@/server/controllers/auth';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        return resendAdminEmailVerification(request);
    },
    { route: '/api/auth/email-verification/resend' }
);

async function POSTHandler(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `auth-email-verification-resend:${clientIp}`,
        limit: 5,
        windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
        return Response.json(
            {
                success: false,
                error: 'Too many requests. Please try again later.',
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(rateLimit.retryAfterSeconds),
                },
            }
        );
    }

    return postHandler(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/auth/email-verification/resend' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
