import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireSettingsAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { order?: Array<{ id: number; order_index: number }> };
        if (!Array.isArray(body.order)) {
            return NextResponse.json({ success: false, error: 'order array is required' }, { status: 400 });
        }

        for (const item of body.order) {
            await query('UPDATE specialties SET order_index = $1 WHERE id = $2', [item.order_index, item.id]);
        }

        const { rows } = await query('SELECT * FROM specialties ORDER BY order_index ASC');
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error reordering specialties:', error);
        return NextResponse.json({ success: false, error: 'Failed to reorder specialties' }, { status: 500 });
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
