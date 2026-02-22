import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query(`
            SELECT category, subcategory, COUNT(*) as count
            FROM procedures
            WHERE is_active = 1 AND category IS NOT NULL
            GROUP BY category, subcategory
            ORDER BY category, subcategory
        `);
        return success(rows);
    } catch (e) {
        console.error('Error fetching procedure categories:', e);
        return error('Failed to fetch categories', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
