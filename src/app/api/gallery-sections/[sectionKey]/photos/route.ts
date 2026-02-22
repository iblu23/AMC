import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        const { rows: photos } = await query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC, created_at DESC',
            [sectionKey]
        );

        return success(photos);
    } catch (e) {
        console.error('Error fetching section photos:', e);
        return error('Failed to fetch section photos', 500);
    }
}
