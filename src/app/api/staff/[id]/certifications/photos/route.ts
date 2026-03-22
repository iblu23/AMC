import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PERMISSIONS, requirePermission } from '../../../auth';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getCertificationCategory(staffId: number): string {
    return `staff-certification-${staffId}`;
}

function isMissingColumnError(error: unknown, columnName: string): boolean {
    if (!error || typeof error !== 'object') return false;
    const candidate = error as { code?: string; message?: string };
    if (candidate.code === '42703') return true;
    return (candidate.message || '').toLowerCase().includes(columnName.toLowerCase());
}

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    if (Number.isNaN(staffId)) {
        return NextResponse.json({ success: false, error: 'Invalid staff ID' }, { status: 400 });
    }

    try {
        const category = getCertificationCategory(staffId);
        const result = await query(
            `SELECT id, filename, url, alt_text, category, size, mime_type, width, height, created_at as "createdAt"
             FROM images
             WHERE category = $1
             ORDER BY created_at DESC`,
            [category]
        );

        const photos = result.rows.map((row) => ({
            id: row.id,
            url: row.url,
            alt_text: row.alt_text,
            filename: row.filename,
            order_index: 0,
            size: row.size,
            mime_type: row.mime_type,
            width: row.width,
            height: row.height,
        }));

        return NextResponse.json({ success: true, data: photos });
    } catch (error) {
        log.error('Error fetching certification photos', { staffId, error });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch photos' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff/[id]/certifications/photos' });

async function POSTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    if (Number.isNaN(staffId)) {
        return NextResponse.json({ success: false, error: 'Invalid staff ID' }, { status: 400 });
    }

    try {
        const form = await request.formData();
        const uploadedFiles = form.getAll('photos') as File[];

        if (uploadedFiles.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No photos uploaded' },
                { status: 400 }
            );
        }

        const category = getCertificationCategory(staffId);
        const insertedPhotos: Array<{
            id: number;
            url: string;
            alt_text: string | null;
            filename: string;
            order_index: number;
            size: number;
            mime_type: string;
            width: number | null;
            height: number | null;
        }> = [];

        for (const uploaded of uploadedFiles) {
            if (!(uploaded instanceof File) || uploaded.size <= 0) continue;

            const processed = await processUploadedImage(uploaded);

            let rows: Record<string, unknown>[] = [];
            try {
                const insertResult = await query(
                    `INSERT INTO images (filename, url, alt_text, category, size, mime_type, width, height, original_name, original_url, webp_url, avif_url, storage_folder)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                     RETURNING id, filename, url, alt_text, category, size, mime_type, width, height`,
                    [
                        processed.filename,
                        processed.webpUrl,
                        null,
                        category,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                        uploaded.name,
                        processed.originalUrl,
                        processed.webpUrl,
                        processed.avifUrl,
                        processed.storageFolder,
                    ]
                );
                rows = insertResult.rows;
            } catch (insertError) {
                // Fallback for legacy schema without extra columns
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
                     RETURNING id, filename, url, alt_text, category, size, mime_type, width, height`,
                    [
                        processed.filename,
                        processed.webpUrl,
                        null,
                        category,
                        processed.size,
                        processed.mimeType,
                        processed.width,
                        processed.height,
                    ]
                );
                rows = insertLegacy.rows;
            }

            if (rows[0]) {
                insertedPhotos.push({
                    id: rows[0].id as number,
                    url: rows[0].url as string,
                    alt_text: rows[0].alt_text as string | null,
                    filename: rows[0].filename as string,
                    order_index: 0,
                    size: rows[0].size as number,
                    mime_type: rows[0].mime_type as string,
                    width: rows[0].width as number | null,
                    height: rows[0].height as number | null,
                });
            }
        }

        return NextResponse.json({ success: true, data: insertedPhotos }, { status: 201 });
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 415 });
        }
        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }

        log.error('Error uploading certification photos', { staffId, error });
        return NextResponse.json(
            { success: false, error: 'Failed to upload photos' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/staff/[id]/certifications/photos' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
