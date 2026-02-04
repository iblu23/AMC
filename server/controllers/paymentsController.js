import Stripe from 'stripe';
import db from '../config/database.js';

// Initialize Stripe (will use test key if not configured)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

/**
 * Handle successful payment
 */
async function handlePaymentSuccess(paymentIntent) {
    try {
        const bookingId = paymentIntent.metadata.booking_id;

        // Update booking
        db.prepare(`
      UPDATE bookings SET 
        payment_status = 'paid', 
        status = 'confirmed',
        updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(bookingId);

        // Update payment record
        db.prepare(`
      UPDATE payments SET 
        status = 'succeeded',
        stripe_charge_id = ?,
        payment_method = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_payment_intent_id = ?
    `).run(
            paymentIntent.latest_charge,
            paymentIntent.payment_method_types?.[0] || 'card',
            paymentIntent.id
        );

        console.log(`Payment succeeded for booking ${bookingId}`);
    } catch (error) {
        console.error('Error handling payment success:', error);
    }
}

/**
 * Handle failed payment
 */
async function handlePaymentFailure(paymentIntent) {
    try {
        const bookingId = paymentIntent.metadata.booking_id;

        db.prepare(`
      UPDATE payments SET 
        status = 'failed',
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_payment_intent_id = ?
    `).run(paymentIntent.id);

        console.log(`Payment failed for booking ${bookingId}`);
    } catch (error) {
        console.error('Error handling payment failure:', error);
    }
}

/**
 * Handle refund
 */
async function handleRefund(charge) {
    try {
        db.prepare(`
      UPDATE payments SET 
        refund_id = ?,
        refund_amount = ?,
        status = 'refunded',
        updated_at = CURRENT_TIMESTAMP
      WHERE stripe_charge_id = ?
    `).run(charge.refunds?.data?.[0]?.id, charge.amount_refunded / 100, charge.id);

        // Update booking payment status
        const payment = db.prepare('SELECT booking_id FROM payments WHERE stripe_charge_id = ?').get(charge.id);
        if (payment) {
            db.prepare(`
        UPDATE bookings SET 
          payment_status = 'refunded',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(payment.booking_id);
        }

        console.log(`Refund processed for charge ${charge.id}`);
    } catch (error) {
        console.error('Error handling refund:', error);
    }
}

/**
 * Create payment intent for booking
 * POST /api/payments/create-intent
 */
export const createPaymentIntent = async (req, res) => {
    try {
        const { booking_id } = req.body;

        if (!booking_id) {
            return res.status(400).json({ success: false, error: 'Booking ID is required' });
        }

        const booking = db.prepare(`
      SELECT b.*, s.name as service_name 
      FROM bookings b 
      LEFT JOIN services s ON b.service_id = s.id 
      WHERE b.id = ?
    `).get(booking_id);

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (booking.payment_status === 'paid') {
            return res.status(400).json({ success: false, error: 'Booking is already paid' });
        }

        if (booking.amount <= 0) {
            return res.status(400).json({ success: false, error: 'Cannot create payment intent for a free booking' });
        }

        // Create Stripe payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(booking.amount * 100), // Convert to cents/grosze
            currency: 'pln',
            metadata: {
                booking_id: booking.id.toString(),
                booking_reference: booking.booking_reference,
                customer_email: booking.customer_email,
                service_name: booking.service_name
            },
            receipt_email: booking.customer_email,
            description: `Booking ${booking.booking_reference} - ${booking.service_name}`
        });

        // Update booking with payment intent ID
        db.prepare('UPDATE bookings SET payment_intent_id = ? WHERE id = ?')
            .run(paymentIntent.id, booking_id);

        // Create payment record
        db.prepare(`
      INSERT INTO payments (booking_id, stripe_payment_intent_id, amount, currency, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(booking_id, paymentIntent.id, booking.amount, 'pln', 'pending');

        res.json({
            success: true,
            data: {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
                amount: booking.amount,
                currency: 'pln'
            }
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

            const booking = db.prepare(`
        SELECT b.*, s.name as service_name 
        FROM bookings b 
        LEFT JOIN services s ON b.service_id = s.id 
        WHERE b.payment_intent_id = ?
      `).get(payment_intent_id);

            res.json({ success: true, data: booking, message: 'Payment confirmed successfully' });
        } else {
            res.status(400).json({ success: false, error: `Payment status: ${paymentIntent.status}` });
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

        const payment = db.prepare(`
      SELECT * FROM payments WHERE booking_id = ? AND status = 'succeeded'
    `).get(booking_id);

        if (!payment) {
            return res.status(404).json({ success: false, error: 'No successful payment found for this booking' });
        }

        const refundAmount = amount ? Math.round(amount * 100) : undefined;

        const refund = await stripe.refunds.create({
            payment_intent: payment.stripe_payment_intent_id,
            amount: refundAmount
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
export const getPaymentStatus = (req, res) => {
    try {
        const payment = db.prepare(`
      SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1
    `).get(req.params.booking_id);

        if (!payment) {
            return res.status(404).json({ success: false, error: 'Payment not found' });
        }

        res.json({ success: true, data: payment });
    } catch (error) {
        console.error('Error fetching payment:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch payment' });
    }
};
