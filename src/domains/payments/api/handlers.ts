import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { createPaymentIntentSchema } from '../validation';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

export async function createPaymentIntentHandler(request: NextRequest) {
    try {
        if (!stripe) {
            return NextResponse.json(
                { success: false, error: 'Payment processing is not configured' },
                { status: 503 }
            );
        }

        const body = await request.json();
        const parsed = createPaymentIntentSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Booking ID is required' },
                { status: 400 }
            );
        }

        const bookingId = parsed.data.booking_id;
        const { rows } = await query<{
            id: number;
            amount: number;
            payment_status: string;
            booking_reference: string;
            customer_email: string;
            service_name: string | null;
        }>(
            `SELECT b.id, b.amount, b.payment_status, b.booking_reference, b.customer_email, s.name AS service_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             WHERE b.id = $1`,
            [bookingId]
        );
        const booking = rows[0];

        if (!booking) {
            return NextResponse.json(
                { success: false, error: 'Booking not found' },
                { status: 404 }
            );
        }
        if (booking.payment_status === 'paid') {
            return NextResponse.json(
                { success: false, error: 'Booking is already paid' },
                { status: 400 }
            );
        }
        if (booking.amount <= 0) {
            return NextResponse.json(
                { success: false, error: 'Cannot create payment intent for a free booking' },
                { status: 400 }
            );
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(booking.amount * 100),
            currency: 'pln',
            metadata: {
                booking_id: booking.id.toString(),
                booking_reference: booking.booking_reference,
                customer_email: booking.customer_email,
                service_name: booking.service_name ?? '',
            },
            receipt_email: booking.customer_email,
            description: `Booking ${booking.booking_reference} - ${booking.service_name ?? 'Service'}`,
        });

        await query('UPDATE bookings SET payment_intent_id = $1 WHERE id = $2', [
            paymentIntent.id,
            bookingId,
        ]);
        await query(
            `INSERT INTO payments (booking_id, stripe_payment_intent_id, amount, currency, status)
             VALUES ($1, $2, $3, $4, $5)`,
            [bookingId, paymentIntent.id, booking.amount, 'pln', 'pending']
        );

        return NextResponse.json({
            success: true,
            data: {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
                amount: booking.amount,
                currency: 'pln',
            },
        });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Failed to create payment intent' },
            { status: 500 }
        );
    }
}
