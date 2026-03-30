/** Content Domain — Patient Content Validation */

import { z } from 'zod';
import { PATIENT_CONTENT_TYPES, PATIENT_CONTENT_CATEGORIES } from '../types/patient-content';

const contentSeoMetadataSchema = z
    .object({
        seoTitle: z.string().trim().max(60).optional(),
        metaDescription: z.string().trim().max(160).optional(),
        focusKeyword: z.string().trim().optional(),
        schemaMarkup: z.unknown().optional(),
        hreflangOverrides: z.record(z.string(), z.string()).optional(),
    })
    .optional()
    .nullable();

export const patientContentCreateSchema = z.object({
    content_type: z.enum(PATIENT_CONTENT_TYPES),
    title: z.string().trim().min(1, 'Title is required'),
    slug: z.string().trim().optional(),
    summary: z.string().trim().optional().nullable(),
    content: z.string().trim().optional().nullable(),
    icon_key: z.string().trim().optional().nullable(),
    category: z.enum(PATIENT_CONTENT_CATEGORIES).optional().nullable(),
    file_url: z.string().trim().url().optional().nullable(),
    file_name: z.string().trim().optional().nullable(),
    image_url: z.string().trim().optional().nullable(),
    seo_metadata: contentSeoMetadataSchema,
    order_index: z.coerce.number().int().nonnegative().default(0),
    is_published: z.union([z.boolean(), z.number()]).default(false),
});

export const patientContentUpdateSchema = patientContentCreateSchema.partial();

export const patientContentListQuerySchema = z.object({
    type: z.string().optional(),
    category: z.string().optional(),
    published: z.string().optional(),
    lang: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(100),
    page: z.coerce.number().int().min(1).default(1),
});

export type PatientContentCreateInput = z.infer<typeof patientContentCreateSchema>;
export type PatientContentUpdateInput = z.infer<typeof patientContentUpdateSchema>;
