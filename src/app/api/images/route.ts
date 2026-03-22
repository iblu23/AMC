import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const category = searchParams.get('category');
        const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
        const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
        const offset = (page - 1) * limit;

        const params: unknown[] = [];
        let where = '';
        if (category) {
            params.push(category);
            where = 'WHERE category = $1';
        }

        const countResult = await query<{ count: string }>(
            `SELECT COUNT(*) AS count FROM images ${where}`,
            params
        );
        const total = parseInt(countResult.rows[0]?.count ?? '0', 10);

        const imageParams = [...params, limit, offset];
        const { rows } = await query(
            `SELECT * FROM images ${where} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            imageParams
        );

        return NextResponse.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (e) {
        log.error('Error fetching images', {
            route: '/api/images',
            error: e,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch images' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/images' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
