import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId } = await params;
        const procId = Number.parseInt(slugOrId, 10);

        if (Number.isNaN(procId)) {
            return error('Invalid procedure ID', 400);
        }

        const { rows: existingRows } = await query('SELECT id FROM procedures WHERE id = $1', [procId]);
        if (!existingRows[0]) {
            return error('Procedure not found', 404);
        }

        const body = (await request.json()) as { staff_ids?: number[] };
        if (!Array.isArray(body.staff_ids)) {
            return error('staff_ids array is required', 400);
        }

        await query('DELETE FROM staff_procedures WHERE procedure_id = $1', [procId]);

        for (const staffId of body.staff_ids) {
            await query(
                'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                [staffId, procId]
            );
        }

        await query(
            'UPDATE procedures SET staff_ids = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [JSON.stringify(body.staff_ids), procId]
        );

        return success({ message: 'Staff assigned successfully' });
    } catch (e) {
        console.error('Error assigning staff:', e);
        return error('Failed to assign staff', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
