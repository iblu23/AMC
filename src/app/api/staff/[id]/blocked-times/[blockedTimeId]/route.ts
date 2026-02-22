import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; blockedTimeId: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id, blockedTimeId } = await params;
        const staffId = Number.parseInt(id, 10);
        const btId = Number.parseInt(blockedTimeId, 10);

        const { rows } = await query(
            'SELECT * FROM staff_blocked_times WHERE id = $1 AND staff_id = $2',
            [btId, staffId]
        );

        if (!rows[0]) {
            return error('Blocked time not found', 404);
        }

        await query('DELETE FROM staff_blocked_times WHERE id = $1', [btId]);
        return success({ message: 'Blocked time deleted successfully' });
    } catch (e) {
        console.error('Error deleting blocked time:', e);
        return error('Failed to delete blocked time', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
