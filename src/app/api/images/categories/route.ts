import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query(`
            SELECT category, COUNT(*) as count
            FROM images
            WHERE category IS NOT NULL
            GROUP BY category
            ORDER BY category
        `);
        return success(rows);
    } catch (e) {
        log.error('Error fetching image categories', {
            route: '/api/images/categories',
            error: e,
        });
        return error('Failed to fetch image categories', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
