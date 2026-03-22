import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { withWebauthnSecurityHeaders } from '../../../_lib/webauthnHeaders';
import { finishWebauthnAuthentication } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        const response = await finishWebauthnAuthentication(request);
        return withWebauthnSecurityHeaders(response);
    },
    { route: '/api/auth/webauthn/authenticate/verify' }
);

async function POSTHandler(request: NextRequest) {
    return postHandler(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/auth/webauthn/authenticate/verify' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
