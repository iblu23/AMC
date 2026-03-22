import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { reorderStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    return reorderStaff(request);
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/staff/reorder' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
