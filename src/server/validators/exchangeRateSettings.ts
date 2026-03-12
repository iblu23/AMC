import { z } from 'zod';

const perCurrencySettingsSchema = z.object({
    marginBps: z.coerce.number().int().min(0).max(5000),
    roundingMode: z.enum(['HALF_UP', 'UP', 'DOWN']).default('HALF_UP'),
    roundingIncrement: z.coerce.number().positive().max(100).default(0.01),
});

export const exchangeRateSettingsUpdateSchema = z.object({
    eur: perCurrencySettingsSchema,
    usd: perCurrencySettingsSchema,
    source: z.string().trim().min(2).max(100).optional(),
    reason: z.string().trim().max(255).optional(),
});
