import { z } from 'zod';
import {
    parseProcedurePriceCurrency,
    type ProcedurePriceCurrency,
    PROCEDURE_PRICE_CURRENCY_CODES,
} from '@/lib/currency';

export const procedurePriceCurrencySchema = z
    .string()
    .trim()
    .transform((value) => parseProcedurePriceCurrency(value))
    .refine((value): value is ProcedurePriceCurrency => value != null, {
        message: `Currency must be one of: ${PROCEDURE_PRICE_CURRENCY_CODES.join(', ')}`,
    });
