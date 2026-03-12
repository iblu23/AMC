import { z } from 'zod';

export const exchangeRatesUpdateSchema = z.object({
    eur: z.coerce.number().positive().max(10),
    usd: z.coerce.number().positive().max(10),
    source: z.string().trim().min(2).max(100).optional(),
});
