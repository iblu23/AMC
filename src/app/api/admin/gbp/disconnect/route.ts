/**
 * Google Business Profile — Disconnect
 *
 * Clears the stored OAuth refresh token, revoking the GBP integration.
 *
 * @path /api/admin/gbp/disconnect
 * @methods POST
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

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        await db
            .update(clinicNapSettings)
            .set({
                gbpRefreshTokenEnc: null,
                gbpSyncStatus: 'not_connected',
                gbpLastSyncedAt: null,
                gbpNapDiff: null,
                updatedAt: new Date(),
                updatedBy: auth.user.id,
            })
            .where(eq(clinicNapSettings.id, 1));

        logger.info('GBP integration disconnected', { adminId: auth.user.id });

        return NextResponse.json({ success: true, data: { connected: false } });
    },
    { route: '/api/admin/gbp/disconnect' }
);
