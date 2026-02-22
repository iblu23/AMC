import { query, success, error } from '@/lib/db';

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
