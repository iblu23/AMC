import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
    executeGatedGeneration,
    isManualSelectionQueueAvailable,
} from '@/server/services/localSeoManualSelectionService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/local-seo/selections/generate
 * Execute gated generation for all confirmed selections.
 * Only selections where all three parameters are confirmed will be processed.
 */
async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        const available = await isManualSelectionQueueAvailable();
        if (!available) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Manual selection queue not available. Please run database migrations.',
                    code: 'SCHEMA_NOT_READY',
                },
                { status: 503, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
            );
        }

        const report = await executeGatedGeneration();

        revalidatePath('/sitemap.xml');

        log.info('Gated local SEO generation completed', {
            requestId,
            route: '/api/local-seo/selections/generate',
            adminId: auth.user.id,
            generatedAt: report.generatedAt,
            totalQueued: report.totalQueued,
            confirmedCount: report.confirmedCount,
            generatedCount: report.generatedCount,
            failedCount: report.failedCount,
        });

        return NextResponse.json(
            {
                success: true,
                data: report,
                message: report.generatedCount > 0
                    ? `Generated ${report.generatedCount} pages from confirmed selections (${report.skippedCount} already existed, ${report.failedCount} failed)`
                    : report.confirmedCount === 0
                        ? 'No confirmed selections ready for generation. Please confirm doctor, procedure, and location for your selections first.'
                        : `All ${report.confirmedCount} confirmed selections already exist (no new pages created)`,
            },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        log.error('Gated generation failed', {
            requestId,
            route: '/api/local-seo/selections/generate',
            error: error instanceof Error ? error.message : 'Unknown error',
        });

        return NextResponse.json(
            { success: false, error: 'Gated generation failed' },
            { status: 500, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/api/local-seo/selections/generate' });
export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
