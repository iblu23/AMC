import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: { booking_id: string } }) {
    try {
        const { rows } = await query(
            `SELECT * FROM payments
             WHERE booking_id = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [params.booking_id]
        );

        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'Payment not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        log.error('Error fetching payment status', {
            route: '/api/payments/[booking_id]',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch payment' },
            { status: 500 }
        );
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
