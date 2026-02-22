import { z } from 'zod';

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();

export const servicesListQuerySchema = z.object({
    lang: z.string().optional(),
    category: z.string().optional(),
    active_only: z.string().optional(),
});

export const serviceCreateSchema = z.object({
    name: z.string().trim().min(1),
    description: z.string().trim().optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional(),
    price: z.coerce.number().finite(),
    category: z.string().trim().optional().nullable(),
    requires_consultation: boolLike,
    image_url: z.string().trim().optional().nullable(),
});

export const serviceUpdateSchema = z.object({
    name: z.string().trim().min(1).optional(),
    description: z.string().trim().optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional(),
    price: z.coerce.number().finite().optional(),
    category: z.string().trim().optional().nullable(),
    is_active: boolLike,
    requires_consultation: boolLike,
    image_url: z.string().trim().optional().nullable(),
});
