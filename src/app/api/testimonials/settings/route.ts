import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { rows } = await query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'testimonials_total_review_count'"
        );

        const totalReviewCount = rows[0]?.setting_value ? Number(rows[0].setting_value) : null;

        return success({ totalReviewCount });
    } catch (e) {
        log.error('Error fetching testimonial settings', {
            route: '/api/testimonials/settings',
            error: e,
        });
        return error('Failed to fetch testimonial settings', 500);
    }
}

export async function PUT(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as Record<string, unknown>;

        const totalReviewCount = Number(body.totalReviewCount);
        if (!Number.isFinite(totalReviewCount) || totalReviewCount < 0) {
            return error('totalReviewCount must be a non-negative number', 400);
        }

        const value = String(Math.round(totalReviewCount));

        const { rows: existing } = await query(
            "SELECT id FROM site_settings WHERE setting_key = 'testimonials_total_review_count'"
        );

        if (existing[0]) {
            await query(
                "UPDATE site_settings SET setting_value = $1, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'testimonials_total_review_count'",
                [value]
            );
        } else {
            await query(
                "INSERT INTO site_settings (setting_key, setting_value) VALUES ('testimonials_total_review_count', $1)",
                [value]
            );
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
