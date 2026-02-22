import { z } from 'zod';

export const bookingListQuerySchema = z.object({
    status: z.string().optional().nullable(),
    dateFrom: z.string().optional().nullable(),
    dateTo: z.string().optional().nullable(),
    sortBy: z.string().optional().nullable(),
    sortOrder: z.string().optional().nullable(),
    page: z.string().optional().nullable(),
    limit: z.string().optional().nullable(),
});

export const createBookingSchema = z.object({
    service_id: z.coerce.number().int().positive(),
    staff_id: z.coerce.number().int().positive().optional().nullable(),
    customer_name: z.string().trim().min(1),
    customer_email: z.string().trim().email(),
    customer_phone: z.string().trim().min(1),
    booking_date: z.string().trim().min(1),
    booking_time: z.string().trim().min(1),
    notes: z.string().optional(),
});

export type BookingListQuery = z.infer<typeof bookingListQuerySchema>;
export type CreateBookingPayload = z.infer<typeof createBookingSchema>;
