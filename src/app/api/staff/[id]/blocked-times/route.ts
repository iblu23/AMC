import { NextRequest } from 'next/server';
import { query, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const staffId = Number.parseInt(id, 10);

        const { rows: staffRows } = await query('SELECT id FROM staff WHERE id = $1', [staffId]);
        if (!staffRows[0]) {
            return error('Staff member not found', 404);
        }

        const body = (await request.json()) as {
            start_datetime?: string;
            end_datetime?: string;
            reason?: string;
        };

        if (!body.start_datetime || !body.end_datetime) {
            return error('Start and end datetime are required', 400);
        }

        if (new Date(body.end_datetime) <= new Date(body.start_datetime)) {
            return error('End datetime must be after start datetime', 400);
        }

        const { rows } = await query(
            `INSERT INTO staff_blocked_times (staff_id, start_datetime, end_datetime, reason)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [staffId, body.start_datetime, body.end_datetime, body.reason || null]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        console.error('Error adding blocked time:', e);
        return error('Failed to add blocked time', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
