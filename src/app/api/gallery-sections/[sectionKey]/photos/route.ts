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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
}

type PgLikeError = {
    code?: string;
    message?: string;
};

const MAX_UPLOAD_FILES = 10;

function isThumbnailColumnMissingError(error: unknown): error is PgLikeError {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as PgLikeError;
    if (candidate.code === '42703') {
        return true;
    }

    return (candidate.message || '').toLowerCase().includes('thumbnail_url');
}

function isMissingColumnError(error: unknown, columnName: string): error is PgLikeError {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as PgLikeError;
    if (candidate.code === '42703') {
        return true;
    }

    return (candidate.message || '').toLowerCase().includes(columnName.toLowerCase());
}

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
            let rows: Record<string, unknown>[] = [];

            try {
                const insertWithExtendedMetadata = await query(
                    `INSERT INTO gallery_section_photos (
                        section_key, filename, url, thumbnail_url, alt_text, order_index,
                        original_name, original_url, webp_url, avif_url, storage_folder,
                        size, mime_type, width, height
                    )
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
                     RETURNING *`,
                    [
                        sectionKey,
                        processed.filename,
                        processed.webpUrl,
                        processed.avifUrl,
                        altText,
                        nextOrder,
                        file.name,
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
                rows = insertWithExtendedMetadata.rows;
            } catch (insertError) {
                if (
                    !isMissingColumnError(insertError, 'original_name') &&
                    !isMissingColumnError(insertError, 'original_url') &&
                    !isMissingColumnError(insertError, 'webp_url') &&
                    !isMissingColumnError(insertError, 'avif_url') &&
                    !isMissingColumnError(insertError, 'storage_folder') &&
                    !isMissingColumnError(insertError, 'size') &&
                    !isMissingColumnError(insertError, 'mime_type') &&
                    !isMissingColumnError(insertError, 'width') &&
                    !isMissingColumnError(insertError, 'height')
                ) {
                    throw insertError;
                }

                try {
                    const insertWithThumbnail = await query(
                        `INSERT INTO gallery_section_photos (section_key, filename, url, thumbnail_url, alt_text, order_index)
                         VALUES ($1, $2, $3, $4, $5, $6)
                         RETURNING *`,
                        [sectionKey, processed.filename, processed.webpUrl, processed.avifUrl, altText, nextOrder]
                    );
                    rows = insertWithThumbnail.rows;
                } catch (thumbnailInsertError) {
                    if (!isThumbnailColumnMissingError(thumbnailInsertError)) {
                        throw thumbnailInsertError;
                    }

                    const insertWithoutThumbnail = await query(
                        `INSERT INTO gallery_section_photos (section_key, filename, url, alt_text, order_index)
                         VALUES ($1, $2, $3, $4, $5)
                         RETURNING *`,
                        [sectionKey, processed.filename, processed.webpUrl, altText, nextOrder]
                    );
                    rows = insertWithoutThumbnail.rows;
                }
            }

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
            return error(e.message, 503);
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
