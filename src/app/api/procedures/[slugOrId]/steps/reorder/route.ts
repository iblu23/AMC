import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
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
        const procedureId = Number.parseInt(slugOrId, 10);

        const body = (await request.json()) as { step_ids?: number[] };
        if (!Array.isArray(body.step_ids) || body.step_ids.length === 0) {
            return error('step_ids array is required', 400);
        }

        for (let index = 0; index < body.step_ids.length; index++) {
            await query(
                'UPDATE procedure_steps SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND procedure_id = $3',
                [index, body.step_ids[index], procedureId]
            );
        }

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procedureId]
        );

        return success(rows);
    } catch (e) {
        console.error('Error reordering procedure steps:', e);
        return error('Failed to reorder procedure steps', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
