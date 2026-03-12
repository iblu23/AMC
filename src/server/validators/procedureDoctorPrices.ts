import { z } from 'zod';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

const nullableString = z.string().trim().optional().nullable();

export const procedureDoctorPriceFiltersSchema = z.object({
    staff_id: z.coerce.number().int().positive().optional(),
    procedure_id: z.coerce.number().int().positive().optional(),
});

export const procedureDoctorPriceCreateSchema = z.object({
    procedure_id: z.coerce.number().int().positive(),
    staff_id: z.coerce.number().int().positive(),
    price: z.coerce.number().finite().min(0),
    price_text: nullableString,
    pricing_config: procedurePricingConfigSchema.optional().nullable(),
});

export const procedureDoctorPriceUpdateSchema = z
    .object({
        procedure_id: z.coerce.number().int().positive().optional(),
        staff_id: z.coerce.number().int().positive().optional(),
        price: z.coerce.number().finite().min(0).optional(),
        price_text: nullableString,
        pricing_config: procedurePricingConfigSchema.optional().nullable(),
    })
    .refine(
        (value) =>
            value.procedure_id !== undefined ||
            value.staff_id !== undefined ||
            value.price !== undefined ||
            value.price_text !== undefined ||
            value.pricing_config !== undefined,
        {
            message: 'At least one field is required',
        }
    );
