import { NextRequest, NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, HuggingFaceError, getHuggingFaceApiKey } from '../huggingface';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import { assertNoPromptInjection, RequestValidationError } from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type ObservabilitySummaryRequest = {
    observability?: unknown;
    startDate?: string;
    endDate?: string;
    lang?: 'pl' | 'en' | 'de';
};

const observabilitySummaryRequestSchema = z.object({
    observability: z.unknown(),
    startDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must use YYYY-MM-DD'),
    endDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must use YYYY-MM-DD'),
    lang: z.enum(['pl', 'en', 'de']).default('en'),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = observabilitySummaryRequestSchema.parse(
            (await request.json()) as ObservabilitySummaryRequest
        );

        const serialized = JSON.stringify(body.observability);
        if (serialized.length > 120000) {
            return NextResponse.json(
                { success: false, error: 'Observability payload too large' },
                { status: 413 }
            );
        }

        assertNoPromptInjection({
            startDate: body.startDate,
            endDate: body.endDate,
            observability: body.observability,
        });

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[body.lang] || 'English';

        const prompt = `You are a principal observability analyst for a premium medical platform.

Analyze the observability dataset for period ${body.startDate} to ${body.endDate}.
Output language: ${langName}.

Return ONLY valid JSON with this exact shape:
{
  "summary": string,
  "keyFindings": string[],
  "riskAreas": string[],
  "recommendations": string[],
  "actionPlan": string[]
}

Rules:
1. Keep each list to 3-6 concise bullets.
2. Use only evidence present in data.
3. Prioritize user experience risk, regressions, bottlenecks, and stability.
4. If data is missing, mention it in riskAreas and recommendations.
5. Keep recommendations actionable for engineering and product stakeholders.

Observability JSON:
${serialized}`;

        const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: 1800,
            temperature: 0.2,
        })) as Record<string, unknown>;

        const report = {
            summary: typeof raw.summary === 'string' ? raw.summary : '',
            keyFindings: Array.isArray(raw.keyFindings)
                ? raw.keyFindings.map((item) => String(item)).slice(0, 8)
                : [],
            riskAreas: Array.isArray(raw.riskAreas)
                ? raw.riskAreas.map((item) => String(item)).slice(0, 8)
                : [],
            recommendations: Array.isArray(raw.recommendations)
                ? raw.recommendations.map((item) => String(item)).slice(0, 8)
                : [],
            actionPlan: Array.isArray(raw.actionPlan)
                ? raw.actionPlan.map((item) => String(item)).slice(0, 8)
                : [],
        };

        return NextResponse.json({
            success: true,
            data: {
                report,
                generatedAt: new Date().toISOString(),
            },
        });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/observability-summary',
                message: 'Invalid observability summary payload',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/observability-summary',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to generate observability AI summary');

        log.error('AI observability summary error', {
            route: '/api/ai/observability-summary',
            error: message,
        });

        let status = 502;
        if (error instanceof HuggingFaceError) {
            switch (error.code) {
                case 'rate_limit':
                    status = 429;
                    break;
                case 'timeout':
                    status = 504;
                    break;
                default:
                    status = 502;
            }
        }

        return NextResponse.json({ success: false, error: message }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/observability-summary' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
