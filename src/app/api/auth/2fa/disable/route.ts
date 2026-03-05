import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { disableTwoFactor } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postHandler = withLogging(
    async (request: Request) => {
        return disableTwoFactor(request);
    },
    { route: '/api/auth/2fa/disable' }
);

export async function POST(request: NextRequest) {
    return postHandler(request);
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
