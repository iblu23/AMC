import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { createBookingInService, BookingDomainError } from '@/server/services/bookingService';
import { createBookingInputSchema } from '@/server/validators/booking';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';

export async function createBooking(request: Request) {
    try {
        const body = await request.json();
        const payload = createBookingInputSchema.parse(body);
        const booking = await createBookingInService(payload);

        return NextResponse.json({ success: true, data: booking }, { status: 201 });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/bookings',
                message: 'Invalid booking payload',
                issues: zodIssues(error),
                status: 400,
            });
        }

        if (error instanceof BookingDomainError) {
            return NextResponse.json(
                {
                    success: false,
                    error: error.message,
                },
                { status: error.statusCode }
            );
        }

        log.error('Booking creation failed unexpectedly', {
            route: '/api/bookings',
            error,
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to create booking',
            },
            { status: 500 }
        );
    }
}
