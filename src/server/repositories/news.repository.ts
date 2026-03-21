import { db, query } from '@/db/drizzle';
import { contentTranslations, news } from '@/db/schema';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';

function hasLegacyNewsColumnMismatch(error: unknown): boolean {
    if (!(error instanceof Error)) return false;

    const pgError = error as Error & { code?: string };
    if (pgError.code !== '42703') return false;

    const message = error.message.toLowerCase();
    return (
        message.includes('seo_metadata') ||
        message.includes('headings') ||
        message.includes('image_alt')
    );
}

export async function countNews(publishedOnly: boolean) {
    const rows = await db
        .select({ count: sql<string>`count(*)::text` })
        .from(news)
        .where(publishedOnly ? eq(news.isPublished, 1) : undefined);
    return Number.parseInt(rows[0]?.count ?? '0', 10);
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
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        author_name: row.author?.name ?? null,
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
        seo_metadata: row.seoMetadata,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
        author_name: row.author?.name ?? null,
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
    publishedAt: string | null;
    seoMetadata: Record<string, unknown> | null;
    headings: Array<{ id: string; level: number; text: string }> | null;
}) {
    try {
        const { rows } = await query(
            `INSERT INTO news (title, slug, excerpt, content, image_url, image_alt, author_id, is_published, published_at, seo_metadata, headings)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING *`,
            [
                input.title,
                input.slug,
                input.excerpt,
                input.content,
                input.imageUrl,
                input.imageAlt,
                input.authorId,
                input.isPublished ? 1 : 0,
                input.publishedAt,
                input.seoMetadata ? JSON.stringify(input.seoMetadata) : null,
                input.headings ? JSON.stringify(input.headings) : null,
            ]
        );

        return rows[0];
    } catch (error) {
        if (!hasLegacyNewsColumnMismatch(error)) {
            throw error;
        }

        const { rows } = await query(
            `INSERT INTO news (title, slug, excerpt, content, image_url, author_id, is_published, published_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                input.title,
                input.slug,
                input.excerpt,
                input.content,
                input.imageUrl,
                input.authorId,
                input.isPublished ? 1 : 0,
                input.publishedAt,
            ]
        );

        return rows[0];
    }
}

export async function updateNews(input: {
    id: number;
    title: string;
    excerpt: string | null;
    content: string;
    imageUrl: string | null;
    imageAlt: string | null;
    authorId: number | null;
    isPublished: boolean;
    publishedAt: string | null;
    seoMetadata: Record<string, unknown> | null;
    headings: Array<{ id: string; level: number; text: string }> | null;
}) {
    try {
        await query(
            `UPDATE news
             SET title = $1,
                 excerpt = $2,
                 content = $3,
                 image_url = $4,
                 image_alt = $5,
                 author_id = $6,
                 is_published = $7,
                 published_at = $8,
                 seo_metadata = $9,
                 headings = $10,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $11`,
            [
                input.title,
                input.excerpt,
                input.content,
                input.imageUrl,
                input.imageAlt,
                input.authorId,
                input.isPublished ? 1 : 0,
                input.publishedAt,
                input.seoMetadata ? JSON.stringify(input.seoMetadata) : null,
                input.headings ? JSON.stringify(input.headings) : null,
                input.id,
            ]
        );
    } catch (error) {
        if (!hasLegacyNewsColumnMismatch(error)) {
            throw error;
        }

        await query(
            `UPDATE news
             SET title = $1,
                 excerpt = $2,
                 content = $3,
                 image_url = $4,
                 author_id = $5,
                 is_published = $6,
                 published_at = $7,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $8`,
            [
                input.title,
                input.excerpt,
                input.content,
                input.imageUrl,
                input.authorId,
                input.isPublished ? 1 : 0,
                input.publishedAt,
                input.id,
            ]
        );
    }
}

export async function deleteNews(id: number) {
    await query('DELETE FROM news WHERE id = $1', [id]);
}
