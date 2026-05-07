import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { log } from '@/lib/logger';
import { rollbackToGeneration } from '@/server/ai/governance/aiGovernance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const rollbackSchema = z.object({
    target_generation_id: z.number().positive(),
    reason: z.string().min(1),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const adminId = auth.user?.id ?? 0;

    try {
        const body = await request.json();
        const parsed = rollbackSchema.safeParse(body);

        if (!parsed.success) {
            return validationErrorResponse({
                route: '/api/ai-governance/rollback',
                message: 'Invalid rollback request',
                issues: zodIssues(parsed.error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const success = await rollbackToGeneration(parsed.data.target_generation_id, adminId);

        if (!success) {
            return NextResponse.json(
                { success: false, error: 'Generation not found or rollback failed' },
                { status: 404 }
            );
        }

        log.info('Generation rolled back', {
            targetGenerationId: parsed.data.target_generation_id,
            adminId,
            reason: parsed.data.reason,
        });

        return NextResponse.json({
            success: true,
            data: { rolledBack: true, targetGenerationId: parsed.data.target_generation_id },
        });
    } catch (error) {
        log.error('AI governance rollback error', { error: String(error) });
        return NextResponse.json({ success: false, error: 'Failed to rollback generation' }, { status: 500 });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai-governance/rollback' });
export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
