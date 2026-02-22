import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { reorderStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    return reorderStaff(request);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
