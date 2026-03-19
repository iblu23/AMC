import { z } from 'zod';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

const nullableString = z.string().trim().optional().nullable();
const normalizedProcedurePricingConfigSchema = z.preprocess((value) => {
    if (value == null) {
        return null;
    }

    const parsed = procedurePricingConfigSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
}, procedurePricingConfigSchema.nullable());

export const procedureDoctorPriceFiltersSchema = z.object({
    staff_id: z.coerce.number().int().positive().optional(),
    procedure_id: z.coerce.number().int().positive().optional(),
});

export const procedureDoctorPriceCreateSchema = z.object({
    procedure_id: z.coerce.number().int().positive(),
    staff_id: z.coerce.number().int().positive(),
    price: z.coerce.number().finite().min(0),
    price_text: nullableString,
    pricing_config: normalizedProcedurePricingConfigSchema.optional(),
    price_mode: z.enum(['exact', 'range']).optional().default('exact'),
    price_range_min: z.coerce.number().finite().min(0).nullable().optional(),
    price_range_max: z.coerce.number().finite().min(0).nullable().optional(),
});

export const procedureDoctorPriceUpdateSchema = z
    .object({
        procedure_id: z.coerce.number().int().positive().optional(),
        staff_id: z.coerce.number().int().positive().optional(),
        price: z.coerce.number().finite().min(0).optional(),
        price_text: nullableString,
        pricing_config: normalizedProcedurePricingConfigSchema.optional(),
        price_mode: z.enum(['exact', 'range']).optional(),
        price_range_min: z.coerce.number().finite().min(0).nullable().optional(),
        price_range_max: z.coerce.number().finite().min(0).nullable().optional(),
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
