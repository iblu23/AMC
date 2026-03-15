import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { getAdminUserSessionOverview, terminateAdminUserSessions } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function extractUserId(request: Request): number | null {
    const match = new URL(request.url).pathname.match(/\/auth\/users\/(\d+)\/sessions$/);
    if (!match) {
        return null;
    }

    const parsed = Number.parseInt(match[1], 10);
    return Number.isInteger(parsed) ? parsed : null;
}

const getHandler = withLogging(
    async (request: Request) => {
        const userId = extractUserId(request);
        if (!userId) {
            return Response.json({ success: false, error: 'Invalid user ID' }, { status: 400 });
        }

        return getAdminUserSessionOverview(request, userId);
    },
    { route: '/api/auth/users/:id/sessions' }
);

const postHandler = withLogging(
    async (request: Request) => {
        const userId = extractUserId(request);
        if (!userId) {
            return Response.json({ success: false, error: 'Invalid user ID' }, { status: 400 });
        }

        return terminateAdminUserSessions(request, userId);
    },
    { route: '/api/auth/users/:id/sessions' }
);

export async function GET(request: NextRequest) {
    return getHandler(request);
}

export async function POST(request: NextRequest) {
    return postHandler(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
