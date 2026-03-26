import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { founderPhotos, staff } from '@/db/schema';
import { asc, eq, sql } from 'drizzle-orm';
import { requireFounderPhotosManage } from './auth';
import { toFounderPhotoApiRow } from './_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { safeErrorMessage } from '@/server/utils/safeError';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function GETHandler(_request: NextRequest) {
    try {
        const rows = await db
            .select({
                photo: founderPhotos,
                staffName: staff.name,
                staffTitle: staff.title,
            })
            .from(founderPhotos)
            .leftJoin(staff, eq(founderPhotos.staffId, staff.id))
            .orderBy(asc(founderPhotos.orderIndex));

        return success(
            rows.map((row) => ({
                ...toFounderPhotoApiRow(row.photo),
                staff_name: row.staffName,
                staff_title: row.staffTitle,
            }))
        );
    } catch (err) {
        log.error('Error fetching founder photos', {
            error: err,
            route: '/api/founder-photos',
        });
        return error('Failed to fetch founder photos', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/founder-photos' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireFounderPhotosManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const contentType = request.headers.get('content-type') ?? '';

        if (!contentType.includes('multipart/form-data')) {
            return error('Expected multipart/form-data', 400);
        }

        const formData = await request.formData();
        const file = formData.get('file');

        if (!file || !(file instanceof File)) {
            return error('No file provided', 400);
        }

        const staffIdRaw = formData.get('staff_id');
        const staffId = staffIdRaw ? parseInt(String(staffIdRaw), 10) : null;
        const displayName = formData.get('display_name')
            ? String(formData.get('display_name')).trim()
            : null;
        const displayTitle = formData.get('display_title')
            ? String(formData.get('display_title')).trim()
            : null;
        const altText = formData.get('alt_text') ? String(formData.get('alt_text')).trim() : null;
        const caption = formData.get('caption') ? String(formData.get('caption')).trim() : null;
        const isFeatured = formData.get('is_featured') === '1' ? 1 : 0;

        if (staffId !== null && (isNaN(staffId) || staffId <= 0)) {
            return error('Invalid staff_id', 400);
        }

        if (staffId !== null) {
            const staffExists = await db
                .select({ id: staff.id })
                .from(staff)
                .where(eq(staff.id, staffId))
                .limit(1);
            if (!staffExists[0]) {
                return error('Staff member not found', 404);
            }
        }

        const maxOrder = await db
            .select({ maxIdx: sql<number>`COALESCE(MAX(order_index), -1)` })
            .from(founderPhotos);
        const nextOrder = (maxOrder[0]?.maxIdx ?? -1) + 1;

        const processed = await processUploadedImage(file);

        const insertedRows = await db
            .insert(founderPhotos)
            .values({
                staffId,
                displayName,
                displayTitle,
                filename: processed.filename,
                url: processed.webpUrl,
                thumbnailUrl: processed.thumbnailUrl,
                originalName: file.name,
                originalUrl: processed.originalUrl,
                webpUrl: processed.webpUrl,
                avifUrl: processed.avifUrl,
                storageFolder: processed.storageFolder,
                altText,
                caption,
                orderIndex: nextOrder,
                isFeatured,
                isActive: 1,
                size: processed.size,
                mimeType: processed.mimeType,
                width: processed.width,
                height: processed.height,
            })
            .returning();

        return Response.json(
            { success: true, data: toFounderPhotoApiRow(insertedRows[0]) },
            { status: 201 }
        );
    } catch (err) {
        if (err instanceof UnsupportedImageFormatError) {
            return error(err.message, 400);
        }
        if (err instanceof ImageUploadValidationError) {
            return error(err.message, 400);
        }

        log.error('Error uploading founder photo', {
            error: err,
            route: '/api/founder-photos',
            message: safeErrorMessage(err, 'Failed to upload founder photo'),
        });
        return error('Failed to upload founder photo', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/founder-photos' });
