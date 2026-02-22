import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_EDIT);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const { status } = body as { status?: string };

        if (!status || !VALID_STATUSES.includes(status)) {
            return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400 });
        }

        const { rows: existing } = await query('SELECT id FROM bookings WHERE id = $1', [
            params.id,
        ]);
        if (!existing[0]) {
            return NextResponse.json(
                { success: false, error: 'Booking not found' },
                { status: 404 }
            );
        }

        await query(
            'UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [status, params.id]
        );

        const { rows } = await query('SELECT * FROM bookings WHERE id = $1', [params.id]);
        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        log.error('Error updating booking status', {
            route: '/api/bookings/[id]/status',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to update booking status' },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
