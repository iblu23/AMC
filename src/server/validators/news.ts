import { z } from 'zod';

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();
const dateLike = z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}T.*Z?)$/, 'Invalid date format')
    .optional()
    .nullable();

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

function toBool(value: unknown): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    }
    return false;
}

export function wantsStrictNewsCreateValidation(body: Record<string, unknown>): boolean {
    return toBool(body.is_published);
}

/** When `is_published` is omitted, keep strict checks (article may already be live). */
export function wantsStrictNewsUpdateValidation(body: Record<string, unknown>): boolean {
    if (!('is_published' in body)) return true;
    return toBool(body.is_published);
}

const newsSeoDraftPayloadSchema = z
    .union([
        z.null(),
        z
            .object({
                seoTitle: z.string().optional(),
                metaDescription: z.string().optional(),
                focusKeyword: z.string().optional(),
                ogTitle: z.string().optional(),
                ogDescription: z.string().optional(),
                ogImageUrl: z.string().optional(),
                schemaType: z.enum(['NewsArticle', 'Article']).optional(),
                twitterTitle: z.string().optional(),
                twitterDescription: z.string().optional(),
            })
            .passthrough(),
    ])
    .optional();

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
        seoTitle: z.string().trim().min(1).max(60),
        metaDescription: z.string().trim().min(120).max(160),
        focusKeyword: z.string().trim().min(2),
        ogTitle: z.string().trim().min(1).max(95),
        ogDescription: z.string().trim().min(1).max(200),
        ogImageUrl: z.string().trim().min(1),
        schemaType: z.enum(['NewsArticle', 'Article']).default('NewsArticle'),
        twitterTitle: z.string().trim().max(70).default(''),
        twitterDescription: z.string().trim().max(200).default(''),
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

export const newsCreateSchema = z
    .object({
        title: z.string().trim().min(1),
        slug: z.string().trim().min(1).optional(),
        excerpt: z.string().trim().optional().nullable(),
        content: z.string().trim().min(1),
        author_id: authorIdSchema,
        is_published: boolLike,
        image_url: z.string().trim().min(1).optional().nullable(),
        image_alt: z.string().trim().min(1).optional().nullable(),
        display_published_at: dateLike,
        seo: seoMetadataSchema,
        headings: z.array(headingItemSchema).optional().nullable(),
    })
    .superRefine((data, ctx) => {
        if (!toBool(data.is_published)) {
            return;
        }

        const seo = data.seo;
        if (!seo) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo'],
                message: 'SEO metadata is required',
            });
            return;
        }

        if (!data.image_url) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['image_url'],
                message: 'Featured image is required',
            });
        }

        if (!data.image_alt) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['image_alt'],
                message: 'Featured image alt text is required',
            });
        }

        const keyword = seo.focusKeyword.trim().toLowerCase();
        const keywordSlugToken = toSlugToken(keyword);
        const contentWords = wordCount(data.content);
        const plainContent = stripHtml(data.content).toLowerCase();

        if (contentWords < 600) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: `Article must contain at least 600 words (currently ${contentWords})`,
            });
        }

        if (!seo.seoTitle.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'seoTitle'],
                message: 'SEO title must include focus keyword',
            });
        }

        if (!seo.metaDescription.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'metaDescription'],
                message: 'Meta description must include focus keyword',
            });
        }

        if (!seo.ogTitle.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogTitle'],
                message: 'OG title must include focus keyword',
            });
        }

        if (!seo.ogDescription.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogDescription'],
                message: 'OG description must include focus keyword',
            });
        }

        if (!String(data.image_alt).toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['image_alt'],
                message: 'Featured image alt text must include focus keyword',
            });
        }

        if (data.slug && !data.slug.toLowerCase().includes(keywordSlugToken)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['slug'],
                message: 'Slug should include focus keyword',
            });
        }

        const occurrences =
            plainContent.match(new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))
                ?.length ?? 0;
        const density = occurrences / Math.max(contentWords, 1);
        if (density > 0.03) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: 'Keyword density is too high; reduce repetition to avoid stuffing',
            });
        }
    });

export const newsUpdateSchema = z
    .object({
        title: z.string().trim().min(1).optional(),
        slug: z.string().trim().min(1).optional(),
        excerpt: z.string().trim().optional().nullable(),
        content: z.string().trim().min(1).optional(),
        author_id: authorIdSchema,
        is_published: boolLike,
        image_url: z.string().trim().min(1).optional().nullable(),
        image_alt: z.string().trim().min(1).optional().nullable(),
        display_published_at: dateLike,
        seo: seoMetadataSchema,
        headings: z.array(headingItemSchema).optional().nullable(),
    })
    .superRefine((data, ctx) => {
        if (toBool(data.is_published)) {
            if (!data.seo) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['seo'],
                    message: 'SEO metadata is required for publication',
                });
            }

            if (!data.content) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['content'],
                    message: 'Content is required for publication',
                });
            }

            if (!data.image_url) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['image_url'],
                    message: 'Featured image is required for publication',
                });
            }

            if (!data.image_alt) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['image_alt'],
                    message: 'Featured image alt text is required for publication',
                });
            }
        }

        if (!data.seo || !data.content) return;

        const keyword = data.seo.focusKeyword.trim().toLowerCase();
        const contentWords = wordCount(data.content);
        const plainContent = stripHtml(data.content).toLowerCase();

        if (contentWords < 600) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: `Article must contain at least 600 words (currently ${contentWords})`,
            });
        }

        if (!data.seo.seoTitle.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'seoTitle'],
                message: 'SEO title must include focus keyword',
            });
        }

        if (!data.seo.metaDescription.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'metaDescription'],
                message: 'Meta description must include focus keyword',
            });
        }

        if (!data.seo.ogTitle.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogTitle'],
                message: 'OG title must include focus keyword',
            });
        }

        if (!data.seo.ogDescription.toLowerCase().includes(keyword)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['seo', 'ogDescription'],
                message: 'OG description must include focus keyword',
            });
        }

        const occurrences =
            plainContent.match(new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))
                ?.length ?? 0;
        const density = occurrences / Math.max(contentWords, 1);
        if (density > 0.03) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['content'],
                message: 'Keyword density is too high; reduce repetition to avoid stuffing',
            });
        }
    });

/** Draft create — admin can save work-in-progress without full SEO / length gates. */
export const newsCreateDraftSchema = z.object({
    title: z.string().trim().min(1),
    slug: z.string().trim().min(1).optional(),
    excerpt: z.string().trim().optional().nullable(),
    content: z.string().trim().min(1),
    author_id: authorIdSchema,
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    display_published_at: dateLike,
    seo: newsSeoDraftPayloadSchema,
    headings: z.array(headingItemSchema).optional().nullable(),
});

/** Draft update — same as create draft; no strict SEO object or publish-time refine. */
export const newsUpdateDraftSchema = z.object({
    title: z.string().trim().min(1).optional(),
    slug: z.string().trim().min(1).optional(),
    excerpt: z.string().trim().optional().nullable(),
    content: z.string().trim().min(1).optional(),
    author_id: authorIdSchema,
    is_published: boolLike,
    image_url: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    display_published_at: dateLike,
    seo: newsSeoDraftPayloadSchema,
    headings: z.array(headingItemSchema).optional().nullable(),
});
