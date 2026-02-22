import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PUT(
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

        const { rows: existingRows } = await query(
            'SELECT * FROM gallery_section_photos WHERE id = $1 AND section_key = $2',
            [pid, sectionKey]
        );
        if (!existingRows[0]) {
            return error('Photo not found', 404);
        }
        const existing = existingRows[0] as Record<string, unknown>;

        const body = (await request.json()) as { alt_text?: string; order_index?: number };

        await query(
            'UPDATE gallery_section_photos SET alt_text = $1, order_index = $2 WHERE id = $3',
            [
                body.alt_text !== undefined ? body.alt_text : existing.alt_text,
                body.order_index !== undefined ? body.order_index : existing.order_index,
                pid,
            ]
        );

        const { rows } = await query('SELECT * FROM gallery_section_photos WHERE id = $1', [pid]);
        return success(rows[0]);
    } catch (e) {
        log.error('Error updating section photo', {
            route: '/api/gallery-sections/[sectionKey]/photos/[photoId]',
            error: e,
        });
        return error('Failed to update section photo', 500);
    }
}

export async function DELETE(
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

        const { rows } = await query(
            'SELECT * FROM gallery_section_photos WHERE id = $1 AND section_key = $2',
            [pid, sectionKey]
        );
        if (!rows[0]) {
            return error('Photo not found', 404);
        }

        await query('DELETE FROM gallery_section_photos WHERE id = $1', [pid]);

        await query(
            `WITH ordered AS (
                SELECT
                    id,
                    ROW_NUMBER() OVER (ORDER BY order_index ASC, created_at ASC) - 1 AS next_order
                FROM gallery_section_photos
                WHERE section_key = $1
            )
            UPDATE gallery_section_photos target
            SET order_index = ordered.next_order
            FROM ordered
            WHERE target.id = ordered.id`,
            [sectionKey]
        );

        return success({ message: 'Photo deleted successfully' });
    } catch (e) {
        log.error('Error deleting section photo', {
            route: '/api/gallery-sections/[sectionKey]/photos/[photoId]',
            error: e,
        });
        return error('Failed to delete section photo', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
