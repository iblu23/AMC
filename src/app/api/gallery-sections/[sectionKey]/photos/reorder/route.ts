import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { gallerySectionPhotos, gallerySections } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';
import { toGalleryPhotoApiRow } from '../../../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PATCHHandler(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey } = await params;
        const body = (await request.json()) as { photo_ids?: number[] };

        if (!Array.isArray(body.photo_ids)) {
            return error('photo_ids must be an array', 400);
        }

        const normalizedIds = body.photo_ids
            .map((id) => Number.parseInt(String(id), 10))
            .filter((id) => Number.isInteger(id) && id > 0);

        if (normalizedIds.length !== body.photo_ids.length) {
            return error('photo_ids must contain only positive integers', 400);
        }

        if (new Set(normalizedIds).size !== normalizedIds.length) {
            return error('photo_ids must be unique', 400);
        }

        const sectionRows = await db
            .select({ sectionKey: gallerySections.sectionKey })
            .from(gallerySections)
            .where(eq(gallerySections.sectionKey, sectionKey))
            .limit(1);
        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        const existingPhotoRows = await db
            .select({ id: gallerySectionPhotos.id })
            .from(gallerySectionPhotos)
            .where(eq(gallerySectionPhotos.sectionKey, sectionKey));
        const existingIds = new Set(
            existingPhotoRows
                .map((row) => Number.parseInt(String(row.id), 10))
                .filter((id) => Number.isInteger(id) && id > 0)
        );

        if (existingIds.size !== normalizedIds.length) {
            return error('photo_ids must include all photos from the section', 400);
        }

        for (const id of normalizedIds) {
            if (!existingIds.has(id)) {
                return error('photo_ids contain photos outside this section', 400);
            }
        }

        await db.transaction(async (tx) => {
            for (const [index, id] of normalizedIds.entries()) {
                await tx
                    .update(gallerySectionPhotos)
                    .set({ orderIndex: index })
                    .where(eq(gallerySectionPhotos.id, id));
            }
        });

        const photos = await db
            .select()
            .from(gallerySectionPhotos)
            .where(eq(gallerySectionPhotos.sectionKey, sectionKey))
            .orderBy(asc(gallerySectionPhotos.orderIndex));

        return success(photos.map(toGalleryPhotoApiRow));
    } catch (e) {
        log.error('Error reordering section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos/reorder',
            error: e,
        });
        return error('Failed to reorder section photos', 500);
    }
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/gallery-sections/[sectionKey]/photos/reorder' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
