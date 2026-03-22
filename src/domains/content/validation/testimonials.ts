/** Content Domain — Testimonials Validation */

import { z } from 'zod';

export const testimonialCreateSchema = z.object({
    author: z.string().trim().min(1, 'Author is required'),
    content: z.string().trim().min(1, 'Content is required'),
    rating: z.coerce.number().int().min(1).max(5).optional().nullable(),
    procedure_name: z.string().trim().optional().nullable(),
    doctor_name: z.string().trim().optional().nullable(),
    review_date: z.string().trim().optional().nullable(),
    source: z.string().trim().optional().nullable(),
    external_id: z.string().trim().optional().nullable(),
    is_visible: z.union([z.boolean(), z.number()]).default(true),
    order_index: z.coerce.number().int().nonnegative().default(0),
});

export const testimonialUpdateSchema = testimonialCreateSchema.partial();

export const testimonialListQuerySchema = z.object({
    all: z.string().optional(),
    lang: z.string().optional(),
});

export type TestimonialCreateInput = z.infer<typeof testimonialCreateSchema>;
export type TestimonialUpdateInput = z.infer<typeof testimonialUpdateSchema>;
