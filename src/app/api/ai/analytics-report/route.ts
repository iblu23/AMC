import { NextRequest, NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, HuggingFaceError, getHuggingFaceApiKey } from '../huggingface';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import { assertNoPromptInjection, RequestValidationError } from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type AnalyticsReportRequest = {
    analytics?: unknown;
    startDate?: string;
    endDate?: string;
    lang?: 'pl' | 'en' | 'de';
};

const analyticsReportRequestSchema = z.object({
    analytics: z.unknown(),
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
        const body = analyticsReportRequestSchema.parse(
            (await request.json()) as AnalyticsReportRequest
        );
        const analytics = body.analytics;
        const startDate = body.startDate;
        const endDate = body.endDate;
        const lang = body.lang;

        const serialized = JSON.stringify(analytics);
        if (serialized.length > 120000) {
            return NextResponse.json(
                { success: false, error: 'Analytics payload too large' },
                { status: 413 }
            );
        }

        assertNoPromptInjection({
            startDate,
            endDate,
            analytics,
        });

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[lang] || 'English';

        const prompt = `You are a senior web analytics strategist for a premium medical platform.

Analyze the analytics JSON for period ${startDate} to ${endDate}.
Output language: ${langName}.

Return ONLY valid JSON with this exact shape:
{
  "summary": string,
  "keyInsights": string[],
  "anomalies": string[],
  "recommendations": string[],
  "actionPlan": string[]
}

Rules:
1. Keep each list to 3-6 concise bullets.
2. Use only evidence present in data.
3. Prioritize conversion, retention, attribution and data-quality insights.
4. If data is missing, mention it in anomalies and recommendations.

Analytics JSON:
${serialized}`;

        const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: 1800,
            temperature: 0.2,
        })) as Record<string, unknown>;

        const report = {
            summary: typeof raw.summary === 'string' ? raw.summary : '',
            keyInsights: Array.isArray(raw.keyInsights)
                ? raw.keyInsights.map((item) => String(item)).slice(0, 8)
                : [],
            anomalies: Array.isArray(raw.anomalies)
                ? raw.anomalies.map((item) => String(item)).slice(0, 8)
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
                route: '/api/ai/analytics-report',
                message: 'Invalid analytics report payload',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/analytics-report',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to generate analytics AI report');

        log.error('AI analytics report error', {
            route: '/api/ai/analytics-report',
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/analytics-report' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
