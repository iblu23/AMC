import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';
import { PERMISSIONS, requirePermission } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.PAYMENTS_REFUND);
    if (!auth.allowed) return auth.response;

    try {
        if (!stripe) {
            return NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503 }
            );
        }

        const body = (await request.json()) as { booking_id?: number; amount?: number };
        if (!body.booking_id) {
            return NextResponse.json(
                { success: false, error: 'Booking ID is required' },
                { status: 400 }
            );
        }

        const { rows } = await query<{
            id: number;
            stripe_payment_intent_id: string;
            stripe_charge_id: string | null;
        }>('SELECT * FROM payments WHERE booking_id = $1 AND status = $2', [
            body.booking_id,
            'succeeded',
        ]);

        if (!rows[0]) {
            return NextResponse.json(
                { success: false, error: 'No successful payment found for this booking' },
                { status: 404 }
            );
        }

        const refundAmount = body.amount ? Math.round(body.amount * 100) : undefined;
        const refund = await stripe.refunds.create({
            payment_intent: rows[0].stripe_payment_intent_id,
            amount: refundAmount,
        });

        await query(
            `UPDATE payments
             SET refund_id = $1,
                 refund_amount = $2,
                 status = 'refunded',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3`,
            [refund.id, refund.amount / 100, rows[0].id]
        );

        await query(
            `UPDATE bookings
             SET payment_status = 'refunded', updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [body.booking_id]
        );

        return NextResponse.json({
            success: true,
            data: { refund_id: refund.id, amount: refund.amount / 100 },
        });
    } catch (error) {
        log.error('Error processing refund', {
            route: '/api/payments/refund',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to process refund' },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
