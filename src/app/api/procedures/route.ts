import { NextRequest } from 'next/server';
import { createProcedure, listProcedures } from '@/server/controllers/procedures';
import { requireProceduresManage } from './auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listProcedures(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return createProcedure(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedures' });
