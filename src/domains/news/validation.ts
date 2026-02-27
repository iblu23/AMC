import { z } from 'zod';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const newsSeoSchema = z.object({
    seoTitle: z.string().max(60, 'SEO title must be 60 characters or less'),
    metaDescription: z.string().max(160, 'Meta description must be 160 characters or less'),
    focusKeyword: z.string(),
    ogTitle: z.string().max(95, 'OG title should be under 95 characters'),
    ogDescription: z.string().max(200, 'OG description should be under 200 characters'),
    ogImageUrl: z.string(),
    schemaType: z.enum(['NewsArticle', 'Article']),
    twitterTitle: z.string().max(70, 'Twitter title should be under 70 characters'),
    twitterDescription: z.string().max(200, 'Twitter description should be under 200 characters'),
});

export const headingItemSchema = z.object({
    id: z.string(),
    level: z.number().min(1).max(6) as z.ZodType<1 | 2 | 3 | 4 | 5 | 6>,
    text: z.string(),
});

export const newsPostFormSchema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    slug: z.string().min(1, 'Slug is required').regex(SLUG_REGEX, 'Invalid slug format'),
    excerpt: z.string(),
    content: z.string().min(1, 'Content is required'),
    imageUrl: z.string(),
    imageAlt: z.string(),
    isPublished: z.boolean(),
    authorId: z.number().optional(),
    seo: newsSeoSchema,
    headings: z.array(headingItemSchema),
});

export type NewsPostFormValues = z.infer<typeof newsPostFormSchema>;
