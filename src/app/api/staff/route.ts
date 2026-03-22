import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from './auth';
import { createStaff, listStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    return listStaff(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff' });

async function POSTHandler(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    return createStaff(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/staff' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
