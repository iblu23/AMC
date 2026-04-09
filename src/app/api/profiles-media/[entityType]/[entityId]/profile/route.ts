import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { profilesMedia, staff } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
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
        const uploaded = form.get('image');
        const altText = String(form.get('alt_text') ?? '').trim() || null;

        if (!(uploaded instanceof File) || uploaded.size <= 0) {
            return NextResponse.json(
                { success: false, error: 'No image file uploaded' },
                { status: 400 }
            );
        }

        const processed = await processUploadedImage(uploaded);

        // Remove existing profile photo for this entity
        await db
            .delete(profilesMedia)
            .where(
                and(
                    eq(profilesMedia.entityType, entityType),
                    eq(profilesMedia.entityId, parsedEntityId),
                    eq(profilesMedia.mediaType, 'profile')
                )
            );

        // Insert new profile photo
        const [inserted] = await db
            .insert(profilesMedia)
            .values({
                entityType,
                entityId: parsedEntityId,
                mediaType: 'profile',
                url: processed.webpUrl,
                altText,
                orderIndex: 0,
            })
            .returning();

        // Sync image_url to the staff table so the frontend picks it up
        if (entityType === 'staff') {
            await db
                .update(staff)
                .set({ imageUrl: processed.webpUrl })
                .where(eq(staff.id, parsedEntityId));
        }

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: inserted.id,
                    entity_type: inserted.entityType,
                    entity_id: inserted.entityId,
                    media_type: inserted.mediaType,
                    url: inserted.url,
                    alt_text: inserted.altText,
                    order_index: inserted.orderIndex,
                    created_at: inserted.createdAt,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        if (error instanceof UnsupportedImageFormatError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 415 });
        }
        if (error instanceof ImageUploadValidationError) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }

        log.error('Error uploading profile photo', {
            route: '/api/profiles-media/[entityType]/[entityId]/profile',
            entityType,
            entityId,
            error: safeErrorMessage(error, 'Upload failed'),
        });

        return NextResponse.json(
            { success: false, error: 'Failed to process profile photo upload' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/profiles-media/[entityType]/[entityId]/profile',
});
