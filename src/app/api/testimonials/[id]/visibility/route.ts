import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const { rows } = await query<{ is_visible: number }>(
            'SELECT is_visible FROM testimonials WHERE id = $1',
            [tid]
        );
        if (!rows[0]) {
            return error('Not found', 404);
        }

        const newVal = rows[0].is_visible ? 0 : 1;
        const { rows: updated } = await query(
            'UPDATE testimonials SET is_visible = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [newVal, tid]
        );

        return success(updated[0]);
    } catch (e) {
        log.error('Error toggling testimonial visibility', {
            route: '/api/testimonials/[id]/visibility',
            error: e,
        });
        return error('Failed to toggle visibility', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
