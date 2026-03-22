import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../../auth';
import { removeBlockedTime } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; blockedTimeId: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id, blockedTimeId } = await params;
    return removeBlockedTime(Number.parseInt(id, 10), Number.parseInt(blockedTimeId, 10));
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/staff/[id]/blocked-times/[blockedTimeId]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
