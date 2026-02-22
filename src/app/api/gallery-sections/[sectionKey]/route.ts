import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireImagesManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        const { rows: sectionRows } = await query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        const { rows: photos } = await query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC, created_at DESC',
            [sectionKey]
        );

        return success({ ...sectionRows[0], photos });
    } catch (e) {
        log.error('Error fetching gallery section', {
            route: '/api/gallery-sections/[sectionKey]',
            error: e,
        });
        return error('Failed to fetch gallery section', 500);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey } = await params;

        const { rows: existingRows } = await query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        const existing = existingRows[0] as Record<string, unknown> | undefined;
        if (!existing) {
            return error('Section not found', 404);
        }

        const body = (await request.json()) as {
            title?: string;
            description?: string;
            is_active?: boolean;
        };

        await query(
            `UPDATE gallery_sections
             SET title = $1, description = $2, is_active = $3, updated_at = CURRENT_TIMESTAMP
             WHERE section_key = $4`,
            [
                body.title !== undefined ? body.title : existing.title,
                body.description !== undefined ? body.description : existing.description,
                body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
                sectionKey,
            ]
        );

        const { rows } = await query('SELECT * FROM gallery_sections WHERE section_key = $1', [
            sectionKey,
        ]);
        return success(rows[0]);
    } catch (e) {
        log.error('Error updating gallery section', {
            route: '/api/gallery-sections/[sectionKey]',
            error: e,
        });
        return error('Failed to update section', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
