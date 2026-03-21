import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { rows } = await query('SELECT * FROM testimonials WHERE id = $1', [id]);
        if (!rows[0]) {
            return error('Not found', 404);
        }
        return success(rows[0]);
    } catch (e) {
        log.error('Error fetching testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to fetch testimonial', 500);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const { rows: existingRows } = await query('SELECT * FROM testimonials WHERE id = $1', [
            tid,
        ]);
        const cur = existingRows[0] as Record<string, unknown> | undefined;
        if (!cur) {
            return error('Not found', 404);
        }

        const body = (await request.json()) as Record<string, unknown>;

        const author = body.author !== undefined ? String(body.author) : cur.author;
        const content = body.content !== undefined ? String(body.content) : cur.content;
        const rating =
            body.rating !== undefined
                ? Math.min(5, Math.max(1, Number.parseInt(String(body.rating), 10) || 5))
                : cur.rating;
        const source = body.source !== undefined ? String(body.source) : cur.source;
        const externalId = body.external_id !== undefined ? body.external_id : cur.external_id;
        const procedureName =
            body.procedure_name !== undefined ? body.procedure_name : cur.procedure_name;
        const doctorName = body.doctor_name !== undefined ? body.doctor_name : cur.doctor_name;
        const isVisible =
            body.is_visible !== undefined ? (body.is_visible ? 1 : 0) : cur.is_visible;
        const orderIndex =
            body.order_index !== undefined ? Number(body.order_index) : cur.order_index;
        const reviewDate =
            body.review_date !== undefined
                ? body.review_date
                    ? new Date(String(body.review_date))
                    : null
                : cur.review_date;

        const { rows } = await query(
            `UPDATE testimonials
             SET author = $1, content = $2, rating = $3, source = $4,
                 external_id = $5, procedure_name = $6, is_visible = $7,
                 order_index = $8, review_date = $9, doctor_name = $10,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $11
             RETURNING *`,
            [
                author,
                content,
                rating,
                source,
                externalId,
                procedureName,
                isVisible,
                orderIndex,
                reviewDate,
                doctorName,
                tid,
            ]
        );

        return success(rows[0]);
    } catch (e) {
        log.error('Error updating testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to update testimonial', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const { rows } = await query('SELECT id FROM testimonials WHERE id = $1', [tid]);
        if (!rows[0]) {
            return error('Not found', 404);
        }

        await query(
            "DELETE FROM content_translations WHERE entity_type = 'testimonials' AND entity_id = $1",
            [tid]
        );
        await query('DELETE FROM testimonials WHERE id = $1', [tid]);

        return success({ message: 'Testimonial deleted' });
    } catch (e) {
        log.error('Error deleting testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to delete testimonial', 500);
    }
}

export const POST = methodNotAllowed('POST');
