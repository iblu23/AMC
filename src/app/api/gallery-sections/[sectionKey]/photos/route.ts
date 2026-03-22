import { NextRequest } from 'next/server';
import { db, success, error, query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireImagesManage } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import { gallerySectionPhotos, gallerySections } from '@/db/schema';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { toGalleryPhotoApiRow } from '../../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
}

function isDatabaseSchemaError(err: Error): boolean {
    const msg = err.message.toLowerCase();
    return (
        (msg.includes('column') && (msg.includes('does not exist') || msg.includes('not found'))) ||
        (msg.includes('relation') && msg.includes('does not exist')) ||
        msg.includes('undefined column')
    );
}

function isS3UploadError(err: Error): boolean {
    const msg = err.message.toLowerCase();
    const name = (err.name || '').toLowerCase();
    return (
        name.includes('accessdenied') ||
        name.includes('nosuchbucket') ||
        name.includes('invalidaccesskeyid') ||
        name.includes('signaturedoesnotmatch') ||
        name.includes('networkingerror') ||
        name.includes('timeouterror') ||
        name.includes('requesttimeout') ||
        name.includes('serviceunavailable') ||
        name.includes('internalerror') ||
        msg.includes('access denied') ||
        msg.includes('no such bucket') ||
        msg.includes('invalid access key') ||
        msg.includes('signaturemismatch') ||
        msg.includes('the request signature we calculated') ||
        msg.includes('fetch failed') ||
        msg.includes('socket hang up') ||
        msg.includes('econnreset') ||
        msg.includes('etimedout') ||
        msg.includes('enotfound') ||
        msg.includes('eai_again') ||
        msg.includes('network error')
    );
}

function isMultipartParsingError(err: Error): boolean {
    const msg = err.message.toLowerCase();
    return (
        msg.includes('failed to parse body as formdata') ||
        msg.includes('multipart') ||
        msg.includes('boundary')
    );
}

function isPayloadTooLargeError(err: Error): boolean {
    const msg = err.message.toLowerCase();
    return (
        msg.includes('request entity too large') ||
        msg.includes('payload too large') ||
        msg.includes('body exceeded') ||
        msg.includes('body size limit')
    );
}

const MAX_UPLOAD_FILES = 100;

type LegacyGalleryPhotoApiRecord = {
    id: number;
    section_key: string;
    filename: string | null;
    original_name: string | null;
    url: string;
    alt_text: string | null;
    order_index: number;
    original_url: string | null;
    webp_url: string | null;
    avif_url: string | null;
    storage_folder: string | null;
    size: number | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    created_at: string;
};

async function fetchLegacySectionPhotos(
    sectionKey: string
): Promise<LegacyGalleryPhotoApiRecord[]> {
    const result = await query<LegacyGalleryPhotoApiRecord>(
        `
            SELECT
                gsp.id,
                gsp.section_key,
                gsp.original_name AS filename,
                gsp.original_name,
                gsp.url,
                gsp.alt_text,
                gsp.order_index,
                gsp.original_url,
                gsp.webp_url,
                gsp.avif_url,
                gsp.storage_folder,
                gsp.size,
                gsp.mime_type,
                gsp.width,
                gsp.height,
                gsp.created_at
            FROM gallery_section_photos gsp
            WHERE gsp.section_key = $1
            ORDER BY gsp.order_index ASC, gsp.created_at DESC
        `,
        [sectionKey]
    );

    return result.rows;
}

