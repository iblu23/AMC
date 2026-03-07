import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { createPaymentIntentSchema } from '../validation';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;
const MAX_PAYMENT_AMOUNT_MINOR = 20_000_000;
const REUSABLE_PAYMENT_INTENT_STATUSES = new Set<Stripe.PaymentIntent.Status>([
    'requires_payment_method',
    'requires_confirmation',
    'requires_action',
    'processing',
]);

function stripControlCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            const code = character.charCodeAt(0);
            return code >= 32 && code !== 127;
        })
        .join('');
}

function sanitizeMetadataValue(value: string | null | undefined, maxLength = 200): string {
    return stripControlCharacters(String(value ?? ''))
        .trim()
        .slice(0, maxLength);
}

function isValidReceiptEmail(value: string | null | undefined): value is string {
    return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

async function upsertPendingPaymentRecord(input: {
    bookingId: number;
    paymentIntentId: string;
    amount: number;
    currency: string;
}) {
    const { rows: existingRows } = await query<{ id: number }>(
        `SELECT id
         FROM payments
         WHERE booking_id = $1 AND status = 'pending'
         ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id DESC
         LIMIT 1`,
        [input.bookingId]
    );

    const existingPayment = existingRows[0];
    if (existingPayment) {
        await query(
            `UPDATE payments
             SET stripe_payment_intent_id = $1,
                 amount = $2,
                 currency = $3,
                 status = 'pending',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4`,
            [input.paymentIntentId, input.amount, input.currency, existingPayment.id]
        );
        return;
    }

    await query(
        `INSERT INTO payments (booking_id, stripe_payment_intent_id, amount, currency, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [input.bookingId, input.paymentIntentId, input.amount, input.currency, 'pending']
    );
}

export async function createPaymentIntentHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
        if (!stripe) {
            return NextResponse.json(
                { success: false, error: 'Payment processing is not configured' },
                { status: 503 }
            );
        }

        const clientIp = getClientIp(request);
        const rateLimit = checkRateLimit({
            key: `payments:create-intent:${clientIp}`,
            limit: 15,
            windowMs: 60_000,
        });

        if (!rateLimit.allowed) {
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                {
                    status: 429,
                    headers: {
                        'x-request-id': requestId,
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                    },
                }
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
            status: string;
            booking_reference: string;
            customer_email: string;
            service_name: string | null;
            payment_intent_id: string | null;
        }>(
            `SELECT b.id, b.amount, b.payment_status, b.status, b.booking_reference, b.customer_email,
                    b.payment_intent_id, s.name AS service_name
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
        if (booking.status === 'cancelled') {
            return NextResponse.json(
                { success: false, error: 'Cannot create payment intent for a cancelled booking' },
                { status: 400 }
            );
        }
        if (booking.amount <= 0) {
            return NextResponse.json(
                { success: false, error: 'Cannot create payment intent for a free booking' },
                { status: 400 }
            );
        }

        const amountInMinorUnits = Math.round(booking.amount * 100);
        if (!Number.isSafeInteger(amountInMinorUnits) || amountInMinorUnits <= 0) {
            log.warn('Rejected payment intent creation with invalid booking amount', {
                route: '/api/payments/create-intent',
                requestId,
                bookingId,
                amount: booking.amount,
            });

            return NextResponse.json(
                { success: false, error: 'Invalid booking amount' },
                { status: 400, headers: { 'x-request-id': requestId } }
            );
        }

        if (amountInMinorUnits > MAX_PAYMENT_AMOUNT_MINOR) {
            log.warn('Rejected payment intent creation above configured amount ceiling', {
                route: '/api/payments/create-intent',
                requestId,
                bookingId,
                amount: booking.amount,
            });

            return NextResponse.json(
                { success: false, error: 'Booking amount exceeds payment limit' },
                { status: 400, headers: { 'x-request-id': requestId } }
            );
        }

        if (booking.payment_intent_id) {
            try {
                const existingPaymentIntent = await stripe.paymentIntents.retrieve(
                    booking.payment_intent_id
                );

                if (existingPaymentIntent.status === 'succeeded') {
                    return NextResponse.json(
                        { success: false, error: 'Booking is already paid' },
                        { status: 400, headers: { 'x-request-id': requestId } }
                    );
                }

                if (
                    REUSABLE_PAYMENT_INTENT_STATUSES.has(existingPaymentIntent.status) &&
                    existingPaymentIntent.client_secret &&
                    existingPaymentIntent.amount === amountInMinorUnits &&
                    existingPaymentIntent.currency === 'pln'
                ) {
                    await upsertPendingPaymentRecord({
                        bookingId,
                        paymentIntentId: existingPaymentIntent.id,
                        amount: booking.amount,
                        currency: 'pln',
                    });

                    return NextResponse.json(
                        {
                            success: true,
                            data: {
                                clientSecret: existingPaymentIntent.client_secret,
                                paymentIntentId: existingPaymentIntent.id,
                                amount: booking.amount,
                                currency: 'pln',
                            },
                        },
                        {
                            headers: {
                                'x-request-id': requestId,
                                'Cache-Control': 'no-store',
                            },
                        }
                    );
                }
            } catch (paymentIntentError) {
                log.warn('Failed to inspect existing payment intent before creating a new one', {
                    route: '/api/payments/create-intent',
                    requestId,
                    bookingId,
                    paymentIntentId: booking.payment_intent_id,
                    error: paymentIntentError,
                });
            }
        }

        const paymentIntent = await stripe.paymentIntents.create(
            {
                amount: amountInMinorUnits,
                currency: 'pln',
                metadata: {
                    booking_id: booking.id.toString(),
                    booking_reference: sanitizeMetadataValue(booking.booking_reference, 128),
                    service_name: sanitizeMetadataValue(booking.service_name, 128),
                },
                ...(isValidReceiptEmail(booking.customer_email)
                    ? { receipt_email: booking.customer_email }
                    : {}),
                description: sanitizeMetadataValue(
                    `Booking ${booking.booking_reference} - ${booking.service_name ?? 'Service'}`,
                    255
                ),
            },
            {
                idempotencyKey: `booking:${booking.id}:amount:${amountInMinorUnits}`,
            }
        );

        await query('UPDATE bookings SET payment_intent_id = $1 WHERE id = $2', [
            paymentIntent.id,
            bookingId,
        ]);
        await upsertPendingPaymentRecord({
            bookingId,
            paymentIntentId: paymentIntent.id,
            amount: booking.amount,
            currency: 'pln',
        });

        return NextResponse.json(
            {
                success: true,
                data: {
                    clientSecret: paymentIntent.client_secret,
                    paymentIntentId: paymentIntent.id,
                    amount: booking.amount,
                    currency: 'pln',
                },
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (error) {
        log.error('Failed to create payment intent', {
            route: '/api/payments/create-intent',
            requestId,
            error,
        });

        return NextResponse.json(
            { success: false, error: 'Failed to create payment intent' },
            { status: 500, headers: { 'x-request-id': requestId } }
        );
    }
}
