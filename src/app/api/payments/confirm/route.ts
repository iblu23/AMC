import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PUBLIC_SERVICE_UNAVAILABLE_MESSAGE } from '@/server/utils/safeError';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

export async function POST(request: NextRequest) {
    try {
        if (!stripe) {
            return NextResponse.json(
                { success: false, error: PUBLIC_SERVICE_UNAVAILABLE_MESSAGE },
                { status: 503 }
            );
        }

        const body = (await request.json()) as { payment_intent_id?: string };
        const paymentIntentId = body.payment_intent_id;

        if (!paymentIntentId) {
            return NextResponse.json(
                { success: false, error: 'Payment intent ID is required' },
                { status: 400 }
            );
        }

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status !== 'succeeded') {
            return NextResponse.json(
                { success: false, error: `Payment status: ${paymentIntent.status}` },
                { status: 400 }
            );
        }

        const bookingId = paymentIntent.metadata.booking_id;
        if (!bookingId) {
            return NextResponse.json(
                { success: false, error: 'Booking metadata missing on payment intent' },
                { status: 400 }
            );
        }

        await query(
            `UPDATE bookings
             SET payment_status = 'paid', status = 'confirmed', updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [bookingId]
        );

        await query(
            `UPDATE payments
             SET status = 'succeeded',
                 stripe_charge_id = $1,
                 payment_method = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE stripe_payment_intent_id = $3`,
            [
                paymentIntent.latest_charge,
                paymentIntent.payment_method_types?.[0] ?? 'card',
                paymentIntent.id,
            ]
        );

        const { rows } = await query(
            `SELECT b.*, s.name AS service_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             WHERE b.payment_intent_id = $1`,
            [paymentIntentId]
        );

        return NextResponse.json({
            success: true,
            data: rows[0],
            message: 'Payment confirmed successfully',
        });
    } catch (error) {
        log.error('Error confirming payment', {
            route: '/api/payments/confirm',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to confirm payment' },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
