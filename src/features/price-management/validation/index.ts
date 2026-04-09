import { z } from 'zod';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

const normalizedProcedurePricingConfigSchema = z.preprocess((value) => {
    if (value == null) {
        return null;
    }

    const parsed = procedurePricingConfigSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
}, procedurePricingConfigSchema.nullable());

const additionalFieldsSchema = z
    .record(z.string().trim().max(200), z.string().trim().max(1000))
    .nullable();

const additionalCostsSchema = z
    .array(
        z
            .object({
                label: z.string().trim().min(1).max(200),
                amount: z.coerce.number().finite().min(0),
                amountMode: z.enum(['exact', 'range']).optional(),
                amountMin: z.coerce.number().finite().min(0).optional(),
                amountMax: z.coerce.number().finite().min(0).optional(),
                /** Included in minimum total; always selected for min sum */
                required: z.boolean().optional(),
                /** Counts toward maximum (e.g. optional anesthesia) */
                countsTowardMax: z.boolean().optional(),
            })
            .superRefine((value, ctx) => {
                const isRange =
                    value.amountMode === 'range' ||
                    value.amountMin !== undefined ||
                    value.amountMax !== undefined;

                if (!isRange) {
                    return;
                }

                if (value.amountMin === undefined || value.amountMax === undefined) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'Range additional cost requires both amountMin and amountMax',
                        path: ['amountMin'],
                    });
                    return;
                }

                if (value.amountMin > value.amountMax) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'amountMin must be less than or equal to amountMax',
                        path: ['amountMin'],
                    });
                }
            })
    )
    .max(20)
    .nullable();

/** Validate a single price update */
export const priceUpdateSchema = z
    .object({
        procedure_id: z.coerce.number().int().positive().nullish(),
        procedure_name: z.string().trim().max(500).nullish(),
        name: z.string().trim().min(1).max(500).optional(),
        subcategory: z.string().trim().max(200).nullish(),
        subcategory_id: z.coerce.number().int().positive().nullish(),
        short_description: z.string().trim().max(1000).nullish(),
        description: z.string().trim().max(5000).nullish(),
        additional_fields: additionalFieldsSchema.optional(),
        additional_costs: additionalCostsSchema.optional(),
        exact_price: z.coerce.number().finite().min(0).nullish(),
        price_range_min: z.coerce.number().finite().min(0).nullish(),
        price_range_max: z.coerce.number().finite().min(0).nullish(),
        price: z.coerce.number().finite().min(0, 'Price must be non-negative').optional(),
        price_text: z.string().trim().max(500).nullish(),
        pricing_config: normalizedProcedurePricingConfigSchema.optional(),
        is_active: z.boolean().optional(),
        category: z.string().trim().max(200).nullish(),
        reason: z.string().trim().max(500).optional(),
    })
    .refine(
        (value) =>
            value.name !== undefined ||
            value.procedure_id !== undefined ||
            value.procedure_name !== undefined ||
            value.price !== undefined ||
            value.price_text !== undefined ||
            value.pricing_config !== undefined ||
            value.is_active !== undefined ||
            value.category !== undefined ||
            value.subcategory !== undefined ||
            value.subcategory_id !== undefined ||
            value.short_description !== undefined ||
            value.description !== undefined ||
            value.additional_fields !== undefined ||
            value.additional_costs !== undefined ||
            value.exact_price !== undefined ||
            value.price_range_min !== undefined ||
            value.price_range_max !== undefined,
        {
            message: 'At least one update field is required',
        }
    )
    .refine(
        (value) => {
            if (value.price_range_min == null || value.price_range_max == null) {
                return true;
            }
            return value.price_range_min <= value.price_range_max;
        },
        {
            message: 'price_range_min must be less than or equal to price_range_max',
            path: ['price_range_min'],
        }
    );

/** Validate a bulk price update item */
export const bulkPriceUpdateItemSchema = z.object({
    id: z.coerce.number().int().positive(),
    price: z.coerce.number().finite().min(0, 'Price must be non-negative'),
    price_text: z.string().trim().max(500).nullish(),
});

/** Validate a bulk price update request */
export const bulkPriceUpdateRequestSchema = z.object({
    updates: z.array(bulkPriceUpdateItemSchema).min(1, 'At least one update required').max(500),
    reason: z.string().trim().max(500).optional(),
});

