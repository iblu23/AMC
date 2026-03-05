import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { withWebauthnSecurityHeaders } from '../../../_lib/webauthnHeaders';
import { beginWebauthnAuthentication } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        const response = await beginWebauthnAuthentication(request);
        return withWebauthnSecurityHeaders(response);
    },
    { route: '/api/auth/webauthn/authenticate/options' }
);

export async function POST(request: NextRequest) {
    return postHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
