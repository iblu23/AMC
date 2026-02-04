import express from 'express';
import * as paymentsController from '../controllers/paymentsController.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for payment endpoints.
 */
const authorizeCreatePaymentIntent = publicRoute;
const authorizeWebhook = publicRoute;
const authorizeConfirmPayment = publicRoute;
const authorizeRefundPayment = [authMiddleware, grant(PERMISSIONS.PAYMENTS_REFUND)];
const authorizeGetPaymentStatus = publicRoute;

// POST /api/payments/create-intent - Create payment intent for booking
router.post('/create-intent', authorizeCreatePaymentIntent, enforceAuth, paymentsController.createPaymentIntent);

// POST /api/payments/webhook - Stripe webhook handler
// Note: ensure raw body is handled if needed
router.post('/webhook', authorizeWebhook, enforceAuth, express.raw({ type: 'application/json' }), paymentsController.handleWebhook);

// POST /api/payments/confirm - Confirm payment (called after Stripe.js confirms)
router.post('/confirm', authorizeConfirmPayment, enforceAuth, paymentsController.confirmPayment);

// POST /api/payments/refund - Refund payment (admin only)
router.post('/refund', authorizeRefundPayment, enforceAuth, paymentsController.refundPayment);

// GET /api/payments/:booking_id - Get payment status for booking
router.get('/:booking_id', authorizeGetPaymentStatus, enforceAuth, paymentsController.getPaymentStatus);

export default router;