/** Validate price entry filters */
export const priceEntryFiltersSchema = z.object({
    search: z.string().trim().max(200).optional(),
    category: z.string().trim().max(200).optional(),
    status: z.enum(['active', 'inactive', 'archived']).optional(),
    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),
    sortBy: z.enum(['name', 'price', 'category', 'updated_at', 'created_at']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

/** Validate audit log filters */
export const priceAuditFiltersSchema = z.object({
    procedure_id: z.coerce.number().int().positive().optional(),
    staff_id: z.coerce.number().int().positive().optional(),
    change_type: z
        .enum([
            'create',
            'update',
            'bulk_update',
            'archive',
            'restore',
            'duplicate',
            'doctor_override_create',
            'doctor_override_update',
            'doctor_override_delete',
        ])
        .optional(),
    changed_by: z.coerce.number().int().positive().optional(),
    from_date: z.string().trim().optional(),
    to_date: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

/** Validate duplicate price request */
export const priceDuplicateRequestSchema = z.object({
    source_id: z.coerce.number().int().positive(),
    name: z.string().trim().min(1, 'Name is required').max(500),
    slug: z.string().trim().max(200).optional(),
    price_multiplier: z.coerce.number().finite().min(0.01).max(100).optional(),
});

/** Validate standalone price entry creation */
export const priceCreateRequestSchema = z
    .object({
        name: z.string().trim().min(1, 'Name is required').max(500),
        procedure_id: z.coerce.number().int().positive().optional().nullable(),
        procedure_name: z.string().trim().max(500).optional().nullable(),
        slug: z.string().trim().max(200).optional(),
        category: z.string().trim().max(200).optional().nullable(),
        subcategory: z.string().trim().max(200).optional().nullable(),
        subcategory_id: z.coerce.number().int().positive().optional().nullable(),
        short_description: z.string().trim().max(1000).optional().nullable(),
        description: z.string().trim().max(5000).optional().nullable(),
        additional_fields: additionalFieldsSchema.optional(),
        additional_costs: additionalCostsSchema.optional(),
        exact_price: z.coerce.number().finite().min(0).optional().nullable(),
        price_range_min: z.coerce.number().finite().min(0).optional().nullable(),
        price_range_max: z.coerce.number().finite().min(0).optional().nullable(),
        price: z.coerce.number().finite().min(0, 'Price must be non-negative'),
        price_text: z.string().trim().max(500).nullish(),
        pricing_config: normalizedProcedurePricingConfigSchema.optional(),
        duration_minutes: z.coerce.number().int().positive().default(60),
        is_active: z.boolean().optional().default(true),
    })
    .refine(
        (value) => {
            if (value.price_range_min == null || value.price_range_max == null) {
                return true;
            }
            return value.price_range_min <= value.price_range_max;
        },
        {
            message: 'price_range_min must be less than or equal to price_range_max',
            path: ['price_range_min'],
        }
    );

/** Validate archive/restore request */
export const priceArchiveRequestSchema = z.object({
    ids: z.array(z.coerce.number().int().positive()).min(1).max(500),
    reason: z.string().trim().max(500).optional(),
});

/** Validate export request */
export const priceExportRequestSchema = z.object({
    format: z.enum(['csv', 'json']).default('csv'),
    category: z.string().trim().max(200).optional(),
    status: z.enum(['active', 'inactive', 'archived', 'all']).optional(),
    currency: z.enum(['PLN', 'EUR', 'USD']).default('PLN'),
});

export type PriceUpdateInput = z.infer<typeof priceUpdateSchema>;
export type BulkPriceUpdateInput = z.infer<typeof bulkPriceUpdateRequestSchema>;
export type PriceEntryFiltersInput = z.infer<typeof priceEntryFiltersSchema>;
export type PriceAuditFiltersInput = z.infer<typeof priceAuditFiltersSchema>;
export type PriceDuplicateInput = z.infer<typeof priceDuplicateRequestSchema>;
export type PriceCreateInput = z.infer<typeof priceCreateRequestSchema>;
export type PriceArchiveInput = z.infer<typeof priceArchiveRequestSchema>;
export type PriceExportInput = z.infer<typeof priceExportRequestSchema>;
