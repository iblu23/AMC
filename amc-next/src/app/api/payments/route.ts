import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

export async function POST(request: NextRequest) {
    try {
        if (!stripe) return errorResponse('Payment system not configured', 503);

        const { booking_id } = await request.json();
        if (!booking_id) return errorResponse('booking_id is required', 400);

        const booking = await prisma.booking.findUnique({ where: { id: parseInt(booking_id) } });
        if (!booking) return errorResponse('Booking not found', 404);
        if (booking.paymentStatus === 'paid') return errorResponse('Already paid', 400);

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(booking.amount * 100),
            currency: 'pln',
            metadata: {
                booking_id: String(booking.id),
                booking_reference: booking.bookingReference,
            },
        });

        await prisma.payment.create({
            data: {
                bookingId: booking.id,
                stripePaymentIntentId: paymentIntent.id,
                amount: booking.amount,
                currency: 'pln',
                status: 'pending',
            },
        });

        await prisma.booking.update({
            where: { id: booking.id },
            data: { paymentIntentId: paymentIntent.id },
        });

        return successResponse({
            clientSecret: paymentIntent.client_secret,
            amount: booking.amount,
        });
    } catch (error) {
        return handleApiError(error);
    }
}

export async function GET(request: NextRequest) {
    try {
        requireAdmin(request);
        const { searchParams } = request.nextUrl;
        const bookingId = searchParams.get('booking_id');

        const where = bookingId ? { bookingId: parseInt(bookingId) } : {};
        const payments = await prisma.payment.findMany({
            where,
            include: { booking: { select: { bookingReference: true, customerName: true } } },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });

        return successResponse(payments);
    } catch (error) {
        return handleApiError(error);
    }
}
