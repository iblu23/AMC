import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { verifyTwoFactor } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        return verifyTwoFactor(request);
    },
    { route: '/api/auth/2fa/verify' }
);

async function POSTHandler(request: NextRequest) {
    return postHandler(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/auth/2fa/verify' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
