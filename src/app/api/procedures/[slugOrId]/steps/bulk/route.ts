import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId } = await params;
        const procedureId = Number.parseInt(slugOrId, 10);

        const { rows: procRows } = await query('SELECT id FROM procedures WHERE id = $1', [procedureId]);
        if (!procRows[0]) {
            return error('Procedure not found', 404);
        }

        const body = (await request.json()) as {
            steps?: Array<{ id?: number; title?: string; instructions?: string }>;
        };

        const steps = body.steps;
        if (!Array.isArray(steps)) {
            return error('steps array is required', 400);
        }

        const { rows: existingSteps } = await query(
            'SELECT id FROM procedure_steps WHERE procedure_id = $1',
            [procedureId]
        );
        const existingIds = new Set(existingSteps.map((s: Record<string, unknown>) => s.id as number));
        const incomingIds = new Set(steps.filter((s) => s.id).map((s) => s.id as number));

        const toDelete = existingSteps.filter(
            (s: Record<string, unknown>) => !incomingIds.has(s.id as number)
        );

        for (const step of toDelete) {
            await query('DELETE FROM procedure_steps WHERE id = $1', [(step as Record<string, unknown>).id]);
        }

        for (let index = 0; index < steps.length; index++) {
            const step = steps[index];
            if (step.id && existingIds.has(step.id)) {
                await query(
                    `UPDATE procedure_steps
                     SET order_index = $1, title = $2, instructions = $3, updated_at = CURRENT_TIMESTAMP
                     WHERE id = $4`,
                    [index, step.title || null, step.instructions || null, step.id]
                );
            } else {
                await query(
                    `INSERT INTO procedure_steps (procedure_id, order_index, title, instructions)
                     VALUES ($1, $2, $3, $4)`,
                    [procedureId, index, step.title || null, step.instructions || null]
                );
            }
        }

        const { rows: updatedSteps } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.procedure_id = $1
             ORDER BY ps.order_index ASC`,
            [procedureId]
        );

        return success(updatedSteps);
    } catch (e) {
        console.error('Error bulk saving procedure steps:', e);
        return error('Failed to save procedure steps', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
