import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { gallerySectionPhotos, gallerySections } from '@/db/schema';
import { and, asc, desc, eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { toGalleryPhotoApiRow, toGallerySectionApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        const sectionRows = await db
            .select()
            .from(gallerySections)
            .where(eq(gallerySections.sectionKey, sectionKey))
            .limit(1);

        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        const photos = await db
            .select()
            .from(gallerySectionPhotos)
            .where(eq(gallerySectionPhotos.sectionKey, sectionKey))
            .orderBy(asc(gallerySectionPhotos.orderIndex), desc(gallerySectionPhotos.createdAt));

        return success({
            ...toGallerySectionApiRow(sectionRows[0]),
            photos: photos.map(toGalleryPhotoApiRow),
        });
    } catch (e) {
        log.error('Error fetching gallery section', {
            route: '/api/gallery-sections/[sectionKey]',
            error: e,
        });
        return error('Failed to fetch gallery section', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/gallery-sections/[sectionKey]' });

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey } = await params;

        const existingRows = await db
            .select()
            .from(gallerySections)
            .where(eq(gallerySections.sectionKey, sectionKey))
            .limit(1);
        const existing = existingRows[0];
        if (!existing) {
            return error('Section not found', 404);
        }

        const body = (await request.json()) as {
            title?: string;
            description?: string;
            is_active?: boolean;
        };

        const updatedRows = await db
            .update(gallerySections)
            .set({
                title: body.title !== undefined ? body.title : existing.title,
                description:
                    body.description !== undefined ? body.description : existing.description,
                isActive:
                    body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.isActive,
                updatedAt: new Date(),
            })
            .where(and(eq(gallerySections.sectionKey, sectionKey)))
            .returning();

        return success(toGallerySectionApiRow(updatedRows[0]));
    } catch (e) {
        log.error('Error updating gallery section', {
            route: '/api/gallery-sections/[sectionKey]',
            error: e,
        });
        return error('Failed to update section', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/gallery-sections/[sectionKey]' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
