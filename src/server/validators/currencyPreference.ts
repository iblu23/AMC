import { z } from 'zod';

export const currencyPreferenceUpdateSchema = z.object({
    currency: z
        .string()
        .trim()
        .toUpperCase()
        .length(3)
        .regex(/^[A-Z]{3}$/, 'Must be a valid 3-letter ISO 4217 currency code'),
});
