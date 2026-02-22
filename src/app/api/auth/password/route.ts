import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { changePassword } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';
const putHandler = withLogging(
    async (request: Request) => {
        return changePassword(request);
    },
    { route: '/api/auth/password' }
);

export async function PUT(request: NextRequest) {
    return putHandler(request);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
