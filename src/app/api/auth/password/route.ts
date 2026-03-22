import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { changePassword } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';
const putHandler = withLogging(
    async (request: Request) => {
        return changePassword(request);
    },
    { route: '/api/auth/password' }
);

export const PUT = withErrorHandling(async (request: NextRequest) => putHandler(request), {
    route: '/api/auth/password',
});

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
