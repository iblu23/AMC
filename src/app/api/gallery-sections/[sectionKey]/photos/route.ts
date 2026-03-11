import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireImagesManage } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
}

const MAX_UPLOAD_FILES = 100;

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        const { rows: sectionRows } = await query(
            'SELECT section_key FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        // Check database connection first
        try {
            await query('SELECT 1');
        } catch (dbError) {
            log.error('Database connection check failed', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                error: dbError,
            });
            return error('Database temporarily unavailable', 503);
        }

        const { rows: photos } = await query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC, created_at DESC',
            [sectionKey]
        );

        return success(photos);
    } catch (e) {
        log.error('Error fetching section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos',
            error: e,
        });
        return error('Failed to fetch section photos', 500);
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const { sectionKey } = await params;

        const { rows: sectionRows } = await query(
            'SELECT section_key FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return error('Section not found', 404);
        }

        const form = await request.formData();
        const files = form.getAll('images').filter((value): value is File => value instanceof File);
        const altTextValue = String(form.get('alt_text') ?? '').trim();
        const altText = altTextValue.length > 0 ? altTextValue : null;

        if (files.length === 0) {
            return error('No image files uploaded', 400);
        }

        if (files.length > MAX_UPLOAD_FILES) {
            return error(`Maximum ${MAX_UPLOAD_FILES} files can be uploaded at once`, 400);
        }

        const { rows: maxRows } = await query(
            'SELECT COALESCE(MAX(order_index), -1) AS max_order FROM gallery_section_photos WHERE section_key = $1',
            [sectionKey]
        );
        let nextOrder = Number(maxRows[0]?.max_order ?? -1) + 1;

        const created: Record<string, unknown>[] = [];
        for (const file of files) {
            const processed = await processUploadedImage(file);
            const { rows } = await query(
                `INSERT INTO gallery_section_photos (
                    section_key, filename, original_name, url, alt_text, order_index,
                    original_url, webp_url, avif_url, storage_folder,
                    size, mime_type, width, height
                )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                 RETURNING *`,
                [
                    sectionKey,
                    processed.filename,
                    file.name,
                    processed.webpUrl,
                    altText,
                    nextOrder,
                    processed.originalUrl,
                    processed.webpUrl,
                    processed.avifUrl,
                    processed.storageFolder,
                    processed.size,
                    processed.mimeType,
                    processed.width,
                    processed.height,
                ]
            );

            created.push({
                ...rows[0],
                original_name: file.name,
                original_url: processed.originalUrl,
                webp_url: processed.webpUrl,
                avif_url: processed.avifUrl,
                storage_folder: processed.storageFolder,
            });
            nextOrder += 1;
        }

        return success(created);
    } catch (e: unknown) {
        if (e instanceof UnsupportedImageFormatError) {
            return error(e.message, 415);
        }
        if (e instanceof ImageUploadValidationError) {
            return error(e.message, 400);
        }
        if (isStorageConfigError(e)) {
            return error(safeErrorMessage(e, 'Storage service is currently unavailable'), 503);
        }

        const err = e instanceof Error ? e : new Error(String(e));

        // Detect sharp/image processing errors
        const errorMessage = err.message.toLowerCase();
        if (
            errorMessage.includes('memory') ||
            errorMessage.includes('alloc') ||
            errorMessage.includes('heap')
        ) {
            log.error('Image processing memory error', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                error: err.message,
            });
            return error(
                'Image processing failed due to memory constraints. Please try a smaller image file.',
                500
            );
        }

        if (
            errorMessage.includes('unsupported') ||
            errorMessage.includes('corrupt') ||
            errorMessage.includes('invalid image')
        ) {
            log.error('Invalid or corrupt image uploaded', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                error: err.message,
            });
            return error(
                'The uploaded image appears to be corrupt or invalid. Please try a different file.',
                400
            );
        }

        if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
            log.error('Upload timeout', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                error: err.message,
            });
            return error(
                'Upload timed out. Please try again with a smaller file or check your connection.',
                504
            );
        }

        log.error('Error uploading section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos',
            error: err,
        });
        return error(
            'Failed to upload section photos. Please try again with smaller JPG/PNG/WebP files.',
            500
        );
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
