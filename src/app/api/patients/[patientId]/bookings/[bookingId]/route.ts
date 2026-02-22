import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: { patientId: string; bookingId: string } }
) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { status?: string; notes?: string };

        const { rows: existingRows } = await query(
            'SELECT * FROM patient_bookings WHERE id = $1 AND patient_id = $2',
            [params.bookingId, params.patientId]
        );
        const existing = existingRows[0];

        if (!existing) {
            return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
        }

        await query(
            `UPDATE patient_bookings
             SET status = $1,
                 notes = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3`,
            [body.status ?? existing.status, body.notes ?? existing.notes, params.bookingId]
        );

        const { rows } = await query('SELECT * FROM patient_bookings WHERE id = $1', [params.bookingId]);
        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating patient booking:', error);
        return NextResponse.json({ success: false, error: 'Failed to update booking' }, { status: 500 });
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
