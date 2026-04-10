import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { profilesMedia, staff } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { requireAdminRole } from '../../../_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const parsedId = Number.parseInt(id, 10);
    if (!Number.isFinite(parsedId) || parsedId <= 0) {
        return NextResponse.json({ success: false, error: 'Invalid ID' }, { status: 400 });
    }

    try {
        // Fetch the record before deletion to check if we need to clear staff.image_url
        const [existing] = await db
            .select()
            .from(profilesMedia)
            .where(eq(profilesMedia.id, parsedId))
            .limit(1);

        if (!existing) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        await db.delete(profilesMedia).where(eq(profilesMedia.id, parsedId));

        // If this was a staff profile photo, clear the synced image_url
        if (existing.entityType === 'staff' && existing.mediaType === 'profile') {
            await db.update(staff).set({ imageUrl: null }).where(eq(staff.id, existing.entityId));
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        log.error('Error deleting profiles media', {
            route: '/api/profiles-media/item/[id]',
            id: parsedId,
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete media' },
            { status: 500 }
        );
    }
}

async function PATCHHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const parsedId = Number.parseInt(id, 10);
    if (!Number.isFinite(parsedId) || parsedId <= 0) {
        return NextResponse.json({ success: false, error: 'Invalid ID' }, { status: 400 });
    }

    try {
        const body = (await request.json()) as { alt_text?: string; order_index?: number };
        const updates: Record<string, unknown> = {};

        if (typeof body.alt_text === 'string') {
            updates.altText = body.alt_text;
        }
        if (typeof body.order_index === 'number') {
            updates.orderIndex = body.order_index;
        }

        if (Object.keys(updates).length === 0) {
            return NextResponse.json(
                { success: false, error: 'No valid fields to update' },
                { status: 400 }
            );
        }

        const [updated] = await db
            .update(profilesMedia)
            .set(updates)
            .where(eq(profilesMedia.id, parsedId))
            .returning();

        if (!updated) {
            return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            data: {
                id: updated.id,
                entity_type: updated.entityType,
                entity_id: updated.entityId,
                media_type: updated.mediaType,
                url: updated.url,
                alt_text: updated.altText,
                order_index: updated.orderIndex,
                created_at: updated.createdAt,
            },
        });
    } catch (error) {
        log.error('Error updating profiles media', {
            route: '/api/profiles-media/item/[id]',
            id: parsedId,
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to update media' },
            { status: 500 }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/profiles-media/item/[id]' });
export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/profiles-media/item/[id]' });
