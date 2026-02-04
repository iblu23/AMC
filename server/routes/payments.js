import express from 'express';
import * as paymentsController from '../controllers/paymentsController.js';
import { authMiddleware, adminOnly, publicRoute } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for payment endpoints.
 */
const authorizeCreatePaymentIntent = publicRoute;
const authorizeWebhook = publicRoute;
const authorizeConfirmPayment = publicRoute;
const authorizeRefundPayment = [authMiddleware, adminOnly];
const authorizeGetPaymentStatus = publicRoute;

// POST /api/payments/create-intent - Create payment intent for booking
router.post('/create-intent', authorizeCreatePaymentIntent, paymentsController.createPaymentIntent);

// POST /api/payments/webhook - Stripe webhook handler
// Note: ensure raw body is handled if needed, usually done in main app or via express.raw here
router.post('/webhook', authorizeWebhook, express.raw({ type: 'application/json' }), paymentsController.handleWebhook);

// POST /api/payments/confirm - Confirm payment (called after Stripe.js confirms)
router.post('/confirm', authorizeConfirmPayment, paymentsController.confirmPayment);

// POST /api/payments/refund - Refund payment (admin only)
router.post('/refund', authorizeRefundPayment, paymentsController.refundPayment);

// GET /api/payments/:booking_id - Get payment status for booking
router.get('/:booking_id', authorizeGetPaymentStatus, paymentsController.getPaymentStatus);

export default router;
