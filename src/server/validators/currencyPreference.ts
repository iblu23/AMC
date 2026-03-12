import { z } from 'zod';

export const currencyPreferenceUpdateSchema = z.object({
    currency: z.enum(['PLN', 'EUR', 'USD']),
});
