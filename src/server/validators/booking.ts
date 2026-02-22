import { z } from 'zod';

export const createBookingInputSchema = z.object({
    service_id: z.coerce.number().int().positive(),
    staff_id: z.coerce.number().int().positive().optional().nullable(),
    customer_name: z.string().trim().min(1),
    customer_email: z.string().trim().email(),
    customer_phone: z.string().trim().min(1),
    booking_date: z.string().trim().min(1),
    booking_time: z.string().trim().min(1),
    notes: z.string().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;
