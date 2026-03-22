import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { ids: number[] };

        if (!Array.isArray(body.ids) || body.ids.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No image IDs provided' },
                { status: 400 }
            );
        }

        const ids = body.ids.filter(
            (id) => typeof id === 'number' && Number.isInteger(id) && id > 0
        );

        if (ids.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid image IDs' },
                { status: 400 }
            );
        }

        const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
        await query(`DELETE FROM images WHERE id IN (${placeholders})`, ids);

        log.info('Bulk deleted images', {
            route: '/api/images/bulk-delete',
            count: ids.length,
            ids: ids,
        });

        return NextResponse.json({
            success: true,
            message: `Deleted ${ids.length} images`,
            deletedCount: ids.length,
        });
    } catch (e) {
        log.error('Error bulk deleting images', {
            route: '/api/images/bulk-delete',
            error: e,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete images' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/images/bulk-delete' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
