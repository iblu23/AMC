import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { gallerySectionPhotos } from '@/db/schema';
import { and, asc, desc, eq } from 'drizzle-orm';
import { toGalleryPhotoApiRow } from '../../../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string; photoId: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey, photoId } = await params;
        const pid = Number.parseInt(photoId, 10);

        if (!Number.isInteger(pid) || pid <= 0) {
            return error('Invalid photo id', 400);
        }

        const existingRows = await db
            .select()
            .from(gallerySectionPhotos)
            .where(
                and(
                    eq(gallerySectionPhotos.id, pid),
                    eq(gallerySectionPhotos.sectionKey, sectionKey)
                )
            )
            .limit(1);
        if (!existingRows[0]) {
            return error('Photo not found', 404);
        }
        const existing = existingRows[0];

        const body = (await request.json()) as { alt_text?: string; order_index?: number };

        const rows = await db
            .update(gallerySectionPhotos)
            .set({
                altText: body.alt_text !== undefined ? body.alt_text : existing.altText,
                orderIndex: body.order_index !== undefined ? body.order_index : existing.orderIndex,
            })
            .where(eq(gallerySectionPhotos.id, pid))
            .returning();

        return success(toGalleryPhotoApiRow(rows[0]));
    } catch (e) {
        log.error('Error updating section photo', {
            route: '/api/gallery-sections/[sectionKey]/photos/[photoId]',
            error: e,
        });
        return error('Failed to update section photo', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/gallery-sections/[sectionKey]/photos/[photoId]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string; photoId: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey, photoId } = await params;
        const pid = Number.parseInt(photoId, 10);

        if (!Number.isInteger(pid) || pid <= 0) {
            return error('Invalid photo id', 400);
        }

        const rows = await db
            .select()
            .from(gallerySectionPhotos)
            .where(
                and(
                    eq(gallerySectionPhotos.id, pid),
                    eq(gallerySectionPhotos.sectionKey, sectionKey)
                )
            )
            .limit(1);
        if (!rows[0]) {
            return error('Photo not found', 404);
        }

        await db.delete(gallerySectionPhotos).where(eq(gallerySectionPhotos.id, pid));

        const sectionPhotos = await db
            .select({ id: gallerySectionPhotos.id })
            .from(gallerySectionPhotos)
            .where(eq(gallerySectionPhotos.sectionKey, sectionKey))
            .orderBy(asc(gallerySectionPhotos.orderIndex), desc(gallerySectionPhotos.createdAt));

        for (const [index, photo] of sectionPhotos.entries()) {
            await db
                .update(gallerySectionPhotos)
                .set({ orderIndex: index })
                .where(eq(gallerySectionPhotos.id, photo.id));
        }

        return success({ message: 'Photo deleted successfully' });
    } catch (e) {
        log.error('Error deleting section photo', {
            route: '/api/gallery-sections/[sectionKey]/photos/[photoId]',
            error: e,
        });
        return error('Failed to delete section photo', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/gallery-sections/[sectionKey]/photos/[photoId]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
