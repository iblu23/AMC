import { query, success, error } from '@/lib/db';

export async function GET() {
    try {
        const { rows } = await query(`
            SELECT gs.*,
                (SELECT COUNT(*) FROM gallery_section_photos gsp WHERE gsp.section_key = gs.section_key) as photo_count
            FROM gallery_sections gs
            ORDER BY gs.order_index ASC
        `);

        return success(rows);
    } catch (e) {
        console.error('Error fetching gallery sections:', e);
        return error('Failed to fetch gallery sections', 500);
    }
}
