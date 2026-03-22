import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withWebauthnSecurityHeaders } from '../../_lib/webauthnHeaders';
import { listWebauthnCredentials } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const getHandler = withLogging(
    async (request: Request) => {
        const response = await listWebauthnCredentials(request);
        return withWebauthnSecurityHeaders(response);
    },
    { route: '/api/auth/webauthn/credentials' }
);

async function GETHandler(request: NextRequest) {
    return getHandler(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/auth/webauthn/credentials' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
