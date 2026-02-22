import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { order?: number[] };

        if (!Array.isArray(body.order)) {
            return error('Order must be an array of staff IDs', 400);
        }

        for (let i = 0; i < body.order.length; i++) {
            await query(
                'UPDATE staff SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [i, body.order[i]]
            );
        }

        return success({ message: 'Staff order updated successfully' });
    } catch (e) {
        console.error('Error reordering staff:', e);
        return error('Failed to reorder staff', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
