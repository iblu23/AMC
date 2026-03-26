import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { founderPhotos, staff } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireFounderPhotosManage } from '../auth';
import { toFounderPhotoApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { safeErrorMessage } from '@/server/utils/safeError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteParams = { params: Promise<{ id: string }> };

async function GETHandler(_request: NextRequest, { params }: RouteParams) {
    try {
        const { id: idStr } = await params;
        const id = parseInt(idStr, 10);
        if (isNaN(id)) return error('Invalid id', 400);

        const rows = await db
            .select({
                photo: founderPhotos,
                staffName: staff.name,
                staffTitle: staff.title,
            })
            .from(founderPhotos)
            .leftJoin(staff, eq(founderPhotos.staffId, staff.id))
            .where(eq(founderPhotos.id, id))
            .limit(1);

        if (!rows[0]) return error('Founder photo not found', 404);

        return success({
            ...toFounderPhotoApiRow(rows[0].photo),
            staff_name: rows[0].staffName,
            staff_title: rows[0].staffTitle,
        });
    } catch (err) {
        log.error('Error fetching founder photo', {
            error: err,
            route: '/api/founder-photos/[id]',
        });
        return error('Failed to fetch founder photo', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/founder-photos/[id]' });

async function PUTHandler(request: NextRequest, { params }: RouteParams) {
    const auth = await requireFounderPhotosManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id: idStr } = await params;
        const id = parseInt(idStr, 10);
        if (isNaN(id)) return error('Invalid id', 400);

        const body = (await request.json()) as {
            staff_id?: number | null;
            display_name?: string | null;
            display_title?: string | null;
            alt_text?: string | null;
            caption?: string | null;
            is_featured?: number;
            is_active?: number;
            order_index?: number;
        };

        const existing = await db
            .select({ id: founderPhotos.id })
            .from(founderPhotos)
            .where(eq(founderPhotos.id, id))
            .limit(1);

        if (!existing[0]) return error('Founder photo not found', 404);

        if (body.staff_id !== undefined && body.staff_id !== null) {
            const staffExists = await db
                .select({ id: staff.id })
                .from(staff)
                .where(eq(staff.id, body.staff_id))
                .limit(1);
            if (!staffExists[0]) return error('Staff member not found', 404);
        }

        const updateData: Record<string, unknown> = { updatedAt: new Date() };
        if (body.staff_id !== undefined) updateData.staffId = body.staff_id;
        if (body.display_name !== undefined) updateData.displayName = body.display_name;
        if (body.display_title !== undefined) updateData.displayTitle = body.display_title;
        if (body.alt_text !== undefined) updateData.altText = body.alt_text;
        if (body.caption !== undefined) updateData.caption = body.caption;
        if (body.is_featured !== undefined) updateData.isFeatured = body.is_featured;
        if (body.is_active !== undefined) updateData.isActive = body.is_active;
        if (body.order_index !== undefined) updateData.orderIndex = body.order_index;

        const updated = await db
            .update(founderPhotos)
            .set(updateData)
            .where(eq(founderPhotos.id, id))
            .returning();

        return success(toFounderPhotoApiRow(updated[0]));
    } catch (err) {
        log.error('Error updating founder photo', {
            error: err,
            route: '/api/founder-photos/[id]',
            message: safeErrorMessage(err, 'Failed to update founder photo'),
        });
        return error('Failed to update founder photo', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/founder-photos/[id]' });

async function DELETEHandler(request: NextRequest, { params }: RouteParams) {
    const auth = await requireFounderPhotosManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id: idStr } = await params;
        const id = parseInt(idStr, 10);
        if (isNaN(id)) return error('Invalid id', 400);

        const existing = await db
            .select({ id: founderPhotos.id })
            .from(founderPhotos)
            .where(eq(founderPhotos.id, id))
            .limit(1);

        if (!existing[0]) return error('Founder photo not found', 404);

        await db.delete(founderPhotos).where(eq(founderPhotos.id, id));

        return success({ deleted: true });
    } catch (err) {
        log.error('Error deleting founder photo', {
            error: err,
            route: '/api/founder-photos/[id]',
            message: safeErrorMessage(err, 'Failed to delete founder photo'),
        });
        return error('Failed to delete founder photo', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/founder-photos/[id]' });
