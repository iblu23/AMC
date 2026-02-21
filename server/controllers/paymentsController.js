import Stripe from 'stripe';
import db from '../config/database.js';

// Initialize Stripe — null if key is not configured (payment features disabled)
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
if (!STRIPE_SECRET_KEY) {
    console.warn('⚠️  STRIPE_SECRET_KEY not set. Payment features will return errors.');
}
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

/**
 * Handle successful payment
 */
async function handlePaymentSuccess(paymentIntent) {
    const client = await db.connect();
    try {
        await client.query('BEGIN');
        const bookingId = paymentIntent.metadata.booking_id;

        // Update booking
        await client.query(
            `
      UPDATE bookings SET 
        payment_status = 'paid', 
        status = 'confirmed',
        updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1
    `,
            [bookingId]
        );

        // Update payment record
        await client.query(
            `
      UPDATE payments SET 
        status = 'succeeded',
        stripe_charge_id = $1,
        payment_method = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_payment_intent_id = $3
    `,
            [
                paymentIntent.latest_charge,
                paymentIntent.payment_method_types?.[0] || 'card',
                paymentIntent.id,
            ]
        );

        await client.query('COMMIT');
        console.log(`Payment succeeded for booking ${bookingId}`);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error handling payment success:', error);
    } finally {
        client.release();
    }
}

/**
 * Handle failed payment
 */
async function handlePaymentFailure(paymentIntent) {
    try {
        const bookingId = paymentIntent.metadata.booking_id;

        await db.query(
            `
      UPDATE payments SET 
        status = 'failed',
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_payment_intent_id = $1
    `,
            [paymentIntent.id]
        );

        console.log(`Payment failed for booking ${bookingId}`);
    } catch (error) {
        console.error('Error handling payment failure:', error);
    }
}

/**
 * Handle refund
 */
async function handleRefund(charge) {
    const client = await db.connect();
    try {
        await client.query('BEGIN');
        await client.query(
            `
      UPDATE payments SET 
        refund_id = $1,
        refund_amount = $2,
        status = 'refunded',
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_charge_id = $3
    `,
            [charge.refunds?.data?.[0]?.id, charge.amount_refunded / 100, charge.id]
        );

        // Update booking payment status
        const { rows } = await client.query(
            'SELECT booking_id FROM payments WHERE stripe_charge_id = $1',
            [charge.id]
        );
        if (rows[0]) {
            await client.query(
                `
        UPDATE bookings SET 
          payment_status = 'refunded',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `,
                [rows[0].booking_id]
            );
        }

        await client.query('COMMIT');
        console.log(`Refund processed for charge ${charge.id}`);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error handling refund:', error);
    } finally {
        client.release();
    }
}

/**
 * Create payment intent for booking
 * POST /api/payments/create-intent
 */
export const createPaymentIntent = async (req, res) => {
    try {
        if (!stripe) {
            return res
                .status(503)
                .json({ success: false, error: 'Payment processing is not configured' });
        }

        const { booking_id } = req.body;

        if (!booking_id) {
            return res.status(400).json({ success: false, error: 'Booking ID is required' });
        }

        const { rows } = await db.query(
            `
      SELECT b.*, s.name as service_name 
      FROM bookings b 
      LEFT JOIN services s ON b.service_id = s.id 
      WHERE b.id = $1
    `,
            [booking_id]
        );
        const booking = rows[0];

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (booking.payment_status === 'paid') {
            return res.status(400).json({ success: false, error: 'Booking is already paid' });
        }

        if (booking.amount <= 0) {
            return res
                .status(400)
                .json({ success: false, error: 'Cannot create payment intent for a free booking' });
        }

        // Create Stripe payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(booking.amount * 100), // Convert to cents/grosze
            currency: 'pln',
            metadata: {
                booking_id: booking.id.toString(),
                booking_reference: booking.booking_reference,
                customer_email: booking.customer_email,
                service_name: booking.service_name,
            },
            receipt_email: booking.customer_email,
            description: `Booking ${booking.booking_reference} - ${booking.service_name}`,
        });

        // Update booking and create payment record in a transaction
        const client = await db.connect();
        try {
            await client.query('BEGIN');
            await client.query('UPDATE bookings SET payment_intent_id = $1 WHERE id = $2', [
                paymentIntent.id,
                booking_id,
            ]);
            await client.query(
                `
      INSERT INTO payments (booking_id, stripe_payment_intent_id, amount, currency, status)
      VALUES ($1, $2, $3, $4, $5)
    `,
                [booking_id, paymentIntent.id, booking.amount, 'pln', 'pending']
            );
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        res.json({
            success: true,
            data: {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
                amount: booking.amount,
                currency: 'pln',
            },
        });
    } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).json({ success: false, error: 'Failed to create payment intent' });
    }
};

