import { NextRequest, NextResponse } from 'next/server';
import { db, error, query, success } from '@/db/drizzle';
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
import { applySemiStaticContentCaching, determineGalleryCacheTier } from '@/lib/caching/tieredCaching';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type PgLikeError = {
    code?: string;
    message?: string;
};

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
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
    thumbnail_url: string | null;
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

type GalleryPhotoInsertRow = {
    id: number;
    section_key: string;
    filename?: string | null;
    original_name?: string | null;
    url: string;
    thumbnail_url?: string | null;
    alt_text: string | null;
    order_index: number;
    original_url?: string | null;
    webp_url?: string | null;
    avif_url?: string | null;
    storage_folder?: string | null;
    size: number | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    created_at: string;
};

async function insertSectionPhotoWithCompatibility(input: {
    sectionKey: string;
    file: File;
    altText: string | null;
    orderIndex: number;
    processed: Awaited<ReturnType<typeof processUploadedImage>>;
}): Promise<GalleryPhotoInsertRow> {
    try {
        const result = await query<GalleryPhotoInsertRow>(
            `INSERT INTO gallery_section_photos (
                section_key,
                filename,
                original_name,
                url,
                thumbnail_url,
                alt_text,
                order_index,
                original_url,
                webp_url,
                avif_url,
                storage_folder,
                size,
                mime_type,
                width,
                height
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
            ) RETURNING
                id,
                section_key,
                filename,
                original_name,
                url,
                thumbnail_url,
                alt_text,
                order_index,
                original_url,
                webp_url,
                avif_url,
                storage_folder,
                size,
                mime_type,
                width,
                height,
                created_at::text AS created_at`,
            [
                input.sectionKey,
                input.processed.filename,
                input.file.name,
                input.processed.webpUrl,
                input.processed.thumbnailUrl,
                input.altText,
                input.orderIndex,
                input.processed.originalUrl,
                input.processed.webpUrl,
                input.processed.avifUrl,
                input.processed.storageFolder,
                input.processed.size,
                input.processed.mimeType,
                input.processed.width,
                input.processed.height,
            ]
        );

        return result.rows[0];
    } catch (insertError) {
        if (
            !isMissingColumnError(insertError, 'thumbnail_url') &&
            !isMissingColumnError(insertError, 'filename') &&
            !isMissingColumnError(insertError, 'original_name') &&
            !isMissingColumnError(insertError, 'original_url') &&
            !isMissingColumnError(insertError, 'webp_url') &&
            !isMissingColumnError(insertError, 'avif_url') &&
            !isMissingColumnError(insertError, 'storage_folder')
        ) {
            throw insertError;
        }

        log.warn('Gallery photo insert falling back to legacy schema compatibility mode', {
            route: '/api/gallery-sections/[sectionKey]/photos',
            sectionKey: input.sectionKey,
        });

        const result = await query<GalleryPhotoInsertRow>(
            `INSERT INTO gallery_section_photos (
                section_key,
                url,
                alt_text,
                order_index,
                size,
                mime_type,
                width,
                height
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8
            ) RETURNING
                id,
                section_key,
                url,
                NULL::text AS thumbnail_url,
                alt_text,
                order_index,
                size,
                mime_type,
                width,
                height,
                created_at::text AS created_at`,
            [
                input.sectionKey,
                input.processed.webpUrl,
                input.altText,
                input.orderIndex,
                input.processed.size,
                input.processed.mimeType,
                input.processed.width,
                input.processed.height,
            ]
        );

        const row = result.rows[0];
        return {
            id: row.id,
            section_key: row.section_key,
            filename: input.processed.filename,
            original_name: input.file.name,
            url: row.url,
            thumbnail_url: input.processed.thumbnailUrl,
            alt_text: row.alt_text,
            order_index: row.order_index,
            original_url: input.processed.originalUrl,
            webp_url: input.processed.webpUrl,
            avif_url: input.processed.avifUrl,
            storage_folder: input.processed.storageFolder,
            size: row.size,
            mime_type: row.mime_type,
            width: row.width,
            height: row.height,
            created_at: row.created_at,
        };
    }
}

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
                COALESCE(gsp.avif_url, gsp.webp_url, gsp.thumbnail_url, gsp.url, gsp.original_url) AS url,
                COALESCE(gsp.thumbnail_url, gsp.webp_url, gsp.avif_url, gsp.url, gsp.original_url) AS thumbnail_url,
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
            const cacheTier = determineGalleryCacheTier(sectionKey);
            
            // Build response directly (don't use success() helper which returns a Response object)
            const nextResponse = NextResponse.json({ success: true, data: photos });
            
            // Apply appropriate caching based on content type
            if (cacheTier === 'semi-static') {
                return applySemiStaticContentCaching(nextResponse, {
                    revalidateSeconds: 1800, // 30 minutes
                    browserMaxAgeSeconds: 300, // 5 minutes
                    staleWhileRevalidateSeconds: 600, // 10 minutes
                });
            } else if (cacheTier === 'static') {
                return applySemiStaticContentCaching(nextResponse, {
                    revalidateSeconds: 86400, // 24 hours
                    browserMaxAgeSeconds: 3600, // 1 hour
                    staleWhileRevalidateSeconds: 86400, // 24 hours
                });
            }
            
            return nextResponse;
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

        const cacheTier = determineGalleryCacheTier(sectionKey);
        
        // Build response directly (don't use success() helper which returns a Response object)
        const nextResponse = NextResponse.json({ success: true, data: photos });
        
        // Apply appropriate caching even for empty responses
        if (cacheTier === 'semi-static') {
            return applySemiStaticContentCaching(nextResponse, {
                revalidateSeconds: 1800, // 30 minutes
                browserMaxAgeSeconds: 300, // 5 minutes
                staleWhileRevalidateSeconds: 600, // 10 minutes
            });
        } else if (cacheTier === 'static') {
            return applySemiStaticContentCaching(nextResponse, {
                revalidateSeconds: 86400, // 24 hours
                browserMaxAgeSeconds: 3600, // 1 hour
                staleWhileRevalidateSeconds: 86400, // 24 hours
            });
        }
        
        return nextResponse;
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
            const row = await insertSectionPhotoWithCompatibility({
                sectionKey,
                file,
                altText,
                orderIndex: nextOrder,
                processed,
            });

            created.push({
                ...row,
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
