import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { generateDoctorProcedureLandingPages } from '@/server/services/localSeoGenerationService';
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
        log.info('Starting doctor-procedure landing pages generation', {
            requestId,
            route: '/api/doctor-procedure-landing-pages/generate',
            adminId: auth.user.id,
        });

        const report = await generateDoctorProcedureLandingPages();

        revalidatePath('/sitemap.xml');

        log.info('Doctor-procedure landing pages generation completed', {
            requestId,
            route: '/api/doctor-procedure-landing-pages/generate',
            adminId: auth.user.id,
            generatedAt: report.generatedAt,
            locationsProcessed: report.locationsProcessed,
            tripletsPlanned: report.tripletsPlanned,
            created: report.created,
            existing: report.existing,
            skipped: report.skipped,
        });

        return NextResponse.json(
            {
                success: true,
                data: report,
                message: report.created > 0
                    ? `Generated ${report.created} new doctor-procedure landing pages (${report.existing} already existed, ${report.skipped} skipped)`
                    : report.existing > 0
                        ? `All ${report.existing} possible landing pages already exist (no new pages created)`
                        : 'No landing pages to generate. Ensure locations, staff, procedures, and staff-procedure assignments are configured.',
            },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const errorCode = (error as { code?: string }).code ?? 'UNKNOWN';

        log.error('Doctor-procedure landing pages generation failed', {
            requestId,
            route: '/api/doctor-procedure-landing-pages/generate',
            adminId: auth.user.id,
            error: errorMessage,
            errorCode,
            stack: error instanceof Error ? error.stack : undefined,
        });

        // Provide specific error messages for common database issues
        let userMessage = 'Failed to generate doctor-procedure landing pages';
        let statusCode = 500;

        if (errorCode === '42P01' || errorMessage.includes('does not exist')) {
            userMessage = 'Database schema error: Required tables are missing. Please run database migrations.';
            statusCode = 503;
        } else if (errorCode === '42703' || errorMessage.includes('undefined column')) {
            userMessage = 'Database schema error: Required columns are missing. Please run database migrations.';
            statusCode = 503;
        } else if (errorCode === '23503' || errorMessage.includes('foreign key')) {
            userMessage = 'Data integrity error: Referenced records not found. Please verify staff, procedures, and locations are properly configured.';
            statusCode = 422;
        } else if (errorCode === '23505' || errorMessage.includes('unique constraint')) {
            userMessage = 'Duplicate entry detected. Some landing pages may already exist.';
            statusCode = 409;
        } else if (errorMessage.includes('connection') || errorMessage.includes('timeout')) {
            userMessage = 'Database connection error. Please try again.';
            statusCode = 503;
        }

        return NextResponse.json(
            {
                success: false,
                error: userMessage,
                details: errorMessage,
                code: errorCode,
            },
            {
                status: statusCode,
                headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' },
            }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/doctor-procedure-landing-pages/generate',
});

export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const DELETE = methodNotAllowed;
