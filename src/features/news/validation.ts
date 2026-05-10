import { z } from 'zod';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function stripHtml(value: string): string {
    return value
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function toSlugToken(value: string): string {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function wordCount(value: string): number {
    const plain = stripHtml(value);
    if (!plain) return 0;
    return plain.split(/\s+/).filter(Boolean).length;
}

export const newsSeoSchema = z.object({
    seoTitle: z
        .string()
        .trim()
        .min(1, 'SEO title is required')
        .max(60, 'SEO title must be 60 characters or less'),
    metaDescription: z
        .string()
        .trim()
        .min(120, 'Meta description should be at least 120 characters')
        .max(160, 'Meta description must be 160 characters or less'),
    focusKeyword: z.string().trim().min(2, 'Focus keyword is required'),
    ogTitle: z
        .string()
        .trim()
        .min(1, 'OG title is required')
        .max(95, 'OG title should be under 95 characters'),
    ogDescription: z
        .string()
        .trim()
        .min(1, 'OG description is required')
        .max(200, 'OG description should be under 200 characters'),
    ogImageUrl: z.string().trim().min(1, 'OG image URL is required'),
    schemaType: z.enum(['NewsArticle', 'Article']),
    twitterTitle: z.string().trim().max(70, 'Twitter title should be under 70 characters'),
    twitterDescription: z
        .string()
        .trim()
        .max(200, 'Twitter description should be under 200 characters'),
});

export const headingItemSchema = z.object({
    id: z.string(),
    level: z.number().min(1).max(6) as z.ZodType<1 | 2 | 3 | 4 | 5 | 6>,
    text: z.string(),
});

export const newsPostFormSchema = z
    .object({
        title: z.string().min(1, 'Title is required').max(200),
        slug: z.string().min(1, 'Slug is required').regex(SLUG_REGEX, 'Invalid slug format'),
        excerpt: z.string(),
        content: z.string().min(1, 'Content is required'),
        imageUrl: z.string().trim().min(1, 'Featured image is required'),
        imageAlt: z.string().trim().min(1, 'Featured image alt text is required'),
        isPublished: z.boolean(),
        isFeatured: z.boolean().optional().default(false),
        authorId: z.number().optional(),
        seo: newsSeoSchema,
        headings: z.array(headingItemSchema),
    })
    .superRefine((data, ctx) => {
        const focusKeyword = data.seo.focusKeyword.trim().toLowerCase();
        const keywordSlugToken = toSlugToken(focusKeyword);
        const plainContent = stripHtml(data.content).toLowerCase();
        const contentWords = wordCount(data.content);

        if (contentWords < 600) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: `Article must contain at least 600 words (currently ${contentWords})`,
            });
        }

        if (focusKeyword && !data.seo.seoTitle.toLowerCase().includes(focusKeyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'seoTitle'],
                message: 'SEO title must include the focus keyword',
            });
        }

        if (focusKeyword && !data.seo.metaDescription.toLowerCase().includes(focusKeyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'metaDescription'],
                message: 'Meta description must include the focus keyword',
            });
        }

        if (focusKeyword && !data.slug.includes(keywordSlugToken)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['slug'],
                message: 'URL slug must include the focus keyword',
            });
        }

        if (focusKeyword && !data.imageAlt.toLowerCase().includes(focusKeyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['imageAlt'],
                message: 'Featured image alt text must include the focus keyword',
            });
        }

        if (focusKeyword && !data.seo.ogTitle.toLowerCase().includes(focusKeyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogTitle'],
                message: 'OG title must include the focus keyword',
            });
        }

        if (focusKeyword && !data.seo.ogDescription.toLowerCase().includes(focusKeyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogDescription'],
                message: 'OG description must include the focus keyword',
            });
        }

        const density = focusKeyword
            ? (plainContent.match(
                  new RegExp(focusKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
              )?.length ?? 0) / Math.max(contentWords, 1)
            : 0;

        if (focusKeyword && density > 0.03) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: 'Keyword density is too high; reduce repetition to avoid stuffing',
            });
        }
    });

export type NewsPostFormValues = z.infer<typeof newsPostFormSchema>;
