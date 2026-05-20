import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { seoCombinationEngine } from '@/server/services/seoCombinationEngine';
import { z } from 'zod';

const previewConfigSchema = z.object({
    baseDimension: z.enum(['location', 'procedure', 'doctor']),
    selectedEntities: z.array(z.number()).min(1),
    addProcedures: z.boolean(),
    addLocations: z.boolean(),
    addDoctors: z.boolean(),
});

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    try {
        const body = await request.json();
        const config = previewConfigSchema.parse(body);

        const preview = await seoCombinationEngine.previewCombinations(config);

        log.info('SEO combination preview generated', {
            requestId,
            route: '/api/seo-combinations/preview',
            adminId: auth.user.id,
            config,
            totalCombinations: preview.totalCombinations,
            warningsCount: preview.warnings.length,
        });

        return NextResponse.json({
            success: true,
            data: preview,
        }, {
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        });
    } catch (error) {
        log.error('Failed to generate SEO combination preview', {
            requestId,
            route: '/api/seo-combinations/preview',
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
        });

        let errorMessage = 'Failed to generate preview';
        let statusCode = 500;

        if (error instanceof z.ZodError) {
            errorMessage = 'Invalid request configuration';
            statusCode = 400;
        }

        return NextResponse.json({
            success: false,
            error: errorMessage,
        }, {
            status: statusCode,
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/seo-combinations/preview' });
