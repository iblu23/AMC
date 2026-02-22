import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    try {
        const { slugOrId } = await params;
        const procedureId = Number.parseInt(slugOrId, 10);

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
        console.error('Error fetching procedure steps:', e);
        return error('Failed to fetch procedure steps', 500);
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId } = await params;
        const procedureId = Number.parseInt(slugOrId, 10);

        const { rows: procRows } = await query('SELECT id, name FROM procedures WHERE id = $1', [procedureId]);
        if (!procRows[0]) {
            return error('Procedure not found', 404);
        }

        const contentType = request.headers.get('content-type') ?? '';
        let title: string | null = null;
        let instructions: string | null = null;
        let orderIndex: number | undefined;

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return Response.json(
                    { success: false, error: 'Direct step image upload not migrated yet.' },
                    { status: 501 }
                );
            }
            title = String(form.get('title') ?? '').trim() || null;
            instructions = String(form.get('instructions') ?? '').trim() || null;
            const oi = form.get('order_index');
            if (oi !== null) orderIndex = Number.parseInt(String(oi), 10);
        } else {
            const body = (await request.json()) as {
                title?: string;
                instructions?: string;
                order_index?: number;
            };
            title = body.title?.trim() || null;
            instructions = body.instructions?.trim() || null;
            orderIndex = body.order_index;
        }

        if (orderIndex === undefined) {
            const { rows: maxRows } = await query(
                'SELECT MAX(order_index) as max_order FROM procedure_steps WHERE procedure_id = $1',
                [procedureId]
            );
            orderIndex = ((maxRows[0]?.max_order as number) ?? -1) + 1;
        }

        const { rows: insertRows } = await query(
            `INSERT INTO procedure_steps (procedure_id, order_index, title, instructions)
             VALUES ($1, $2, $3, $4) RETURNING id`,
            [procedureId, orderIndex, title, instructions]
        );

        const { rows: newStepRows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1`,
            [insertRows[0].id]
        );

        return Response.json({ success: true, data: newStepRows[0] }, { status: 201 });
    } catch (e) {
        console.error('Error creating procedure step:', e);
        return error('Failed to create procedure step', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
