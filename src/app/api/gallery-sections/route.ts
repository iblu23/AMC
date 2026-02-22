import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { requireImagesManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
    try {
        // Check database connection first
        try {
            await query('SELECT 1');
        } catch (dbError) {
            log.error('Database connection check failed', {
                error: dbError,
                route: '/api/gallery-sections',
            });
            return error('Database temporarily unavailable', 503);
        }

        const { rows } = await query(`
            SELECT gs.*,
                (SELECT COUNT(*) FROM gallery_section_photos gsp WHERE gsp.section_key = gs.section_key) as photo_count
            FROM gallery_sections gs
            ORDER BY gs.order_index ASC
        `);

        return success(rows);
    } catch (err) {
        log.error('Error fetching gallery sections', {
            error: err,
            route: '/api/gallery-sections',
        });
        return error('Failed to fetch gallery sections', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            section_key?: string;
            title?: string;
            description?: string;
            order_index?: number;
        };

        const sectionKey = String(body.section_key ?? '').trim();
        const title = String(body.title ?? '').trim();

        if (!sectionKey || !title) {
            return error('section_key and title are required', 400);
        }

        const { rows: existingRows } = await query(
            'SELECT id FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (existingRows[0]) {
            return Response.json(
                { success: false, error: 'Section already exists' },
                { status: 409 }
            );
        }

        const { rows } = await query(
            `INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
             VALUES ($1, $2, $3, $4, 1) RETURNING *`,
            [sectionKey, title, body.description || null, body.order_index ?? 0]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        log.error('Error creating gallery section', { error: e, route: '/api/gallery-sections' });
        return error('Failed to create section', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
