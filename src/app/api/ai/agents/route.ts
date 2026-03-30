import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    getAgentPlatformEnvironment,
    orchestrateAgentTask,
} from '@/server/services/agent-platform';
import { agentTaskRequestSchema } from '@/domains/agent-platform';
import { assertNoPromptInjection } from '@/server/validators/security';
import { validationErrorResponse } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function withAgentSecurityHeaders(response: Response): Response {
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
}

async function GETHandler() {
    return withAgentSecurityHeaders(
        NextResponse.json({
            success: true,
            data: getAgentPlatformEnvironment(),
        })
    );
}

async function POSTHandler(request: NextRequest) {
    const parsedBody = agentTaskRequestSchema.safeParse(await request.json());
    if (!parsedBody.success) {
        return withAgentSecurityHeaders(
            validationErrorResponse({
                route: '/api/ai/agents',
                message: 'Invalid multi-agent task payload',
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
                issues: parsedBody.error.issues.map((issue) => ({
                    field: issue.path.join('.') || 'payload',
                    message: issue.message,
                })),
            })
        );
    }

    assertNoPromptInjection(parsedBody.data);

    const result = await orchestrateAgentTask(parsedBody.data);
    return withAgentSecurityHeaders(
        NextResponse.json({
            success: true,
            data: result,
        })
    );
}

export const GET = withErrorHandling(GETHandler, { route: '/api/ai/agents' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/agents' });
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
