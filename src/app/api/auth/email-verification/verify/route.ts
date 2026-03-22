import { NextRequest, NextResponse } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { verifyAdminEmail } from '@/server/controllers/auth';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        return verifyAdminEmail(request);
    },
    { route: '/api/auth/email-verification/verify' }
);

function extractTokenFromQuery(request: NextRequest): string | null {
    const token = new URL(request.url).searchParams.get('token')?.trim();
    return token && token.length > 0 ? token : null;
}

async function GETHandler(request: NextRequest) {
    const token = extractTokenFromQuery(request);
    if (!token) {
        return NextResponse.json(
            {
                success: false,
                error: 'Verification token is required.',
            },
            { status: 400 }
        );
    }

    const forwardRequest = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify({ token }),
    });

    return postHandler(forwardRequest);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/auth/email-verification/verify' });

async function POSTHandler(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `auth-email-verification-verify:${clientIp}`,
        limit: 20,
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/auth/email-verification/verify' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
