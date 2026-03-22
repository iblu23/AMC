import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { deleteAdminUser } from '@/server/controllers/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function DELETEHandler(request: NextRequest) {
    const params = request.nextUrl.pathname.match(/\/auth\/users\/(\d+)/);
    if (!params) {
        return Response.json({ success: false, error: 'Invalid user ID' }, { status: 400 });
    }
    const userId = parseInt(params[1], 10);
    return deleteAdminUser(request, userId);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/auth/users/[id]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
