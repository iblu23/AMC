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

        for (let index = 0; index < body.photo_ids.length; index++) {
            await query(
                'UPDATE gallery_section_photos SET order_index = $1 WHERE id = $2 AND section_key = $3',
                [index, body.photo_ids[index], sectionKey]
            );
        }

        const { rows: photos } = await query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC',
            [sectionKey]
        );

        return success(photos);
    } catch (e) {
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
