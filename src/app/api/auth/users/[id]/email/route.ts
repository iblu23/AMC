import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { updateAdminUserEmail } from '@/server/controllers/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function extractUserId(request: Request): number | null {
    const match = new URL(request.url).pathname.match(/\/auth\/users\/(\d+)\/email$/);
    if (!match) {
        return null;
    }
    const parsed = Number.parseInt(match[1], 10);
    return Number.isInteger(parsed) ? parsed : null;
}

async function PUTHandler(request: NextRequest) {
    const userId = extractUserId(request);
    if (!userId) {
        return Response.json({ success: false, error: 'Invalid user ID' }, { status: 400 });
    }
    return updateAdminUserEmail(request, userId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/auth/users/[id]/email' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