async function GETHandler(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        let photos: ReturnType<typeof toGalleryPhotoApiRow>[] | LegacyGalleryPhotoApiRecord[] = [];

        try {
            const rows = await db
                .select()
                .from(gallerySectionPhotos)
                .where(eq(gallerySectionPhotos.sectionKey, sectionKey))
                .orderBy(
                    asc(gallerySectionPhotos.orderIndex),
                    desc(gallerySectionPhotos.createdAt)
                );

            photos = rows.map(toGalleryPhotoApiRow);
        } catch (photoQueryError) {
            const photoErr =
                photoQueryError instanceof Error
                    ? photoQueryError
                    : new Error(String(photoQueryError));

            if (!isDatabaseSchemaError(photoErr)) {
                throw photoQueryError;
            }

            log.warn('Falling back to legacy gallery photo query for section photos', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: photoErr.message,
            });

            photos = await fetchLegacySectionPhotos(sectionKey);
        }

        if (photos.length > 0) {
            return success(photos);
        }

        try {
            const sectionRows = await db
                .select({ sectionKey: gallerySections.sectionKey })
                .from(gallerySections)
                .where(eq(gallerySections.sectionKey, sectionKey))
                .limit(1);

            if (!sectionRows[0]) {
                return error('Section not found', 404);
            }
        } catch (sectionLookupError) {
            const sectionErr =
                sectionLookupError instanceof Error
                    ? sectionLookupError
                    : new Error(String(sectionLookupError));

            if (!isDatabaseSchemaError(sectionErr)) {
                throw sectionLookupError;
            }

            log.warn('Skipping gallery section existence check due to schema compatibility', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: sectionErr.message,
            });
        }

        return success(photos);
    } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e));
        log.error('Error fetching section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos',
            errorMessage: err.message,
            errorName: err.name,
            error: e,
        });
        if (isDatabaseSchemaError(err)) {
            return error('Gallery database schema is out of date. Please run migrations.', 500);
        }
        return error('Failed to fetch section photos', 500);
    }
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/gallery-sections/[sectionKey]/photos',
});

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    let sectionKey = 'unknown';

    try {
        const resolvedParams = await params;
        sectionKey = resolvedParams.sectionKey;

        const sectionRows = await db
            .select({ sectionKey: gallerySections.sectionKey })
            .from(gallerySections)
            .where(eq(gallerySections.sectionKey, sectionKey))
            .limit(1);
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

        const maxRows = await db
            .select({
                maxOrder: sql<number>`coalesce(max(${gallerySectionPhotos.orderIndex}), -1)`,
            })
            .from(gallerySectionPhotos)
            .where(eq(gallerySectionPhotos.sectionKey, sectionKey));
        let nextOrder = Number(maxRows[0]?.maxOrder ?? -1) + 1;

        const created: Record<string, unknown>[] = [];
        for (const file of files) {
            const processed = await processUploadedImage(file);
            const inserted = await db
                .insert(gallerySectionPhotos)
                .values({
                    sectionKey,
                    filename: processed.filename,
                    originalName: file.name,
                    url: processed.webpUrl,
                    altText,
                    orderIndex: nextOrder,
                    originalUrl: processed.originalUrl,
                    webpUrl: processed.webpUrl,
                    avifUrl: processed.avifUrl,
                    storageFolder: processed.storageFolder,
                    size: processed.size,
                    mimeType: processed.mimeType,
                    width: processed.width,
                    height: processed.height,
                })
                .returning();
            const row = inserted[0];

            created.push({
                ...toGalleryPhotoApiRow(row),
                original_name: file.name,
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
        if (isPayloadTooLargeError(err)) {
            log.error('Upload payload exceeded configured limits', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: err.message,
            });
            return error(
                'Upload payload is too large. Please reduce file size or upload fewer files at once.',
                413
            );
        }

        if (isMultipartParsingError(err)) {
            log.error('Failed to parse multipart upload payload', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: err.message,
            });
            return error('Invalid upload payload. Please retry the upload.', 400);
        }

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

        if (isDatabaseSchemaError(err)) {
            log.error('Database schema error during upload', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: err.message,
            });
            return error('Gallery database schema is out of date. Please run migrations.', 500);
        }

        if (isS3UploadError(err)) {
            log.error('R2/S3 upload error', {
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey,
                errorMessage: err.message,
                errorName: err.name,
            });
            return error(
                'Cloud storage upload failed. Please retry in a moment or check storage configuration.',
                503
            );
        }

        log.error('Error uploading section photos', {
            route: '/api/gallery-sections/[sectionKey]/photos',
            sectionKey,
            errorMessage: err.message,
            errorName: err.name,
            error: err,
        });
        return error(
            'Failed to upload section photos. Please try again with smaller JPG/PNG/WebP files.',
            500
        );
    }
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/gallery-sections/[sectionKey]/photos',
});

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
