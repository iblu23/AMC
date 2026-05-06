import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { contentTranslations, patientContent } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { safePatientContentColumns, toPatientContentApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const rows = await db
            .select(safePatientContentColumns)
            .from(patientContent)
            .where(eq(patientContent.id, Number.parseInt(id, 10)))
            .limit(1);
        const row = rows[0] ?? null;
        if (!row) {
            return error('Not found', 404);
        }
        return success(toPatientContentApiRow(row));
    } catch (e) {
        log.error('Error fetching patient content item', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content/[id]',
        });
        return error('Failed to fetch patient content item', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/patient-content/[id]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const numId = Number.parseInt(id, 10);

        const existingRows = await db
            .select(safePatientContentColumns)
            .from(patientContent)
            .where(eq(patientContent.id, numId))
            .limit(1);
        const cur = existingRows[0] ?? null;
        if (!cur) return error('Not found', 404);

        const body = (await request.json()) as Record<string, unknown>;

        const contentType =
            body.content_type !== undefined ? String(body.content_type) : cur.contentType;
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
                : cur.iconKey;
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
                : cur.fileUrl;
        const fileName =
            body.file_name !== undefined
                ? body.file_name
                    ? String(body.file_name)
                    : null
                : cur.fileName;
        const imageUrl =
            body.image_url !== undefined
                ? body.image_url
                    ? String(body.image_url)
                    : null
                : cur.imageUrl;
        const seoMetadata = body.seo_metadata !== undefined ? body.seo_metadata : cur.seoMetadata;
        const orderIndex =
            body.order_index !== undefined ? Number(body.order_index) : cur.orderIndex;
        const isPublished =
            body.is_published !== undefined ? (body.is_published ? 1 : 0) : cur.isPublished;

        const wasPublished = cur.isPublished === 1;
        const nowPublished = isPublished === 1;
        const publishedAt =
            nowPublished && !wasPublished ? new Date() : nowPublished ? cur.publishedAt : null;

        const updatedRows = await db
            .update(patientContent)
            .set({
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
                updatedAt: new Date(),
            })
            .where(eq(patientContent.id, numId))
            .returning(safePatientContentColumns);

        return success(updatedRows[0] ? toPatientContentApiRow(updatedRows[0]) : null);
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

export const PUT = withErrorHandling(PUTHandler, { route: '/api/patient-content/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const numId = Number.parseInt(id, 10);

        const deletedRows = await db
            .delete(patientContent)
            .where(eq(patientContent.id, numId))
            .returning({ id: patientContent.id });
        if (!deletedRows[0]) return error('Not found', 404);

        await db
            .delete(contentTranslations)
            .where(
                and(
                    eq(contentTranslations.entityType, 'patient_content'),
                    eq(contentTranslations.entityId, numId)
                )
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

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/patient-content/[id]' });

export const POST = methodNotAllowed('POST');
