import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');
    const excludeId = url.searchParams.get('exclude_id');

    if (!slug) {
        return NextResponse.json(
            { success: false, error: 'Missing slug parameter' },
            { status: 400 }
        );
    }

    const params: (string | number)[] = [slug];
    let sql = 'SELECT id, name FROM procedures WHERE slug = $1';

    if (excludeId) {
        sql += ' AND id != $2';
        params.push(Number(excludeId));
    }

    const { rows } = await query(sql, params);

    return NextResponse.json({
        success: true,
        data: {
            available: rows.length === 0,
            existing: rows.length > 0 ? { id: rows[0].id, name: rows[0].name } : null,
        },
    });
}
