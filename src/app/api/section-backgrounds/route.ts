import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query('SELECT * FROM section_backgrounds ORDER BY page_key ASC');
        return success(rows);
    } catch (e) {
        log.error('Error fetching section backgrounds', {
            route: '/api/section-backgrounds',
            error: e,
        });
        return error('Failed to fetch section backgrounds', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
