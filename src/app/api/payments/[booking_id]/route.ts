import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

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
            return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching payment status:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch payment' }, { status: 500 });
    }
}
