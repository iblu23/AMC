/**
 * NEXT.JS PREP: Stripe Webhook Route Handler
 * Replaces: server/controllers/paymentsController.js (webhook handler)
 * 
 * MIGRATION NOTES:
 * - POST: Stripe webhook — verify signature, process events
 * - CRITICAL: Must use raw body for signature verification
 * - export const runtime = 'nodejs' (Stripe SDK needs Node.js)
 * - Do NOT parse JSON — use request.text() for raw body
 * 
 * STRIPE EVENTS:
 * - payment_intent.succeeded → update booking status
 * - payment_intent.payment_failed → mark booking as failed
 * - checkout.session.completed → confirm booking
 */

import { NextRequest, NextResponse } from 'next/server';
// import Stripe from 'stripe';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  // const body = await request.text(); // Raw body for signature verification
  // const sig = request.headers.get('stripe-signature');
  // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  // const event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  return NextResponse.json({ received: true });
}
