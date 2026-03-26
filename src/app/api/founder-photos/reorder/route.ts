import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { founderPhotos } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { requireFounderPhotosManage } from '../auth';
import { toFounderPhotoApiRow } from '../_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(request: NextRequest) {
    const auth = await requireFounderPhotosManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { ids?: number[] };

        if (!Array.isArray(body.ids) || body.ids.length === 0) {
            return error('ids array is required', 400);
        }

        const ids = body.ids;

        if (!ids.every((id) => typeof id === 'number' && Number.isInteger(id) && id > 0)) {
            return error('All ids must be positive integers', 400);
        }

        await db.transaction(async (tx) => {
            for (let i = 0; i < ids.length; i++) {
                await tx
                    .update(founderPhotos)
                    .set({ orderIndex: i, updatedAt: new Date() })
                    .where(eq(founderPhotos.id, ids[i]));
            }
        });

        const updated = await db
            .select()
            .from(founderPhotos)
            .orderBy(asc(founderPhotos.orderIndex));

        return success(updated.map(toFounderPhotoApiRow));
    } catch (err) {
        log.error('Error reordering founder photos', {
            error: err,
            route: '/api/founder-photos/reorder',
        });
        return error('Failed to reorder founder photos', 500);
    }
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/founder-photos/reorder' });
