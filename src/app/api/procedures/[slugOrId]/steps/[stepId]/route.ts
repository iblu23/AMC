import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireServicesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId, stepId } = await params;
        const procedureId = Number.parseInt(slugOrId, 10);
        const sid = Number.parseInt(stepId, 10);

        const { rows: existingRows } = await query(
            'SELECT ps.* FROM procedure_steps ps WHERE ps.id = $1 AND ps.procedure_id = $2',
            [sid, procedureId]
        );
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return error('Step not found', 404);
        }

        const contentType = request.headers.get('content-type') ?? '';
        let body: Record<string, unknown> = {};

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                return Response.json(
                    { success: false, error: 'Direct step image upload not migrated yet.' },
                    { status: 501 }
                );
            }
            for (const [key, value] of form.entries()) {
                if (!(value instanceof File)) body[key] = value;
            }
        } else {
            body = (await request.json()) as Record<string, unknown>;
        }

        const title = body.title !== undefined ? (String(body.title).trim() || null) : existing.title;
        const instructions = body.instructions !== undefined ? (String(body.instructions).trim() || null) : existing.instructions;
        const orderIndex = body.order_index !== undefined ? Number(body.order_index) : existing.order_index;

        let imageId = existing.image_id;
        if (body.remove_image === 'true' || body.remove_image === true) {
            imageId = null;
        }

        await query(
            `UPDATE procedure_steps
             SET title = $1, instructions = $2, order_index = $3, image_id = $4, updated_at = CURRENT_TIMESTAMP
             WHERE id = $5`,
            [title, instructions, orderIndex, imageId, sid]
        );

        const { rows } = await query(
            `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1`,
            [sid]
        );

        return success(rows[0]);
    } catch (e) {
        console.error('Error updating procedure step:', e);
        return error('Failed to update procedure step', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slugOrId, stepId } = await params;
        const procedureId = Number.parseInt(slugOrId, 10);
        const sid = Number.parseInt(stepId, 10);

        const { rows: existingRows } = await query(
            `SELECT ps.*, i.filename as image_filename
             FROM procedure_steps ps
             LEFT JOIN images i ON ps.image_id = i.id
             WHERE ps.id = $1 AND ps.procedure_id = $2`,
            [sid, procedureId]
        );
        if (!existingRows[0]) {
            return error('Step not found', 404);
        }

        const existing = existingRows[0] as Record<string, unknown>;
        const keepInGallery = request.nextUrl.searchParams.get('keep_in_gallery') === 'true';

        if (existing.image_id && !keepInGallery) {
            await query('DELETE FROM images WHERE id = $1', [existing.image_id]);
        }

        await query('DELETE FROM procedure_steps WHERE id = $1', [sid]);

        await query(
            `UPDATE procedure_steps
             SET order_index = (
                 SELECT COUNT(*) FROM procedure_steps ps2
                 WHERE ps2.procedure_id = procedure_steps.procedure_id
                 AND ps2.order_index < procedure_steps.order_index
             )
             WHERE procedure_id = $1`,
            [procedureId]
        );

        return success({ message: 'Step deleted successfully' });
    } catch (e) {
        console.error('Error deleting procedure step:', e);
        return error('Failed to delete procedure step', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
