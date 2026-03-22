import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { me } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';
const getHandler = withLogging(
    async (request: Request) => {
        return me(request);
    },
    { route: '/api/auth/me' }
);

export const GET = withErrorHandling(async (request: NextRequest) => getHandler(request), {
    route: '/api/auth/me',
});

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
