import { NextRequest, NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, HuggingFaceError, getHuggingFaceApiKey } from '../huggingface';
import { FORM_SCHEMAS } from '../schemas';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import {
    assertNoPromptInjection,
    RequestValidationError,
    sanitizeMultilineText,
} from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;

const LANGS = ['pl', 'en', 'de'] as const;

type LangCode = (typeof LANGS)[number];

const fillFormMultilingualRequestSchema = z.object({
    formType: z.string().trim().min(1).max(100),
    text: z.string().trim().min(1).max(10000),
    sourceLang: z.enum(LANGS).default('pl'),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = fillFormMultilingualRequestSchema.parse(await request.json());

        const formType = body.formType;
        const text = sanitizeMultilineText(body.text, 10000);
        const sourceLang = body.sourceLang;

        assertNoPromptInjection({
            formType,
            text,
            sourceLang,
        });

        const schema = FORM_SCHEMAS[formType];
        if (!schema) {
            return NextResponse.json(
                { success: false, error: `Unknown form type: ${formType}` },
                { status: 400 }
            );
        }

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const sourceLangName =
            { pl: 'Polish', en: 'English', de: 'German' }[sourceLang] || 'Polish';

        const prompt = `You are a data extraction and translation assistant for a luxury medical clinic.

Extract structured data from the text and return JSON with three language keys: pl, en, de.
The source text language is ${sourceLangName}.

FORM TYPE: ${formType}
FIELDS:
${Object.entries(schema.fields)
    .map(([fieldName, info]) => `  "${fieldName}": ${info.type} - ${info.description}`)
    .join('\n')}

Return only valid JSON in this shape:
{
  "pl": {...},
  "en": {...},
  "de": {...}
}

TEXT:
${text}`;

        const isProcedureGeneration = formType === 'procedure';

        const rawResult = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: isProcedureGeneration ? 4096 : 2048,
        })) as Record<string, Record<string, unknown>>;

        const validated: Record<LangCode, Record<string, string | number>> = {
            pl: {},
            en: {},
            de: {},
        };

        for (const lang of LANGS) {
            const langData = rawResult[lang] ?? {};
            for (const [fieldName, info] of Object.entries(schema.fields)) {
                const value = langData[fieldName];
                if (value === undefined || value === null) {
                    validated[lang][fieldName] = info.type === 'number' ? 0 : '';
                } else if (info.type === 'number') {
                    validated[lang][fieldName] =
                        typeof value === 'number' ? value : Number.parseFloat(String(value)) || 0;
                } else {
                    validated[lang][fieldName] = typeof value === 'string' ? value : String(value);
                }
            }
        }

        return NextResponse.json({ success: true, data: validated });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/fill-form-multilingual',
                message: 'Invalid multilingual AI request',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/fill-form-multilingual',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to fill multilingual form');
        log.error('AI multilingual form fill error', {
            route: '/api/ai/fill-form-multilingual',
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/fill-form-multilingual' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
