import { db } from '@/db/drizzle';
import { contentTranslations, news } from '@/db/schema';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';

function toStoredDate(value: string | null | undefined): Date | null {
    if (!value) return null;

    const normalized = value.trim();
    if (!normalized) return null;

    const dateOnlyMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
        const [, year, month, day] = dateOnlyMatch;
        return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12, 0, 0));
    }

    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function countNews(publishedOnly: boolean) {
    const rows = await db
        .select({ count: sql<string>`count(*)::text` })
        .from(news)
        .where(publishedOnly ? eq(news.isPublished, 1) : undefined);
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function listFeaturedNews(input: { limit: number; offset: number }) {
    const rows = await db.query.news.findMany({
        where: and(eq(news.isPublished, 1), eq(news.isFeatured, 1)),
        with: {
            author: {
                columns: {
                    name: true,
                },
            },
        },
        orderBy: [desc(news.publishedAt), desc(news.createdAt)],
        limit: input.limit,
        offset: input.offset,
    });

    return rows.map((row) => ({
        ...row,
        image_url: row.imageUrl,
        image_alt: row.imageAlt,
        author_id: row.authorId,
        is_published: row.isPublished,
        is_featured: row.isFeatured,
        published_at: row.publishedAt,
        display_published_at: row.displayPublishedAt,
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        author_name: (row.author as { name: string } | null)?.name ?? null,
    }));
}

export async function listNews(input: { publishedOnly: boolean; limit: number; offset: number }) {
    const rows = await db.query.news.findMany({
        where: input.publishedOnly ? eq(news.isPublished, 1) : undefined,
        with: {
            author: {
                columns: {
                    name: true,
                },
            },
        },
        orderBy: [desc(news.publishedAt), desc(news.createdAt)],
        limit: input.limit,
        offset: input.offset,
    });

    return rows.map((row) => ({
        ...row,
        image_url: row.imageUrl,
        image_alt: row.imageAlt,
        author_id: row.authorId,
        is_published: row.isPublished,
        published_at: row.publishedAt,
        display_published_at: row.displayPublishedAt,
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        author_name: (row.author as { name: string } | null)?.name ?? null,
    }));
}

export async function listNewsBySlugOrId(slug: string, routeId: number) {
    const row = await db.query.news.findFirst({
        where: or(eq(news.slug, slug), eq(news.id, routeId)),
        with: {
            author: {
                columns: {
                    name: true,
                },
            },
        },
    });

    if (!row) return null;

    return {
        ...row,
        image_url: row.imageUrl,
        image_alt: row.imageAlt,
        author_id: row.authorId,
        is_published: row.isPublished,
        published_at: row.publishedAt,
        display_published_at: row.displayPublishedAt,
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        author_name: (row.author as { name: string } | null)?.name ?? null,
    };
}

export async function listNewsTranslations(lang: string, ids: number[]) {
    const rows = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'news'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );

    return rows.map((row) => ({ ...row, value: row.value ?? '' }));
}

export async function listNewsFieldTranslations(lang: string, entityId: number) {
    const rows = await db
        .select({
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'news'),
                eq(contentTranslations.lang, lang),
                eq(contentTranslations.entityId, entityId)
            )
        );

    return rows.map((row) => ({ ...row, value: row.value ?? '' }));
}

export async function findNewsBySlug(slug: string) {
    const rows = await db.select({ id: news.id }).from(news).where(eq(news.slug, slug)).limit(1);
    return rows[0] ?? null;
}

export async function createNews(input: {
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    imageUrl: string | null;
    imageAlt: string | null;
    authorId: number | null;
    isPublished: boolean;
    isFeatured?: boolean;
    publishedAt: string | null;
    displayPublishedAt: string | null;
    seoMetadata: Record<string, unknown> | null;
    headings: Array<{ id: string; level: number; text: string }> | null;
}) {
    const rows = await db
        .insert(news)
        .values({
            title: input.title,
            slug: input.slug,
            excerpt: input.excerpt,
            content: input.content,
            imageUrl: input.imageUrl,
            imageAlt: input.imageAlt,
            authorId: input.authorId,
            isPublished: input.isPublished ? 1 : 0,
            isFeatured: input.isFeatured ? 1 : 0,
            publishedAt: toStoredDate(input.publishedAt),
            displayPublishedAt: toStoredDate(input.displayPublishedAt),
            seoMetadata: input.seoMetadata,
            headings: input.headings,
        })
        .returning();

    const row = rows[0];
    if (!row) return null;

    return {
        ...row,
        image_url: row.imageUrl,
        image_alt: row.imageAlt,
        author_id: row.authorId,
        is_published: row.isPublished,
        published_at: row.publishedAt,
        display_published_at: row.displayPublishedAt,
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}

export async function updateNews(input: {
    id: number;
    slug: string;
    title: string;
    excerpt: string | null;
    content: string;
    imageUrl: string | null;
    imageAlt: string | null;
    authorId: number | null;
    isPublished: boolean;
    isFeatured?: boolean;
    publishedAt: string | null;
    displayPublishedAt: string | null;
    seoMetadata: Record<string, unknown> | null;
    headings: Array<{ id: string; level: number; text: string }> | null;
}) {
    await db
        .update(news)
        .set({
            slug: input.slug,
            title: input.title,
            excerpt: input.excerpt,
            content: input.content,
            imageUrl: input.imageUrl,
            imageAlt: input.imageAlt,
            authorId: input.authorId,
            isPublished: input.isPublished ? 1 : 0,
            isFeatured: input.isFeatured ? 1 : 0,
            publishedAt: toStoredDate(input.publishedAt),
            displayPublishedAt: toStoredDate(input.displayPublishedAt),
            seoMetadata: input.seoMetadata,
            headings: input.headings,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(news.id, input.id));
}

export async function deleteNews(id: number) {
    await db.delete(news).where(eq(news.id, id));
}
