import { NextRequest } from 'next/server';
import { listServices, createService } from '@/server/controllers/services';
import { requireServicesManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listServices(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/services' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    return createService(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/services' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
