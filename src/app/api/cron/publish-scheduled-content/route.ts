/**
 * Cron: Publish Scheduled Local SEO Content
 *
 * Publishes content_locations whose scheduled_publish_at ≤ NOW
 * and unpublishes those whose auto_expire_at ≤ NOW.
 *
 * Must be called by Vercel Cron or an external scheduler.
 * Protected by CRON_SECRET env var (Bearer token).
 *
 * @path /api/cron/publish-scheduled-content
 * @methods POST
 */

import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNotNull, lte, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db/drizzle';
import { contentLocations } from '@/db/schema';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function verifyCronAuth(request: NextRequest): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) return false;
    const auth = request.headers.get('authorization') ?? '';
    return auth === `Bearer ${secret}`;
}

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        if (!verifyCronAuth(request)) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        const now = new Date();

        const [published, expired] = await Promise.all([
            db
                .update(contentLocations)
                .set({
                    isPublished: 1,
                    publishedAt: now,
                    scheduledPublishAt: null,
                    updatedAt: now,
                })
                .where(
                    and(
                        eq(contentLocations.isPublished, 0),
                        isNotNull(contentLocations.scheduledPublishAt),
                        lte(contentLocations.scheduledPublishAt, sql`NOW()`)
                    )
                )
                .returning({ id: contentLocations.id }),

            db
                .update(contentLocations)
                .set({
                    isPublished: 0,
                    updatedAt: now,
                })
                .where(
                    and(
                        eq(contentLocations.isPublished, 1),
                        isNotNull(contentLocations.autoExpireAt),
                        lte(contentLocations.autoExpireAt, sql`NOW()`)
                    )
                )
                .returning({ id: contentLocations.id }),
        ]);

        if (published.length > 0 || expired.length > 0) {
            revalidatePath('/sitemap.xml');
        }

        logger.info('Scheduled content cron completed', {
            published: published.length,
            expired: expired.length,
            runAt: now.toISOString(),
        });

        return NextResponse.json({
            success: true,
            data: {
                published: published.length,
                expired: expired.length,
                runAt: now.toISOString(),
            },
        });
    },
    { route: '/api/cron/publish-scheduled-content' }
);
