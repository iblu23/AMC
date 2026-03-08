import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        // Check database connection first
        try {
            await query('SELECT 1');
        } catch (dbError) {
            log.error('Database connection check failed', {
                route: '/api/gallery-sections/photos/all',
                error: dbError,
            });
            return error('Database temporarily unavailable', 503);
        }

        const { searchParams } = new URL(request.url);
        const sectionKeysParam = searchParams.get('sections');

        let sectionKeys: string[] | undefined;
        if (sectionKeysParam) {
            sectionKeys = sectionKeysParam
                .split(',')
                .map((key) => key.trim())
                .filter((key) => key.length > 0);
        }

        // Build the query based on whether section keys are provided
        let sql: string;
        let params: string[];

        if (sectionKeys && sectionKeys.length > 0) {
            // Filter by specific section keys
            const placeholders = sectionKeys.map((_, i) => `$${i + 1}`).join(', ');
            sql = `
                SELECT gsp.*
                FROM gallery_section_photos gsp
                JOIN gallery_sections gs ON gs.section_key = gsp.section_key
                WHERE gs.is_active = 1 AND gs.section_key IN (${placeholders})
                ORDER BY gs.order_index ASC, gsp.order_index ASC, gsp.created_at DESC
            `;
            params = sectionKeys;
        } else {
            // Return all active sections (original behavior)
            sql = `
                SELECT gsp.*
                FROM gallery_section_photos gsp
                JOIN gallery_sections gs ON gs.section_key = gsp.section_key
                WHERE gs.is_active = 1
                ORDER BY gs.order_index ASC, gsp.order_index ASC, gsp.created_at DESC
            `;
            params = [];
        }

        const { rows } = await query(sql, params);

        return success(rows);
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
