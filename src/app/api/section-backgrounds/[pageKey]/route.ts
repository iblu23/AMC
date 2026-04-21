import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { applySemiStaticContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import { PRICE_LIST_CACHE_CONFIG } from '@/server/services/priceListOrchestratorService';
import { recordCacheOutcome } from '@/server/observability/priceListObservability';
export const runtime = 'nodejs';

/**
 * Performance Orchestrator — TIER 2b (Semi-Static Content)
 *
 * Section backgrounds update only when admins change page styling. GET
 * success responses receive a semi-static `Cache-Control` with a 30-minute
 * ISR window; write paths (POST/DELETE) remain uncached. Admin mutations
 * invalidate via `invalidateProceduresContent()`.
 */
export const dynamic = 'force-dynamic';

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    const startedAt = Date.now();
    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const { pageKey } = await params;

        const { rows } = await query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);

        const response = success(rows[0] ?? null);

        applySemiStaticContentCaching(response, {
            revalidateSeconds: PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.revalidateSeconds,
            tag: PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.tag,
        });

        recordCacheOutcome({
            tier: 'section-backgrounds',
            outcome: 'miss',
            durationMs: Date.now() - startedAt,
            requestId,
        });

        return response;
    } catch (e) {
        log.error('Error fetching section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        recordCacheOutcome({
            tier: 'section-backgrounds',
            outcome: 'error',
            durationMs: Date.now() - startedAt,
            requestId,
        });
        return error('Failed to fetch section background', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/section-backgrounds/[pageKey]' });

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { pageKey } = await params;
        const form = await request.formData();
        const uploadedImage = form.get('image');

        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            const processed = await processUploadedImage(uploadedImage);

            const { rows: existingRows } = await query(
                'SELECT id FROM section_backgrounds WHERE page_key = $1',
                [pageKey]
            );

            if (existingRows[0]) {
                await query(
                    `UPDATE section_backgrounds
                     SET filename = $1,
                         original_name = $2,
                         url = $3,
                         size = $4,
                         mime_type = $5,
                         width = $6,
                         height = $7,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE page_key = $8`,
                    [
                        processed.filename,
                        uploadedImage.name,
                        processed.webpUrl,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                        pageKey,
                    ]
                );
            } else {
                await query(
                    `INSERT INTO section_backgrounds (page_key, filename, original_name, url, size, mime_type, width, height)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [
                        pageKey,
                        processed.filename,
                        uploadedImage.name,
                        processed.webpUrl,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                    ]
                );
            }

            const { rows } = await query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
                pageKey,
            ]);
            return Response.json(
                {
                    success: true,
                    data: {
                        ...rows[0],
                        original_url: processed.originalUrl,
                        webp_url: processed.webpUrl,
                        avif_url: processed.avifUrl,
                        storage_folder: processed.storageFolder,
                    },
                },
                { status: 201 }
            );
        }

        const url = String(form.get('url') ?? form.get('image_url') ?? '').trim();
        const filename = String(form.get('filename') ?? '').trim() || 'background';
        const originalName = String(form.get('original_name') ?? '').trim() || filename;

        if (!url) {
            return error('url or image_url is required', 400);
        }

        const { rows: existingRows } = await query(
            'SELECT id FROM section_backgrounds WHERE page_key = $1',
            [pageKey]
        );

        if (existingRows[0]) {
            await query(
                `UPDATE section_backgrounds
                 SET filename = $1, original_name = $2, url = $3, updated_at = CURRENT_TIMESTAMP
                 WHERE page_key = $4`,
                [filename, originalName, url, pageKey]
            );
        } else {
            await query(
                `INSERT INTO section_backgrounds (page_key, filename, original_name, url, size, mime_type)
                 VALUES ($1, $2, $3, $4, 0, 'image/jpeg')`,
                [pageKey, filename, originalName, url]
            );
        }

        const { rows } = await query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);
        return Response.json({ success: true, data: rows[0] }, { status: 201 });
    } catch (e) {
        if (e instanceof UnsupportedImageFormatError) {
            return error(e.message, 415);
        }
        if (e instanceof ImageUploadValidationError) {
            return error(e.message, 400);
        }
        log.error('Error uploading section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        return error('Failed to upload section background', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/section-backgrounds/[pageKey]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { pageKey } = await params;

        const { rows } = await query('SELECT id FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);
        if (!rows[0]) {
            return error('Background not found', 404);
        }

        await query('DELETE FROM section_backgrounds WHERE page_key = $1', [pageKey]);
        return success({ message: 'Background deleted successfully' });
    } catch (e) {
        log.error('Error deleting section background', {
            error: e,
            route: '/api/section-backgrounds/[pageKey]',
        });
        return error('Failed to delete section background', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/section-backgrounds/[pageKey]' });

export const PUT = methodNotAllowed('PUT');
