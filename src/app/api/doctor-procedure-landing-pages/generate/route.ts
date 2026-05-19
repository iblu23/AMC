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

    const report = await generateDoctorProcedureLandingPages();

    revalidatePath('/sitemap.xml');

    log.info('Doctor-procedure landing pages generation completed', {
        requestId,
        route: '/api/doctor-procedure-landing-pages/generate',
        adminId: auth.user.id,
        generatedAt: report.generatedAt,
        locationsProcessed: report.locationsProcessed,
        created: report.created,
        existing: report.existing,
        skipped: report.skipped,
    });

    return NextResponse.json(
        { success: true, data: report },
        { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } }
    );
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/doctor-procedure-landing-pages/generate',
});

export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const DELETE = methodNotAllowed;
