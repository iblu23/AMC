import { NextRequest, NextResponse } from 'next/server';
import { requireSettingsAdmin } from '@/app/api/ai/auth';
import {
    createIntegrationCorrelationId,
    evaluateProcedureIntegration,
    integrationLogFields,
} from '@/features/procedures/integration';
import {
    integrationReadinessRequestSchema,
    toProcedureSeoValidationInput,
} from '@/features/procedures/integration/payloadSchemas';
import { log } from '@/lib/logger';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) {
        return auth.response;
    }

    let json: unknown;
    try {
        json = await request.json();
    } catch {
        return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = integrationReadinessRequestSchema.safeParse(json);
    if (!parsed.success) {
        return validationErrorResponse({
            route: '/api/admin/procedures/integration-readiness',
            message: 'Invalid request body',
            issues: zodIssues(parsed.error),
        });
    }

    const correlationId = parsed.data.correlationId ?? createIntegrationCorrelationId();
    const validation = toProcedureSeoValidationInput(parsed.data.validation);

    const result = evaluateProcedureIntegration({
        correlationId,
        validation,
        seoOverrideJustification: parsed.data.seoOverrideJustification,
        lastOrchestrationTopicFingerprint: parsed.data.lastOrchestrationTopicFingerprint,
        currentTopicFingerprint: parsed.data.currentTopicFingerprint,
    });

    const moduleSummary = result.modules.map((m) => `${m.module}:${m.status}`).join(',');

    log.info('procedure.integration.readiness', {
        ...integrationLogFields({
            correlationId: result.correlationId,
            route: '/api/admin/procedures/integration-readiness',
            readinessFingerprint: result.readinessFingerprint,
            endToEndReady: result.endToEndReady,
            moduleSummary,
        }),
        actorId: auth.user.id,
    });

    return NextResponse.json({
        success: true,
        data: result,
    });
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/admin/procedures/integration-readiness',
});
