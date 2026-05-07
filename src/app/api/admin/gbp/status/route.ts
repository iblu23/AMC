/**
 * Google Business Profile — Status & NAP diff
 *
 * Returns current GBP connection status and NAP diff between
 * the site's clinic_nap_settings and what GBP reports.
 *
 * Full OAuth + GBP API integration requires GOOGLE_OAUTH_CLIENT_ID,
 * GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_MY_BUSINESS_ACCOUNT_ID env vars.
 *
 * @path /api/admin/gbp/status
 * @methods GET
 */

import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { clinicNapSettings } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GBP_CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID;
const GBP_CLIENT_SECRET = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
const GBP_ACCOUNT_ID = process.env.GOOGLE_MY_BUSINESS_ACCOUNT_ID;

function isGbpConfigured(): boolean {
    return Boolean(GBP_CLIENT_ID && GBP_CLIENT_SECRET && GBP_ACCOUNT_ID);
}

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const rows = await db.select().from(clinicNapSettings).where(eq(clinicNapSettings.id, 1));
        const nap = rows[0];

        const configured = isGbpConfigured();
        const connected = configured && Boolean(nap?.gbpRefreshTokenEnc);

        if (!configured) {
            return NextResponse.json({
                success: true,
                data: {
                    status: 'not_configured',
                    message:
                        'Set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_MY_BUSINESS_ACCOUNT_ID to enable GBP integration.',
                    connected: false,
                    lastSyncedAt: null,
                    napDiff: null,
                    photoCount: null,
                    lastPhotoDate: null,
                    last30DayReviews: null,
                    avgRating30Day: null,
                },
            });
        }

        logger.info('GBP status requested', { adminId: auth.user.id, connected });

        // photoCount, lastPhotoDate, last30DayReviews, avgRating30Day will be populated
        // from the GBP API once access token refresh is implemented.
        return NextResponse.json({
            success: true,
            data: {
                status: nap?.gbpSyncStatus ?? 'not_connected',
                connected,
                accountId: GBP_ACCOUNT_ID,
                locationId: nap?.gbpLocationId ?? null,
                lastSyncedAt: nap?.gbpLastSyncedAt ?? null,
                napDiff: nap?.gbpNapDiff ?? null,
                photoCount: null,
                lastPhotoDate: null,
                last30DayReviews: null,
                avgRating30Day: null,
            },
        });
    },
    { route: '/api/admin/gbp/status' }
);
