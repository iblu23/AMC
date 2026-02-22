import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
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

        const { rows: sectionRows } = await query(
            'SELECT section_key FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        const { rows: existingPhotoRows } = await query(
            'SELECT id FROM gallery_section_photos WHERE section_key = $1',
            [sectionKey]
        );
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

        await query('BEGIN');

        await query(
            `WITH requested_order AS (
                SELECT *
                FROM unnest($1::int[]) WITH ORDINALITY AS r(id, position)
            )
            UPDATE gallery_section_photos gsp
            SET order_index = requested_order.position - 1
            FROM requested_order
            WHERE gsp.section_key = $2
              AND gsp.id = requested_order.id`,
            [normalizedIds, sectionKey]
        );

        await query('COMMIT');

        const { rows: photos } = await query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC',
            [sectionKey]
        );

        return success(photos);
    } catch (e) {
        try {
            await query('ROLLBACK');
        } catch {
            // no-op: rollback best-effort
        }
        log.error('Error reordering section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos/reorder',
            error: e,
        });
        return error('Failed to reorder section photos', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
