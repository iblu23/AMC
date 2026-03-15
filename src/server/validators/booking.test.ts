import { describe, expect, it } from 'vitest';
import {
    availableSlotsQuerySchema,
    bookingBulkDeleteSchema,
    bookingIdParamSchema,
    bookingStatusUpdateSchema,
    consultationBookingSchema,
    createBookingInputSchema,
} from './booking';

function futureDate(daysAhead = 7): string {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    return date.toISOString().slice(0, 10);
}

describe('booking validators', () => {
    it('accepts valid create booking payload and sanitizes fields', () => {
        const parsed = createBookingInputSchema.parse({
            service_id: 1,
            staff_id: 2,
            customer_name: ' Jan   Kowalski ',
            customer_email: 'JAN@EXAMPLE.COM ',
            customer_phone: '+48 600 700 800',
            booking_date: futureDate(5),
            booking_time: '10:30',
            notes: '  <important>\n\nPlease call me. ',
        });

        expect(parsed.customer_name).toBe('Jan Kowalski');
        expect(parsed.customer_email).toBe('jan@example.com');
        expect(parsed.notes).toBe('important\n\nPlease call me.');
    });

    it('rejects past dates and invalid time formats', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        expect(() =>
            createBookingInputSchema.parse({
                service_id: 1,
                customer_name: 'Jan Kowalski',
                customer_email: 'jan@example.com',
                customer_phone: '+48 600 700 800',
                booking_date: yesterday.toISOString().slice(0, 10),
                booking_time: '99:99',
            })
        ).toThrow();
    });

    it('validates booking id, status and available-slots query params', () => {
        expect(bookingIdParamSchema.parse({ id: 'AMC-ABC123-001DEF' }).id).toBe(
            'AMC-ABC123-001DEF'
        );
        expect(bookingStatusUpdateSchema.parse({ status: 'confirmed' }).status).toBe('confirmed');

        const parsedQuery = availableSlotsQuerySchema.parse({
            date: futureDate(2),
            service_id: '12',
            staff_id: '3',
        });

        expect(parsedQuery.service_id).toBe(12);
        expect(parsedQuery.staff_id).toBe(3);
    });

    it('rejects invalid bulk-delete and consultation payloads', () => {
        expect(() => bookingBulkDeleteSchema.parse({ ids: [], password: 'short' })).toThrow();
        expect(() =>
            consultationBookingSchema.parse({
                customer_name: 'A',
                customer_email: 'bad-email',
                customer_phone: 'abc',
                booking_date: '2020-01-01',
                booking_time: 'aa:bb',
            })
        ).toThrow();
    });
});
