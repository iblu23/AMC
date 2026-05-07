import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';
import {
    getGenerationHistory,
    getGovernanceStats,
    recordGeneration,
} from '@/server/ai/governance/aiGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = request.nextUrl;
        const entityType = url.searchParams.get('entity_type');
        const entityId = url.searchParams.get('entity_id');
        const limit = parseInt(url.searchParams.get('limit') ?? '20');
        const includeInactive = url.searchParams.get('include_inactive') === 'true';

        if (entityType && entityId) {
            const history = await getGenerationHistory(entityType, parseInt(entityId), {
                limit,
                includeInactive,
            });
            return NextResponse.json({ success: true, data: history });
        }

        if (url.searchParams.get('stats') === 'true') {
            const stats = await getGovernanceStats();
            return NextResponse.json({ success: true, data: stats });
        }

        return NextResponse.json({
            success: true,
            data: { message: 'Provide entity_type and entity_id for history, or stats=true for dashboard' },
        });
    } catch (error) {
        log.error('AI governance history error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to fetch history' }, { status: 500 });
    }
}

const recordGenerationSchema = z.object({
    entity_type: z.enum(['procedure', 'staff', 'news', 'patient_content', 'service']),
    entity_id: z.number().positive(),
    prompt_version: z.string().min(1),
    model_version: z.string().min(1),
    input_prompt: z.string().min(1),
    input_context: z.record(z.string(), z.unknown()).optional(),
    generated_content: z.string().min(1),
    generated_fields: z.record(z.string(), z.unknown()),
    processing_time_ms: z.number().optional(),
    tokens_used: z.number().optional(),
    temperature: z.number().optional(),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = recordGenerationSchema.parse(await request.json());
        const id = await recordGeneration({
            entityType: body.entity_type,
            entityId: body.entity_id,
            promptVersion: body.prompt_version,
            modelVersion: body.model_version,
            inputPrompt: body.input_prompt,
            inputContext: body.input_context,
            generatedContent: body.generated_content,
            generatedFields: body.generated_fields,
            processingTimeMs: body.processing_time_ms,
            tokensUsed: body.tokens_used,
            temperature: body.temperature,
        });

        return NextResponse.json({ success: true, data: { id } }, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return validationErrorResponse({
                route: '/api/ai-governance/history',
                message: 'Invalid request',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }
        log.error('AI governance record error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to record generation' }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/ai-governance/history' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/ai-governance/history' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
