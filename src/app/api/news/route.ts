import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { requireNewsManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const generateSlug = (title: string) =>
    title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);

function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

type NewsCreatePayload = {
    title: string;
    excerpt: string | null;
    content: string;
    authorId: number | null;
    isPublished: boolean;
    imageUrl: string | null;
};

async function parseCreatePayload(request: NextRequest): Promise<
    | { ok: true; payload: NewsCreatePayload }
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

        const authorRaw = String(form.get('author_id') ?? '').trim();
        return {
            ok: true,
            payload: {
                title: String(form.get('title') ?? '').trim(),
                excerpt: String(form.get('excerpt') ?? '').trim() || null,
                content: String(form.get('content') ?? '').trim(),
                authorId: authorRaw ? Number.parseInt(authorRaw, 10) : null,
                isPublished: toBool(form.get('is_published')),
                imageUrl: String(form.get('image_url') ?? '').trim() || null,
            },
        };
    }

    const body = (await request.json()) as {
        title?: string;
        excerpt?: string;
        content?: string;
        author_id?: number | string | null;
        is_published?: boolean | number | string;
        image_url?: string;
    };

    const authorRaw = body.author_id;
    let authorId: number | null = null;
    if (authorRaw !== undefined && authorRaw !== null && String(authorRaw).trim() !== '') {
        authorId = Number.parseInt(String(authorRaw), 10);
    }

    return {
        ok: true,
        payload: {
            title: String(body.title ?? '').trim(),
            excerpt: String(body.excerpt ?? '').trim() || null,
            content: String(body.content ?? '').trim(),
            authorId,
            isPublished: toBool(body.is_published),
            imageUrl: String(body.image_url ?? '').trim() || null,
        },
    };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const publishedOnly = searchParams.get('published_only') !== 'false';
        const lang = searchParams.get('lang');
        const offset = (page - 1) * limit;

        const whereClause = publishedOnly ? 'WHERE is_published = 1' : '';

        const totalResult = await query(`SELECT COUNT(*) as count FROM news ${whereClause}`);
        const total = parseInt(totalResult.rows[0].count);

        const { rows: news } = await query(
            `SELECT n.*, s.name as author_name
             FROM news n
             LEFT JOIN staff s ON n.author_id = s.id
             ${whereClause}
             ORDER BY published_at DESC, created_at DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        if (lang && lang !== 'pl' && news.length > 0) {
            const ids = news.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'news' AND lang = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.value);
            }
            for (const row of news) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }

        return success(news, {
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (e) {
        console.error('Error fetching news:', e);
        return error('Failed to fetch news', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const parsed = await parseCreatePayload(request);
        if (!parsed.ok) return parsed.response;

        const { payload } = parsed;

        if (!payload.title || !payload.content) {
            return error('Title and content are required', 400);
        }

        let slug = generateSlug(payload.title);
        const { rows: existingRows } = await query<{ id: number }>('SELECT id FROM news WHERE slug = $1', [
            slug,
        ]);
        if (existingRows[0]) {
            slug = `${slug}-${Date.now()}`;
        }

        const publishedAt = payload.isPublished ? new Date().toISOString() : null;

        const { rows } = await query(
            `INSERT INTO news (title, slug, excerpt, content, image_url, author_id, is_published, published_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                payload.title,
                slug,
                payload.excerpt,
                payload.content,
                payload.imageUrl,
                payload.authorId,
                payload.isPublished ? 1 : 0,
                publishedAt,
            ]
        );

        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        console.error('Error creating article:', e);
        return error('Failed to create article', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
