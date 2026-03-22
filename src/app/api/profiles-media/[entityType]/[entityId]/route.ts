import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { profilesMedia } from '@/db/schema';
import { and, asc, eq } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(
    _request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        const parsedEntityId = Number.parseInt(entityId, 10);

        const profilePhotos = await db
            .select()
            .from(profilesMedia)
            .where(
                and(
                    eq(profilesMedia.entityType, entityType),
                    eq(profilesMedia.entityId, parsedEntityId),
                    eq(profilesMedia.mediaType, 'profile')
                )
            )
            .orderBy(asc(profilesMedia.orderIndex));

        const descPhotos = await db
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

        const toApi = (row: typeof profilesMedia.$inferSelect) => ({
            id: row.id,
            entity_type: row.entityType,
            entity_id: row.entityId,
            media_type: row.mediaType,
            url: row.url,
            alt_text: row.altText,
            order_index: row.orderIndex,
            created_at: row.createdAt,
        });

        return success({
            profilePhoto: profilePhotos[0] ? toApi(profilePhotos[0]) : null,
            descPhotos: descPhotos.map(toApi),
        });
    } catch (e) {
        log.error('Error fetching profiles media', {
            route: '/api/profiles-media/[entityType]/[entityId]',
            error: e,
        });
        return error('Failed to fetch profiles media', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/profiles-media/[entityType]/[entityId]' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
