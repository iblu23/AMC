import { z } from 'zod';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

const normalizedProcedurePricingConfigSchema = z.preprocess((value) => {
    if (value == null) {
        return null;
    }

    const parsed = procedurePricingConfigSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
}, procedurePricingConfigSchema.nullable());

/** Validate a single price update */
export const priceUpdateSchema = z
    .object({
        name: z.string().trim().min(1).max(500).optional(),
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
            value.price !== undefined ||
            value.price_text !== undefined ||
            value.pricing_config !== undefined ||
            value.is_active !== undefined ||
            value.category !== undefined,
        {
            message: 'At least one update field is required',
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
export const priceCreateRequestSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(500),
    slug: z.string().trim().max(200).optional(),
    category: z.string().trim().max(200).optional().nullable(),
    subcategory: z.string().trim().max(200).optional().nullable(),
    description: z.string().trim().max(5000).optional().nullable(),
    price: z.coerce.number().finite().min(0, 'Price must be non-negative'),
    price_text: z.string().trim().max(500).nullish(),
    pricing_config: normalizedProcedurePricingConfigSchema.optional(),
    duration_minutes: z.coerce.number().int().positive().default(60),
    is_active: z.boolean().optional().default(true),
});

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
