import { log } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
    try {
        const ref = params.id;
        const { rows } = await query(
            `SELECT b.*, s.name AS service_name, st.name AS staff_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             LEFT JOIN staff st ON b.staff_id = st.id
             WHERE b.booking_reference = $1 OR b.id = $2`,
            [ref, isNaN(Number(ref)) ? -1 : Number(ref)]
        );

        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Booking not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        log.error('Error fetching booking', { error, route: '/api/bookings/[id]' });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch booking' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
    try {
        const body = request.headers.get('content-type')?.includes('application/json')
            ? await request.json().catch(() => ({}))
            : {};
        const email = (body as { email?: string }).email;

        const { rows } = await query(
            'SELECT * FROM bookings WHERE id = $1 OR booking_reference = $1',
            [params.id]
        );
        const existing = rows[0];

        if (!existing) {
            return NextResponse.json(
                { success: false, error: 'Booking not found' },
                { status: 404 }
            );
        }

        if (email && existing.customer_email !== email) {
            return NextResponse.json(
                { success: false, error: 'Email does not match booking' },
                { status: 403 }
            );
        }

        await query(
            'UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            ['cancelled', existing.id]
        );

        return NextResponse.json({ success: true, message: 'Booking cancelled successfully' });
    } catch (error) {
        log.error('Error cancelling booking', { error, route: '/api/bookings/[id]' });
        return NextResponse.json(
            { success: false, error: 'Failed to cancel booking' },
            { status: 500 }
        );
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
