import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type UploadResultRow = Record<string, unknown>;
const MAX_UPLOAD_FILES = 100;

type PgLikeError = {
    code?: string;
    message?: string;
};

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

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const form = await request.formData();
        const files = form.getAll('images').filter((value): value is File => value instanceof File);
        const category = String(form.get('category') ?? 'gallery').trim();

        if (files.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No image files uploaded',
                },
                { status: 400 }
            );
        }

        if (files.length > MAX_UPLOAD_FILES) {
            return NextResponse.json(
                {
                    success: false,
                    error: `Maximum ${MAX_UPLOAD_FILES} files can be uploaded at once`,
                },
                { status: 400 }
            );
        }

        const created: UploadResultRow[] = [];

        for (const file of files) {
            const processed = await processUploadedImage(file);
            let rows: UploadResultRow[] = [];

            try {
                const insertWithExtendedMetadata = await query(
                    `INSERT INTO images (
                        filename, url, alt_text, category, size, mime_type, width, height,
                        original_name, original_url, webp_url, avif_url, storage_folder
                    )
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                     RETURNING *`,
                    [
                        processed.filename,
                        processed.webpUrl,
                        null,
                        category || null,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                        file.name,
                        processed.originalUrl,
                        processed.webpUrl,
                        processed.avifUrl,
                        processed.storageFolder,
                    ]
                );
                rows = insertWithExtendedMetadata.rows;
            } catch (insertError) {
                if (
                    !isMissingColumnError(insertError, 'original_name') &&
                    !isMissingColumnError(insertError, 'original_url') &&
                    !isMissingColumnError(insertError, 'webp_url') &&
                    !isMissingColumnError(insertError, 'avif_url') &&
                    !isMissingColumnError(insertError, 'storage_folder')
                ) {
                    throw insertError;
                }

                const insertLegacy = await query(
                    `INSERT INTO images (filename, url, alt_text, category, size, mime_type, width, height)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                     RETURNING *`,
                    [
                        processed.filename,
                        processed.webpUrl,
                        null,
                        category || null,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                    ]
                );
                rows = insertLegacy.rows;
            }

            created.push({
                ...rows[0],
                original_name: file.name,
                original_url: processed.originalUrl,
                webp_url: processed.webpUrl,
                avif_url: processed.avifUrl,
                storage_folder: processed.storageFolder,
            });
        }

        return NextResponse.json(
            {
                success: true,
                data: created,
            },
            { status: 201 }
        );
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json(
                {
                    success: false,
                    error: error.message,
                },
                { status: 415 }
            );
        }

        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json(
                {
                    success: false,
                    error: error.message,
                },
                { status: 400 }
            );
        }

        if (isStorageConfigError(error)) {
            return NextResponse.json(
                {
                    success: false,
                    error: safeErrorMessage(error, 'Storage service is currently unavailable'),
                },
                { status: 503 }
            );
        }

        log.error('Error uploading multiple images', {
            route: '/api/images/upload-multiple',
            error,
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to process image uploads',
            },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/images/upload-multiple' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
