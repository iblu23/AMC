import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const contentType = searchParams.get('type');
        const category = searchParams.get('category');
        const publishedOnly = searchParams.get('published') !== 'false';
        const lang = searchParams.get('lang');
        const limit = parseInt(searchParams.get('limit') || '100');
        const page = parseInt(searchParams.get('page') || '1');
        const offset = (page - 1) * limit;

        const conditions: string[] = [];
        const params: unknown[] = [];
        let paramIdx = 1;

        if (publishedOnly) {
            conditions.push('is_published = 1');
        }

        if (contentType) {
            conditions.push(`content_type = $${paramIdx++}`);
            params.push(contentType);
        }

        if (category) {
            conditions.push(`category = $${paramIdx++}`);
            params.push(category);
        }

        const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const countSql = `SELECT COUNT(*) as total FROM patient_content ${where}`;
        const { rows: countRows } = await query(countSql, params);
        const total = parseInt(String(countRows[0]?.total ?? '0'));

        const dataSql = `SELECT * FROM patient_content ${where} ORDER BY order_index ASC, created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
        const { rows } = await query(dataSql, [...params, limit, offset]);

        if (lang && lang !== 'pl' && rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { rows: translations } = await query(
                `SELECT entity_id, field_name, value
                 FROM content_translations
                 WHERE entity_type = 'patient_content' AND lang = $1 AND entity_id = ANY($2)`,
                [lang, ids]
            );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entity_id))) tMap.set(String(t.entity_id), new Map());
                tMap.get(String(t.entity_id))!.set(t.field_name, t.value);
            }
            for (const row of rows) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }
        }

        return success(rows, {
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (e) {
        log.error('Error fetching patient content', {
            error: e instanceof Error ? e.message : String(e),
            route: '/api/patient-content',
        });
        return error('Failed to fetch patient content', 500);
    }
}

function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãä]/g, 'a')
        .replace(/[ćçč]/g, 'c')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[łl]/g, 'l')
        .replace(/[ńñ]/g, 'n')
        .replace(/[óòôõö]/g, 'o')
        .replace(/[śšş]/g, 's')
        .replace(/[üùúû]/g, 'u')
        .replace(/[żźž]/g, 'z')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export async function POST(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as Record<string, unknown>;

        const contentType = String(body.content_type || '').trim();
        if (!['guide', 'preparation', 'faq', 'resource'].includes(contentType)) {
            return error('Invalid content_type. Must be: guide, preparation, faq, resource');
        }

        const title = String(body.title || '').trim();
        if (!title) return error('Title is required');

        const slug = body.slug ? String(body.slug).trim() : generateSlug(title);
        const summary = body.summary ? String(body.summary).trim() : null;
        const content = body.content ? String(body.content).trim() : null;
        const iconKey = body.icon_key ? String(body.icon_key).trim() : null;
        const category = body.category ? String(body.category).trim() : null;
        const fileUrl = body.file_url ? String(body.file_url).trim() : null;
        const fileName = body.file_name ? String(body.file_name).trim() : null;
        const imageUrl = body.image_url ? String(body.image_url).trim() : null;
        const seoMetadata = body.seo_metadata ? JSON.stringify(body.seo_metadata) : null;
        const orderIndex = body.order_index !== undefined ? Number(body.order_index) : 0;
        const isPublished = body.is_published ? 1 : 0;
        const publishedAt = isPublished ? new Date() : null;

        const { rows } = await query(
            `INSERT INTO patient_content
             (content_type, title, slug, summary, content, icon_key, category, file_url, file_name, image_url, seo_metadata, order_index, is_published, published_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
             RETURNING *`,
            [
                contentType,
                title,
                slug,
                summary,
                content,
                iconKey,
                category,
                fileUrl,
                fileName,
                imageUrl,
                seoMetadata,
                orderIndex,
                isPublished,
                publishedAt,
            ]
        );

        return success(rows[0]);
    } catch (e) {
        const maybePg = e as { code?: string };
        if (maybePg?.code === '23505') {
            return error('Content with this slug already exists', 409);
        }
        log.error('Error creating patient content', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content',
        });
        return error('Failed to create patient content', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
