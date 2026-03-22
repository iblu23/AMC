import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { getAuditLogs } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const getHandler = withLogging(
    async (request: Request) => {
        return getAuditLogs(request);
    },
    { route: '/api/auth/audit-logs' }
);

async function GETHandler(request: NextRequest) {
    return getHandler(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/auth/audit-logs' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
