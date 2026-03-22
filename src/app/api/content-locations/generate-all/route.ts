import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
    deleteAllGeneratedLocalSeoPages,
    generateAllLocalSeoPages,
} from '@/server/services/localSeoGenerationService';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        const report = await generateAllLocalSeoPages();

        revalidatePath('/sitemap.xml');

        log.info('Bulk local SEO generation completed', {
            requestId,
            route: '/api/content-locations/generate-all',
            adminId: auth.user.id,
            generatedAt: report.generatedAt,
            cities: report.targetCities.total,
            totals: report.totals,
        });

        return NextResponse.json(
            {
                success: true,
                data: report,
                message:
                    'Local SEO generation completed for approved and SEO-configured procedures, staff, news, and patient FAQ content.',
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (requestError) {
        log.error('Bulk local SEO generation failed', {
            requestId,
            route: '/api/content-locations/generate-all',
            error: requestError instanceof Error ? requestError.message : 'Unknown error',
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to generate local SEO pages',
            },
            {
                status: 500,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/content-locations/generate-all' });

async function DELETEHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    const permanent = request.nextUrl.searchParams.get('permanent') === '1';

    if (permanent && auth.user.role !== 'superadmin') {
        return NextResponse.json(
            {
                success: false,
                error: 'Only superadmin can permanently delete all generated pages',
            },
            {
                status: 403,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }

    try {
        const report = await deleteAllGeneratedLocalSeoPages({
            adminId: auth.user.id,
            permanent,
        });

        revalidatePath('/sitemap.xml');

        log.info('Bulk local SEO deletion completed', {
            requestId,
            route: '/api/content-locations/generate-all',
            adminId: auth.user.id,
            mode: report.mode,
            deleted: report.deleted,
        });

        return NextResponse.json(
            {
                success: true,
                data: report,
                message:
                    report.mode === 'permanent'
                        ? `Permanently deleted ${report.deleted} generated Local SEO pages.`
                        : `Moved ${report.deleted} generated Local SEO pages to trash.`,
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (requestError) {
        log.error('Bulk local SEO deletion failed', {
            requestId,
            route: '/api/content-locations/generate-all',
            error: requestError instanceof Error ? requestError.message : 'Unknown error',
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to delete generated local SEO pages',
            },
            {
                status: 500,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/content-locations/generate-all' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
