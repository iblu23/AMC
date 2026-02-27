import { z } from 'zod';

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();

const authorIdSchema = z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed.length === 0) return null;
        const parsed = Number.parseInt(trimmed, 10);
        if (!Number.isFinite(parsed) || parsed <= 0) return null;
        return parsed;
    }

    if (typeof value === 'number') {
        if (!Number.isFinite(value) || value <= 0) return null;
        return value;
    }

    return value;
}, z.number().int().positive().nullable().optional());

const seoMetadataSchema = z
    .object({
        seoTitle: z.string().max(60).default(''),
        metaDescription: z.string().max(160).default(''),
        focusKeyword: z.string().default(''),
        ogTitle: z.string().max(95).default(''),
        ogDescription: z.string().max(200).default(''),
        ogImageUrl: z.string().default(''),
        schemaType: z.enum(['NewsArticle', 'Article']).default('NewsArticle'),
        twitterTitle: z.string().max(70).default(''),
        twitterDescription: z.string().max(200).default(''),
    })
    .optional()
    .nullable();

const headingItemSchema = z.object({
    id: z.string(),
    level: z.number().min(1).max(6),
    text: z.string(),
});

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
    author_id: authorIdSchema,
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo: seoMetadataSchema,
    headings: z.array(headingItemSchema).optional().nullable(),
});

export const newsUpdateSchema = z.object({
    title: z.string().trim().min(1).optional(),
    excerpt: z.string().trim().optional().nullable(),
    content: z.string().trim().min(1).optional(),
    author_id: authorIdSchema,
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo: seoMetadataSchema,
    headings: z.array(headingItemSchema).optional().nullable(),
});
