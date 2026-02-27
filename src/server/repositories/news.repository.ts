import { query } from '@/db/drizzle';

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
    const whereClause = publishedOnly ? 'WHERE is_published = 1' : '';
    const { rows } = await query<{ count: string }>(
        `SELECT COUNT(*) as count FROM news ${whereClause}`
    );
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function listNews(input: { publishedOnly: boolean; limit: number; offset: number }) {
    const whereClause = input.publishedOnly ? 'WHERE is_published = 1' : '';
    const { rows } = await query(
        `SELECT n.*, s.name as author_name
         FROM news n
         LEFT JOIN staff s ON n.author_id = s.id
         ${whereClause}
         ORDER BY published_at DESC, created_at DESC
         LIMIT $1 OFFSET $2`,
        [input.limit, input.offset]
    );

    return rows;
}

export async function listNewsBySlugOrId(slug: string, routeId: number) {
    const { rows } = await query(
        `SELECT n.*, s.name as author_name
         FROM news n
         LEFT JOIN staff s ON n.author_id = s.id
         WHERE n.slug = $1 OR n.id = $2`,
        [slug, routeId]
    );

    return rows[0] ?? null;
}

export async function listNewsTranslations(lang: string, ids: number[]) {
    const { rows } = await query(
        `SELECT entity_id, field_name, value
         FROM content_translations
         WHERE entity_type = 'news' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, ids]
    );

    return rows;
}

export async function listNewsFieldTranslations(lang: string, entityId: number) {
    const { rows } = await query<{ field_name: string; value: string }>(
        `SELECT field_name, value
         FROM content_translations
         WHERE entity_type = 'news' AND lang = $1 AND entity_id = $2`,
        [lang, entityId]
    );

    return rows;
}

export async function findNewsBySlug(slug: string) {
    const { rows } = await query<{ id: number }>('SELECT id FROM news WHERE slug = $1', [slug]);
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
