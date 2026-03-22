import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
import { siteSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const rows = await db
            .select({ value: siteSettings.value })
            .from(siteSettings)
            .where(eq(siteSettings.key, 'testimonials_total_review_count'))
            .limit(1);

        const totalReviewCount = rows[0]?.value ? Number(rows[0].value) : null;

        return success({ totalReviewCount });
    } catch (e) {
        log.error('Error fetching testimonial settings', {
            route: '/api/testimonials/settings',
            error: e,
        });
        return error('Failed to fetch testimonial settings', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/testimonials/settings' });

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as Record<string, unknown>;

        const totalReviewCount = Number(body.totalReviewCount);
        if (!Number.isFinite(totalReviewCount) || totalReviewCount < 0) {
            return error('totalReviewCount must be a non-negative number', 400);
        }

        const value = String(Math.round(totalReviewCount));

        const existing = await db
            .select({ id: siteSettings.id })
            .from(siteSettings)
            .where(eq(siteSettings.key, 'testimonials_total_review_count'))
            .limit(1);

        if (existing[0]) {
            await db
                .update(siteSettings)
                .set({ value, updatedAt: new Date() })
                .where(eq(siteSettings.key, 'testimonials_total_review_count'));
        } else {
            await db.insert(siteSettings).values({
                key: 'testimonials_total_review_count',
                value,
            });
        }

        return success({ totalReviewCount: Number(value) });
    } catch (e) {
        log.error('Error updating testimonial settings', {
            route: '/api/testimonials/settings',
            error: e,
        });
        return error('Failed to update testimonial settings', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/testimonials/settings' });
