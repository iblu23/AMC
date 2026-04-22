import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const url = new URL(request.url);
    const slug = url.searchParams.get('slug')?.trim();
    const type = url.searchParams.get('type') || 'procedure';
    const excludeId = url.searchParams.get('exclude_id');

    if (!slug) {
        return NextResponse.json(
            { success: false, error: 'Missing slug parameter' },
            { status: 400 }
        );
    }

    const allowedTypes = ['procedure', 'staff', 'service', 'news'] as const;
    if (!allowedTypes.includes(type as (typeof allowedTypes)[number])) {
        return NextResponse.json(
            { success: false, error: 'Invalid type parameter' },
            { status: 400 }
        );
    }

    const tableMap: Record<string, string> = {
        procedure: 'procedures',
        staff: 'staff',
        service: 'services',
        news: 'news',
    };

    const table = tableMap[type];

    try {
        let sql = `SELECT id FROM ${table} WHERE slug = $1`;
        const params: (string | number)[] = [slug];

        if (excludeId) {
            sql += ' AND id != $2';
            params.push(Number(excludeId));
        }

        sql += ' LIMIT 1';

        const { rows } = await query(sql, params);
        const available = rows.length === 0;

        return NextResponse.json({
            success: true,
            data: { available, slug, type },
        });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Failed to check slug availability' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/admin/check-slug' });
