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
        const errorMessage = requestError instanceof Error ? requestError.message : 'Unknown error';
        // DrizzleQueryError wraps the real pg error in .cause — unwrap it for the real code
        const cause = (requestError as { cause?: { code?: string; message?: string } }).cause;
        const errorCode =
            (requestError as { code?: string }).code ??
            cause?.code ??
            'UNKNOWN';
        const causeMessage = cause?.message;

        log.error('Bulk local SEO generation failed', {
            requestId,
            route: '/api/content-locations/generate-all',
            error: errorMessage,
            causeMessage,
            errorCode,
            stack: requestError instanceof Error ? requestError.stack : undefined,
        });

        // Provide more specific error messages for common issues
        let userMessage = 'Failed to generate local SEO pages';
        let statusCode = 500;

        if (errorCode === '42P01' || errorMessage.includes('does not exist')) {
            userMessage = 'Database schema error: Required tables are missing. Please run database migrations.';
            statusCode = 503;
        } else if (errorCode === '42703' || errorMessage.includes('undefined column')) {
            userMessage = 'Database schema error: Required columns are missing. Please run database migrations.';
            statusCode = 503;
        } else if (errorCode === '23503' || errorMessage.includes('foreign key')) {
            userMessage = 'Data integrity error: Referenced records not found.';
            statusCode = 422;
        } else if (errorCode === '23505' || errorMessage.includes('unique constraint')) {
            userMessage = 'Duplicate entry detected.';
            statusCode = 409;
        } else if (errorMessage.includes('connection') || errorMessage.includes('timeout')) {
            userMessage = 'Database connection error. Please try again.';
            statusCode = 503;
        }

        return NextResponse.json(
            {
                success: false,
                error: userMessage,
                details: causeMessage ?? errorMessage,
                code: errorCode,
            },
            {
                status: statusCode,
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
