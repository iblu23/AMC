import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { getAuditLogs } from '@/server/controllers/auth';
import { withLogging } from '@/server/utils/withLogging';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const getHandler = withLogging(
    async (request: Request) => {
        return getAuditLogs(request);
    },
    { route: '/api/auth/audit-logs' }
);

export async function GET(request: NextRequest) {
    return getHandler(request);
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
