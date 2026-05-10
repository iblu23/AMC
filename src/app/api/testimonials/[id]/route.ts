import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { db, success, error } from '@/db/drizzle';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { contentTranslations, testimonials } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { toTestimonialApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const rows = await db
            .select()
            .from(testimonials)
            .where(eq(testimonials.id, Number.parseInt(id, 10)))
            .limit(1);
        const row = rows[0] ?? null;
        if (!row) {
            return error('Not found', 404);
        }
        return success(toTestimonialApiRow(row));
    } catch (e) {
        log.error('Error fetching testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to fetch testimonial', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/testimonials/[id]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const existingRows = await db
            .select()
            .from(testimonials)
            .where(eq(testimonials.id, tid))
            .limit(1);
        const cur = existingRows[0] ?? null;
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
        const externalId = body.external_id !== undefined ? body.external_id : cur.externalId;
        const procedureName =
            body.procedure_name !== undefined ? body.procedure_name : cur.procedureName;
        const doctorName = body.doctor_name !== undefined ? body.doctor_name : cur.doctorName;
        const isVisible = body.is_visible !== undefined ? (body.is_visible ? 1 : 0) : cur.isVisible;
        const orderIndex =
            body.order_index !== undefined ? Number(body.order_index) : cur.orderIndex;
        const reviewDate =
            body.review_date !== undefined
                ? body.review_date
                    ? new Date(String(body.review_date))
                    : null
                : cur.reviewDate;

        const updatedRows = await db
            .update(testimonials)
            .set({
                author: String(author),
                content: String(content),
                rating: Number(rating),
                source: String(source),
                externalId: externalId ? String(externalId) : null,
                procedureName: procedureName ? String(procedureName) : null,
                isVisible: Number(isVisible),
                orderIndex: Number(orderIndex),
                reviewDate:
                    reviewDate instanceof Date
                        ? reviewDate.toISOString()
                        : reviewDate
                          ? String(reviewDate)
                          : null,
                doctorName: doctorName ? String(doctorName) : null,
                updatedAt: new Date(),
            })
            .where(eq(testimonials.id, tid))
            .returning();

        revalidateTag('testimonials-public', { expire: 0 });

        return success(updatedRows[0] ? toTestimonialApiRow(updatedRows[0]) : null);
    } catch (e) {
        log.error('Error updating testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to update testimonial', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/testimonials/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const existingRows = await db
            .select({ id: testimonials.id })
            .from(testimonials)
            .where(eq(testimonials.id, tid))
            .limit(1);
        const existing = existingRows[0] ?? null;
        if (!existing) {
            return error('Not found', 404);
        }

        await db
            .delete(contentTranslations)
            .where(
                and(
                    eq(contentTranslations.entityType, 'testimonials'),
                    eq(contentTranslations.entityId, tid)
                )
            );
        await db.delete(testimonials).where(eq(testimonials.id, tid));

        revalidateTag('testimonials-public', { expire: 0 });

        return success({ message: 'Testimonial deleted' });
    } catch (e) {
        log.error('Error deleting testimonial', { error: e, route: '/api/testimonials/[id]' });
        return error('Failed to delete testimonial', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/testimonials/[id]' });

export const POST = methodNotAllowed('POST');
