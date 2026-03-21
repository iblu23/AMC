import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { gallerySectionPhotos, gallerySections } from '@/db/schema';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { toGalleryPhotoApiRow } from '../../_lib';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const sectionKeysParam = searchParams.get('sections');

        let sectionKeys: string[] | undefined;
        if (sectionKeysParam) {
            sectionKeys = sectionKeysParam
                .split(',')
                .map((key) => key.trim())
                .filter((key) => key.length > 0);
        }

        const whereClause =
            sectionKeys && sectionKeys.length > 0
                ? and(
                      eq(gallerySections.isActive, 1),
                      inArray(gallerySections.sectionKey, sectionKeys)
                  )
                : eq(gallerySections.isActive, 1);

        const rows = await db
            .select({
                photo: gallerySectionPhotos,
            })
            .from(gallerySectionPhotos)
            .innerJoin(
                gallerySections,
                eq(gallerySections.sectionKey, gallerySectionPhotos.sectionKey)
            )
            .where(whereClause)
            .orderBy(
                asc(gallerySections.orderIndex),
                asc(gallerySectionPhotos.orderIndex),
                desc(gallerySectionPhotos.createdAt)
            );

        return success(rows.map((row) => toGalleryPhotoApiRow(row.photo)));
    } catch (e) {
        log.error('Error fetching all gallery photos', {
            route: '/api/gallery-sections/photos/all',
            error: e,
        });
        return error('Failed to fetch gallery photos', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
