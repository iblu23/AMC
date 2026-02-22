import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query(
            `SELECT * FROM staff
             WHERE is_active = 1 AND consultation_status = 'available'
             ORDER BY order_index ASC, name ASC`
        );
        return success(rows);
    } catch (e) {
        console.error('Error fetching available staff:', e);
        return error('Failed to fetch available staff', 500);
    }
}
