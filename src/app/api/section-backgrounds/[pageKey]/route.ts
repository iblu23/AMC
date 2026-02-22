import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        const { pageKey } = await params;

        const { rows } = await query(
            'SELECT * FROM section_backgrounds WHERE page_key = $1',
            [pageKey]
        );

        if (!rows[0]) {
            return success(null);
        }

        return success(rows[0]);
    } catch (e) {
        console.error('Error fetching section background:', e);
        return error('Failed to fetch section background', 500);
    }
}
