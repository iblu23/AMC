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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isStorageConfigError(error: unknown): error is Error {
    return (
        error instanceof Error && error.message.includes('Cloud image storage is not configured')
    );
}

export async function POST(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const form = await request.formData();
        const uploaded = form.get('image');
        const category = String(form.get('category') ?? 'gallery').trim();
        const altTextValue = String(form.get('alt_text') ?? '').trim();
        const altText = altTextValue.length > 0 ? altTextValue : null;

        if (!(uploaded instanceof File) || uploaded.size <= 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No image file uploaded',
                },
                { status: 400 }
            );
        }

        const processed = await processUploadedImage(uploaded);

        const { rows } = await query(
            `INSERT INTO images (filename, url, alt_text, category, size, mime_type, width, height)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                processed.filename,
                processed.webpUrl,
                altText,
                category || null,
                processed.size,
                processed.mimeType,
                processed.width,
                processed.height,
            ]
        );

        return NextResponse.json(
            {
                success: true,
                data: {
                    ...rows[0],
                    original_name: uploaded.name,
                    original_url: processed.originalUrl,
                    webp_url: processed.webpUrl,
                    avif_url: processed.avifUrl,
                    storage_folder: processed.storageFolder,
                },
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
                    error: error.message,
                },
                { status: 503 }
            );
        }

        log.error('Error uploading image', {
            route: '/api/images/upload',
            error,
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to process image upload',
            },
            { status: 500 }
        );
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
