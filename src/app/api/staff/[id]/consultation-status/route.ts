import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const staffId = Number.parseInt(id, 10);

        const { rows: existingRows } = await query('SELECT id FROM staff WHERE id = $1', [staffId]);
        if (!existingRows[0]) {
            return error('Staff member not found', 404);
        }

        const body = (await request.json()) as { consultation_status?: string };
        const status = body.consultation_status;

        if (!status || !['available', 'unavailable'].includes(status)) {
            return error('Invalid consultation_status. Must be "available" or "unavailable"', 400);
        }

        await query(
            'UPDATE staff SET consultation_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [status, staffId]
        );

        const { rows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        return success(rows[0]);
    } catch (e) {
        console.error('Error updating consultation status:', e);
        return error('Failed to update consultation status', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
