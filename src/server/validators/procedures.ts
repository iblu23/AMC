import { z } from 'zod';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

export const proceduresLangSchema = z.enum(['pl', 'en', 'de']);

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();

export const procedureUpdateSchema = z.object({
    slug: z.string().trim().max(160).optional().nullable(),
    name: z.string().trim().min(1).optional(),
    category: z.string().trim().optional().nullable(),
    subcategory: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    detailed_description: z.string().trim().optional().nullable(),
    requirements: z.string().trim().optional().nullable(),
    preparations: z.string().trim().optional().nullable(),
    contraindications: z.string().trim().optional().nullable(),
    adverse_events: z.string().trim().optional().nullable(),
    price: z.coerce.number().finite().optional(),
    price_text: z.string().trim().optional().nullable(),
    pricing_config: procedurePricingConfigSchema.optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional(),
    image_url: z.string().trim().optional().nullable(),
    service_id: z.coerce.number().int().optional().nullable(),
    is_active: boolLike,
    is_featured: boolLike,
    staff_ids: z.array(z.number().int()).optional(),
    seo_title: z.string().trim().max(70).optional().nullable(),
    seo_description: z.string().trim().max(200).optional().nullable(),
    seo_keywords: z.string().trim().optional().nullable(),
    canonical_url: z.string().trim().optional().nullable(),
    og_title: z.string().trim().max(70).optional().nullable(),
    og_description: z.string().trim().max(200).optional().nullable(),
    og_image_url: z.string().trim().optional().nullable(),
    og_image_alt: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo_score: z.coerce.number().int().min(0).max(100).optional(),
});

export const procedureCreateSchema = z.object({
    name: z.string().trim().min(1),
    slug: z.string().trim().max(160).optional().nullable(),
    category: z.string().trim().optional().nullable(),
    subcategory: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    detailed_description: z.string().trim().optional().nullable(),
    requirements: z.string().trim().optional().nullable(),
    preparations: z.string().trim().optional().nullable(),
    contraindications: z.string().trim().optional().nullable(),
    adverse_events: z.string().trim().optional().nullable(),
    price: z.coerce.number().finite().optional(),
    price_text: z.string().trim().optional().nullable(),
    pricing_config: procedurePricingConfigSchema.optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional().default(60),
    image_url: z.string().trim().optional().nullable(),
    service_id: z.coerce.number().int().optional().nullable(),
    is_active: boolLike.default(true),
    is_featured: boolLike.default(false),
    staff_ids: z.array(z.number().int()).optional(),
    seo_title: z.string().trim().max(70).optional().nullable(),
    seo_description: z.string().trim().max(200).optional().nullable(),
    seo_keywords: z.string().trim().optional().nullable(),
    canonical_url: z.string().trim().optional().nullable(),
    og_title: z.string().trim().max(70).optional().nullable(),
    og_description: z.string().trim().max(200).optional().nullable(),
    og_image_url: z.string().trim().optional().nullable(),
    og_image_alt: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo_score: z.coerce.number().int().min(0).max(100).optional(),
});

export const procedureBulkDeleteSchema = z.object({
    ids: z.array(z.number().int()).min(1),
});

export const procedureBulkPriceUpdateSchema = z.object({
    updates: z
        .array(
            z.object({
                id: z.number().int(),
                price: z.coerce.number().finite(),
            })
        )
        .min(1),
});

export const assignStaffSchema = z.object({
    staff_ids: z.array(z.number().int()),
});

export const procedureStepSchema = z.object({
    title: z.string().trim().optional().nullable(),
    instructions: z.string().trim().optional().nullable(),
    order_index: z.coerce.number().int().optional(),
});

export const procedureStepUpdateSchema = procedureStepSchema.extend({
    remove_image: boolLike,
});

export const procedureStepsBulkSchema = z.object({
    steps: z.array(
        z.object({
            id: z.number().int().optional(),
            title: z.string().trim().optional().nullable(),
            instructions: z.string().trim().optional().nullable(),
        })
    ),
});

export const reorderStepsSchema = z.object({
    step_ids: z.array(z.number().int()).min(1),
});
