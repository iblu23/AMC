import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { getAdminUserSessionOverview, terminateAdminUserSessions } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const MIN_AUDIT_LIMIT = 1;
const MAX_AUDIT_LIMIT = 50;

function extractUserId(request: Request): number | null {
    const match = new URL(request.url).pathname.match(/\/auth\/users\/(\d+)\/sessions$/);
    if (!match) {
        return null;
    }

    const parsed = Number.parseInt(match[1], 10);
    return Number.isInteger(parsed) ? parsed : null;
}

function extractAuditLimit(request: Request): number | null {
    const value = new URL(request.url).searchParams.get('auditLimit');
    if (!value) {
        return null;
    }

    if (!/^\d+$/.test(value)) {
        return null;
    }

    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed)) {
        return null;
    }

    return Math.max(MIN_AUDIT_LIMIT, Math.min(MAX_AUDIT_LIMIT, parsed));
}

const getHandler = withLogging(
    async (request: Request) => {
        const userId = extractUserId(request);
        if (!userId) {
            return Response.json({ success: false, error: 'Invalid user ID' }, { status: 400 });
        }

        const auditLimit = extractAuditLimit(request);
        const auditLimitParam = new URL(request.url).searchParams.get('auditLimit');
        if (auditLimitParam && auditLimit === null) {
            return Response.json(
                { success: false, error: 'Invalid auditLimit value' },
                { status: 400 }
            );
        }

        return getAdminUserSessionOverview(request, userId, {
            auditLimit: auditLimit ?? undefined,
        });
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

async function GETHandler(request: NextRequest) {
    return getHandler(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/auth/users/[id]/sessions' });

async function POSTHandler(request: NextRequest) {
    return postHandler(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/auth/users/[id]/sessions' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
