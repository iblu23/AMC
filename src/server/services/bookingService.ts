import { randomBytes } from 'crypto';
import {
    findActiveServiceById,
    findBookingWithServiceById,
    hasBookingConflict,
    insertBooking,
} from '@/server/repositories/booking.repository';
import type { CreateBookingInput } from '@/server/validators/booking';

export class BookingDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'BookingDomainError';
        this.statusCode = statusCode;
    }
}

function generateBookingReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = randomBytes(4).toString('hex').toUpperCase();
    return `AMC-${timestamp}-${random}`;
}

export async function createBookingInService(input: CreateBookingInput) {
    const service = await findActiveServiceById(input.service_id);

    if (!service) {
        throw new BookingDomainError('Invalid service', 400);
    }

    const hasConflict = await hasBookingConflict(
        input.booking_date,
        input.booking_time,
        input.staff_id
    );

    if (hasConflict) {
        throw new BookingDomainError('Time slot is no longer available', 400);
    }

    const bookingId = await insertBooking({
        bookingReference: generateBookingReference(),
        serviceId: input.service_id,
        staffId: input.staff_id,
        customerName: input.customer_name,
        customerEmail: input.customer_email,
        customerPhone: input.customer_phone,
        bookingDate: input.booking_date,
        bookingTime: input.booking_time,
        durationMinutes: service.duration_minutes,
        notes: input.notes,
        amount: service.price,
    });

    return findBookingWithServiceById(bookingId);
}
