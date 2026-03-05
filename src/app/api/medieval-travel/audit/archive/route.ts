import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { archiveRequestSchema, mapArchiveResult } from '@/domains/medieval-travel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const body = await request.json().catch(() => ({}));
        const parsed = archiveRequestSchema.parse(body);

        const result = await query<{ moved_rows: number }>(
            `SELECT archive_medieval_travel_audit($1)::int AS moved_rows`,
            [parsed.retentionDays]
        );

        return NextResponse.json({
            success: true,
            data: mapArchiveResult(
                (result.rows[0] as Record<string, unknown>) ?? {},
                parsed.retentionDays
            ),
        });
    },
    { route: '/api/medieval-travel/audit/archive' }
);
