import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { profilesMedia } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { requireAdminRole } from '../../../../_lib/adminAuth';
import {
    ImageUploadValidationError,
    processUploadedImage,
    UnsupportedImageFormatError,
} from '@/server/services/imageUploadProcessing';
import { safeErrorMessage } from '@/server/utils/safeError';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { entityType, entityId } = await params;
    const parsedEntityId = Number.parseInt(entityId, 10);
    if (!Number.isFinite(parsedEntityId) || parsedEntityId <= 0) {
        return NextResponse.json({ success: false, error: 'Invalid entity ID' }, { status: 400 });
    }

    try {
        const form = await request.formData();
        const files = form.getAll('images');
        const altText = String(form.get('alt_text') ?? '').trim() || null;

        const imageFiles = files.filter((f): f is File => f instanceof File && f.size > 0);

        if (imageFiles.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No image files uploaded' },
                { status: 400 }
            );
        }

        // Get current max order index
        const [maxOrderRow] = await db
            .select({ maxOrder: sql<number>`COALESCE(MAX(${profilesMedia.orderIndex}), -1)` })
            .from(profilesMedia)
            .where(
                and(
                    eq(profilesMedia.entityType, entityType),
                    eq(profilesMedia.entityId, parsedEntityId),
                    eq(profilesMedia.mediaType, 'desc')
                )
            );

        let nextOrder = (maxOrderRow?.maxOrder ?? -1) + 1;
        const insertedItems = [];

        for (const file of imageFiles) {
            const processed = await processUploadedImage(file);

            const [inserted] = await db
                .insert(profilesMedia)
                .values({
                    entityType,
                    entityId: parsedEntityId,
                    mediaType: 'desc',
                    url: processed.webpUrl,
                    altText,
                    orderIndex: nextOrder,
                })
                .returning();

            insertedItems.push({
                id: inserted.id,
                entity_type: inserted.entityType,
                entity_id: inserted.entityId,
                media_type: inserted.mediaType,
                url: inserted.url,
                alt_text: inserted.altText,
                order_index: inserted.orderIndex,
                created_at: inserted.createdAt,
            });

            nextOrder += 1;
        }

        return NextResponse.json({ success: true, data: insertedItems }, { status: 201 });
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 415 });
        }
        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }

        log.error('Error uploading desc photos', {
            route: '/api/profiles-media/[entityType]/[entityId]/desc',
            entityType,
            entityId,
            error: safeErrorMessage(error, 'Upload failed'),
        });

        return NextResponse.json(
            { success: false, error: 'Failed to process photo upload' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/profiles-media/[entityType]/[entityId]/desc',
});
