import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { profilesMedia } from '@/db/schema';
import { and, asc, eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { requireAdminRole } from '../../../../_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(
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
        const body = (await request.json()) as { ids?: number[] };
        if (!Array.isArray(body.ids) || body.ids.length === 0) {
            return NextResponse.json(
                { success: false, error: 'ids array is required' },
                { status: 400 }
            );
        }

        for (let i = 0; i < body.ids.length; i++) {
            await db
                .update(profilesMedia)
                .set({ orderIndex: i })
                .where(eq(profilesMedia.id, body.ids[i]));
        }

        const updatedRows = await db
            .select()
            .from(profilesMedia)
            .where(
                and(
                    eq(profilesMedia.entityType, entityType),
                    eq(profilesMedia.entityId, parsedEntityId),
                    eq(profilesMedia.mediaType, 'desc')
                )
            )
            .orderBy(asc(profilesMedia.orderIndex));

        const data = updatedRows.map((row) => ({
            id: row.id,
            entity_type: row.entityType,
            entity_id: row.entityId,
            media_type: row.mediaType,
            url: row.url,
            alt_text: row.altText,
            order_index: row.orderIndex,
            created_at: row.createdAt,
        }));

        return NextResponse.json({ success: true, data });
    } catch (error) {
        log.error('Error reordering profiles media', {
            route: '/api/profiles-media/[entityType]/[entityId]/reorder',
            entityType,
            entityId,
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to reorder media' },
            { status: 500 }
        );
    }
}

export const PATCH = withErrorHandling(PATCHHandler, {
    route: '/api/profiles-media/[entityType]/[entityId]/reorder',
});
