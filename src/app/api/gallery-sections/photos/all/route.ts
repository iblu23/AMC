import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET() {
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

        const { rows } = await query(`
            SELECT gsp.*
            FROM gallery_section_photos gsp
            JOIN gallery_sections gs ON gs.section_key = gsp.section_key
            WHERE gs.is_active = 1
            ORDER BY gs.order_index ASC, gsp.order_index ASC, gsp.created_at DESC
        `);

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
