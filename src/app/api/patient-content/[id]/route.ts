import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { rows } = await query('SELECT * FROM patient_content WHERE id = $1', [id]);
        if (!rows[0]) {
            return error('Not found', 404);
        }
        return success(rows[0]);
    } catch (e) {
        log.error('Error fetching patient content item', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content/[id]',
        });
        return error('Failed to fetch patient content item', 500);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const numId = Number.parseInt(id, 10);

        const { rows: existingRows } = await query('SELECT * FROM patient_content WHERE id = $1', [
            numId,
        ]);
        const cur = existingRows[0] as Record<string, unknown> | undefined;
        if (!cur) return error('Not found', 404);

        const body = (await request.json()) as Record<string, unknown>;

        const contentType =
            body.content_type !== undefined ? String(body.content_type) : cur.content_type;
        const title = body.title !== undefined ? String(body.title) : cur.title;
        const slug = body.slug !== undefined ? String(body.slug) : cur.slug;
        const summary =
            body.summary !== undefined ? (body.summary ? String(body.summary) : null) : cur.summary;
        const content =
            body.content !== undefined ? (body.content ? String(body.content) : null) : cur.content;
        const iconKey =
            body.icon_key !== undefined
                ? body.icon_key
                    ? String(body.icon_key)
                    : null
                : cur.icon_key;
        const category =
            body.category !== undefined
                ? body.category
                    ? String(body.category)
                    : null
                : cur.category;
        const fileUrl =
            body.file_url !== undefined
                ? body.file_url
                    ? String(body.file_url)
                    : null
                : cur.file_url;
        const fileName =
            body.file_name !== undefined
                ? body.file_name
                    ? String(body.file_name)
                    : null
                : cur.file_name;
        const imageUrl =
            body.image_url !== undefined
                ? body.image_url
                    ? String(body.image_url)
                    : null
                : cur.image_url;
        const seoMetadata =
            body.seo_metadata !== undefined
                ? body.seo_metadata
                    ? JSON.stringify(body.seo_metadata)
                    : null
                : cur.seo_metadata
                  ? JSON.stringify(cur.seo_metadata)
                  : null;
        const orderIndex =
            body.order_index !== undefined ? Number(body.order_index) : cur.order_index;
        const isPublished =
            body.is_published !== undefined ? (body.is_published ? 1 : 0) : cur.is_published;

        const wasPublished = cur.is_published === 1;
        const nowPublished = isPublished === 1;
        const publishedAt =
            nowPublished && !wasPublished ? new Date() : nowPublished ? cur.published_at : null;

        const { rows } = await query(
            `UPDATE patient_content
             SET content_type = $1, title = $2, slug = $3, summary = $4, content = $5,
                 icon_key = $6, category = $7, file_url = $8, file_name = $9, image_url = $10,
                 seo_metadata = $11, order_index = $12, is_published = $13, published_at = $14,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $15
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
                numId,
            ]
        );

        return success(rows[0]);
    } catch (e) {
        const maybePg = e as { code?: string };
        if (maybePg?.code === '23505') {
            return error('Content with this slug already exists', 409);
        }
        log.error('Error updating patient content', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content/[id]',
        });
        return error('Failed to update patient content', 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const numId = Number.parseInt(id, 10);

        const { rows } = await query('DELETE FROM patient_content WHERE id = $1 RETURNING id', [
            numId,
        ]);
        if (!rows[0]) return error('Not found', 404);

        await query(
            'DELETE FROM content_translations WHERE entity_type = \'patient_content\' AND entity_id = $1',
            [numId]
        );

        return success({ deleted: true });
    } catch (e) {
        log.error('Error deleting patient content', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content/[id]',
        });
        return error('Failed to delete patient content', 500);
    }
}

export const POST = methodNotAllowed('POST');
