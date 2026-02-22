import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
    try {
        const { rows } = await query(`
            SELECT gs.*,
                (SELECT COUNT(*) FROM gallery_section_photos gsp WHERE gsp.section_key = gs.section_key) as photo_count
            FROM gallery_sections gs
            ORDER BY gs.order_index ASC
        `);

        return success(rows);
    } catch (_err) {
        console.error('Error fetching gallery sections:', _err);
        return error('Failed to fetch gallery sections', 500);
    }
}
