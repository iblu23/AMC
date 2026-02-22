import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        const { pageKey } = await params;

        const { rows } = await query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);

        if (!rows[0]) {
            return success(null);
        }

        return success(rows[0]);
    } catch (e) {
        log.error('Error fetching section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        return error('Failed to fetch section background', 500);
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { pageKey } = await params;
        const form = await request.formData();
        const uploadedImage = form.get('image');

        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            return Response.json(
                {
                    success: false,
                    error: 'Direct section-background image upload not migrated yet. Upload image first via /api/images and pass the URL.',
                },
                { status: 501 }
            );
        }

        const url = String(form.get('url') ?? form.get('image_url') ?? '').trim();
        const filename = String(form.get('filename') ?? '').trim() || 'background';
        const originalName = String(form.get('original_name') ?? '').trim() || filename;

        if (!url) {
            return error('url or image_url is required', 400);
        }

        const { rows: existingRows } = await query(
            'SELECT id FROM section_backgrounds WHERE page_key = $1',
            [pageKey]
        );

        if (existingRows[0]) {
            await query(
                `UPDATE section_backgrounds
                 SET filename = $1, original_name = $2, url = $3, updated_at = CURRENT_TIMESTAMP
                 WHERE page_key = $4`,
                [filename, originalName, url, pageKey]
            );
        } else {
            await query(
                `INSERT INTO section_backgrounds (page_key, filename, original_name, url, size, mime_type)
                 VALUES ($1, $2, $3, $4, 0, 'image/jpeg')`,
                [pageKey, filename, originalName, url]
            );
        }

        const { rows } = await query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);
        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        log.error('Error uploading section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        return error('Failed to upload section background', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { pageKey } = await params;

        const { rows } = await query('SELECT id FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);
        if (!rows[0]) {
            return error('Background not found', 404);
        }

        await query('DELETE FROM section_backgrounds WHERE page_key = $1', [pageKey]);
        return success({ message: 'Background deleted successfully' });
    } catch (e) {
        log.error('Error deleting section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        return error('Failed to delete section background', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