/**
 * Stripe webhook handler
 * POST /api/payments/webhook
 */
export const handleWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        if (webhookSecret) {
            event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        } else {
            // For testing without webhook signature verification
            event = JSON.parse(req.body.toString());
        }
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
        case 'payment_intent.succeeded':
            await handlePaymentSuccess(event.data.object);
            break;
        case 'payment_intent.payment_failed':
            await handlePaymentFailure(event.data.object);
            break;
        case 'charge.refunded':
            await handleRefund(event.data.object);
            break;
        default:
            console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
};

/**
 * Confirm payment (called after Stripe.js confirms)
 * POST /api/payments/confirm
 */
export const confirmPayment = async (req, res) => {
    try {
        const { payment_intent_id } = req.body;

        if (!payment_intent_id) {
            return res.status(400).json({ success: false, error: 'Payment intent ID is required' });
        }

        // Verify payment with Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

        if (paymentIntent.status === 'succeeded') {
            await handlePaymentSuccess(paymentIntent);

            const { rows } = await db.query(
                `
        SELECT b.*, s.name as service_name 
        FROM bookings b 
        LEFT JOIN services s ON b.service_id = s.id 
        WHERE b.payment_intent_id = $1
      `,
                [payment_intent_id]
            );

            res.json({ success: true, data: rows[0], message: 'Payment confirmed successfully' });
        } else {
            res.status(400).json({
                success: false,
                error: `Payment status: ${paymentIntent.status}`,
            });
        }
    } catch (error) {
        console.error('Error confirming payment:', error);
        res.status(500).json({ success: false, error: 'Failed to confirm payment' });
    }
};

/**
 * Refund payment (admin only)
 * POST /api/payments/refund
 */
export const refundPayment = async (req, res) => {
    try {
        const { booking_id, amount } = req.body;

        const { rows } = await db.query(
            `
      SELECT * FROM payments WHERE booking_id = $1 AND status = 'succeeded'
    `,
            [booking_id]
        );

        if (!rows[0]) {
            return res
                .status(404)
                .json({ success: false, error: 'No successful payment found for this booking' });
        }

        const refundAmount = amount ? Math.round(amount * 100) : undefined;

        const refund = await stripe.refunds.create({
            payment_intent: rows[0].stripe_payment_intent_id,
            amount: refundAmount,
        });

        res.json({ success: true, data: { refund_id: refund.id, amount: refund.amount / 100 } });
    } catch (error) {
        console.error('Error processing refund:', error);
        res.status(500).json({ success: false, error: 'Failed to process refund' });
    }
};

/**
 * Get payment status for booking
 * GET /api/payments/:booking_id
 */
export const getPaymentStatus = async (req, res) => {
    try {
        const { rows } = await db.query(
            `
      SELECT * FROM payments WHERE booking_id = $1 ORDER BY created_at DESC LIMIT 1
    `,
            [req.params.booking_id]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Payment not found' });
        }

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching payment:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch payment' });
    }
};
