import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query('SELECT * FROM section_backgrounds ORDER BY page_key ASC');
        return success(rows);
    } catch (e) {
        console.error('Error fetching section backgrounds:', e);
        return error('Failed to fetch section backgrounds', 500);
    }
}
