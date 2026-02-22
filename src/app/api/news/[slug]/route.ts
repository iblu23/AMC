import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireNewsManage } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type NewsRow = {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    author_id: number | null;
    is_published: number | boolean;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    author_name?: string | null;
};

function parseRouteId(slug: string): number {
    const parsed = Number.parseInt(slug, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function toBool(input: unknown, fallback: boolean): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

async function loadNewsBySlugOrId(slug: string): Promise<NewsRow | null> {
    const { rows } = await query<NewsRow>(
        `SELECT n.*, s.name as author_name
         FROM news n
         LEFT JOIN staff s ON n.author_id = s.id
         WHERE n.slug = $1 OR n.id = $2`,
        [slug, parseRouteId(slug)]
    );

    return rows[0] ?? null;
}

type NewsUpdatePayload = {
    title?: string;
    excerpt?: string | null;
    content?: string;
    authorId?: number | null;
    isPublished?: boolean;
    imageUrl?: string | null;
};

async function parseUpdatePayload(request: NextRequest): Promise<
    | { ok: true; payload: NewsUpdatePayload }
    | { ok: false; response: Response }
> {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            return {
                ok: false,
                response: Response.json(
                    {
                        success: false,
                        error: 'Direct news image upload is not migrated yet. Upload image first and pass image_url.',
                    },
                    { status: 501 }
                ),
            };
        }

        const payload: NewsUpdatePayload = {};
        const title = form.get('title');
        const excerpt = form.get('excerpt');
        const content = form.get('content');
        const authorId = form.get('author_id');
        const isPublished = form.get('is_published');
        const imageUrl = form.get('image_url');

        if (title !== null) payload.title = String(title).trim();
        if (excerpt !== null) payload.excerpt = String(excerpt).trim() || null;
        if (content !== null) payload.content = String(content).trim();
        if (authorId !== null) {
            const normalized = String(authorId).trim();
            payload.authorId = normalized ? Number.parseInt(normalized, 10) : null;
        }
        if (isPublished !== null) payload.isPublished = toBool(isPublished, false);
        if (imageUrl !== null) payload.imageUrl = String(imageUrl).trim() || null;

        return { ok: true, payload };
    }

    const body = (await request.json()) as {
        title?: string;
        excerpt?: string;
        content?: string;
        author_id?: number | string | null;
        is_published?: boolean | number | string;
        image_url?: string;
    };

    const payload: NewsUpdatePayload = {};

    if (body.title !== undefined) payload.title = String(body.title).trim();
    if (body.excerpt !== undefined) payload.excerpt = String(body.excerpt).trim() || null;
    if (body.content !== undefined) payload.content = String(body.content).trim();
    if (body.author_id !== undefined) {
        const normalized = body.author_id === null ? '' : String(body.author_id).trim();
        payload.authorId = normalized ? Number.parseInt(normalized, 10) : null;
    }
    if (body.is_published !== undefined) payload.isPublished = toBool(body.is_published, false);
    if (body.image_url !== undefined) payload.imageUrl = String(body.image_url).trim() || null;

    return { ok: true, payload };
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const article = await loadNewsBySlugOrId(slug);

        if (!article) {
            return error('Article not found', 404);
        }

        const lang = request.nextUrl.searchParams.get('lang');
        if (lang && lang !== 'pl') {
            const { rows: translations } = await query<{ field_name: string; value: string }>(
                `SELECT field_name, value
                 FROM content_translations
                 WHERE entity_type = 'news' AND lang = $1 AND entity_id = $2`,
                [lang, article.id]
            );

            if (translations.length > 0) {
                const translatedFields: Record<string, string> = {};
                for (const translation of translations) {
                    if (translation.value) {
                        translatedFields[translation.field_name] = translation.value;
                    }
                }
                return success({ ...article, ...translatedFields });
            }
        }

        return success(article);
    } catch (e) {
        console.error('Error fetching article:', e);
        return error('Failed to fetch article', 500);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slug } = await params;
        const existing = await loadNewsBySlugOrId(slug);
        if (!existing) {
            return error('Article not found', 404);
        }

        const parsed = await parseUpdatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;
        const isPublished =
            payload.isPublished !== undefined
                ? payload.isPublished
                : Boolean(existing.is_published);

        const publishedAt =
            isPublished && !existing.is_published
                ? new Date().toISOString()
                : existing.published_at;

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
                payload.title ?? existing.title,
                payload.excerpt !== undefined ? payload.excerpt : existing.excerpt,
                payload.content ?? existing.content,
                payload.imageUrl !== undefined ? payload.imageUrl : existing.image_url,
                payload.authorId !== undefined ? payload.authorId : existing.author_id,
                isPublished ? 1 : 0,
                publishedAt,
                existing.id,
            ]
        );

        const updated = await loadNewsBySlugOrId(String(existing.id));
        return success(updated);
    } catch (e) {
        console.error('Error updating article:', e);
        return error('Failed to update article', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { slug } = await params;
        const existing = await loadNewsBySlugOrId(slug);
        if (!existing) {
            return error('Article not found', 404);
        }

        await query('DELETE FROM news WHERE id = $1', [existing.id]);
        return success({ message: 'Article deleted successfully' });
    } catch (e) {
        console.error('Error deleting article:', e);
        return error('Failed to delete article', 500);
    }
}

export const POST = methodNotAllowed('POST');
