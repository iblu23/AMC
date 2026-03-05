import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withWebauthnSecurityHeaders } from '../../_lib/webauthnHeaders';
import { listWebauthnCredentials } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const getHandler = withLogging(
    async (request: Request) => {
        const response = await listWebauthnCredentials(request);
        return withWebauthnSecurityHeaders(response);
    },
    { route: '/api/auth/webauthn/credentials' }
);

export async function GET(request: NextRequest) {
    return getHandler(request);
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
