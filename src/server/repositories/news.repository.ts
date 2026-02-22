import { query } from '@/db/drizzle';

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
    authorId: number | null;
    isPublished: boolean;
    publishedAt: string | null;
}) {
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

export async function updateNews(input: {
    id: number;
    title: string;
    excerpt: string | null;
    content: string;
    imageUrl: string | null;
    authorId: number | null;
    isPublished: boolean;
    publishedAt: string | null;
}) {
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

export async function deleteNews(id: number) {
    await query('DELETE FROM news WHERE id = $1', [id]);
}
