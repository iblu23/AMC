import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { refreshSession } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        return refreshSession(request);
    },
    { route: '/api/auth/refresh' }
);

export const POST = withErrorHandling(async (request: NextRequest) => postHandler(request), {
    route: '/api/auth/refresh',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
