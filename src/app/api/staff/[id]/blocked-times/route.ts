import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../auth';
import { addBlockedTime } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    return addBlockedTime(request, Number.parseInt(id, 10));
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/staff/[id]/blocked-times' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
