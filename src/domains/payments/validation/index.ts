import { z } from 'zod';

export const createPaymentIntentSchema = z.object({
    booking_id: z.coerce.number().int().positive(),
});

export type CreatePaymentIntentPayload = z.infer<typeof createPaymentIntentSchema>;
