import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const imageId = Number.parseInt(id, 10);

        if (!Number.isInteger(imageId) || imageId <= 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid image id' },
                { status: 400 }
            );
        }

        const { rows: existingRows } = await query('SELECT * FROM images WHERE id = $1', [imageId]);
        if (!existingRows[0]) {
            return NextResponse.json({ success: false, error: 'Image not found' }, { status: 404 });
        }

        const body = (await request.json()) as { alt_text?: string; category?: string };

        const existing = existingRows[0] as Record<string, unknown>;
        await query('UPDATE images SET alt_text = $1, category = $2 WHERE id = $3', [
            body.alt_text !== undefined ? body.alt_text : existing.alt_text,
            body.category !== undefined ? body.category : existing.category,
            imageId,
        ]);

        const { rows } = await query('SELECT * FROM images WHERE id = $1', [imageId]);
        return NextResponse.json({ success: true, data: rows[0] });
    } catch (e) {
        log.error('Error updating image', {
            route: '/api/images/[id]',
            error: e,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to update image' },
            { status: 500 }
        );
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/images/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const imageId = Number.parseInt(id, 10);

        if (!Number.isInteger(imageId) || imageId <= 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid image id' },
                { status: 400 }
            );
        }

        const { rows } = await query('SELECT id FROM images WHERE id = $1', [imageId]);
        if (!rows[0]) {
            return NextResponse.json({ success: false, error: 'Image not found' }, { status: 404 });
        }

        await query('DELETE FROM images WHERE id = $1', [imageId]);
        return NextResponse.json({ success: true, message: 'Image deleted successfully' });
    } catch (e) {
        log.error('Error deleting image', {
            route: '/api/images/[id]',
            error: e,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete image' },
            { status: 500 }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/images/[id]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
