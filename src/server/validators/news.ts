import { z } from 'zod';

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();

export const newsListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    published_only: z.string().optional(),
    lang: z.string().optional(),
});

export const newsCreateSchema = z.object({
    title: z.string().trim().min(1),
    excerpt: z.string().trim().optional().nullable(),
    content: z.string().trim().min(1),
    author_id: z.union([z.coerce.number().int(), z.null()]).optional(),
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
});

export const newsUpdateSchema = z.object({
    title: z.string().trim().min(1).optional(),
    excerpt: z.string().trim().optional().nullable(),
    content: z.string().trim().min(1).optional(),
    author_id: z.union([z.coerce.number().int(), z.null()]).optional(),
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
});
