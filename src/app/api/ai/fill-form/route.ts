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

const fillFormRequestSchema = z.object({
    formType: z.string().trim().min(1).max(100),
    text: z.string().trim().min(1).max(10000),
    lang: z.enum(['pl', 'en', 'de']).default('pl'),
});

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = fillFormRequestSchema.parse(await request.json());
        const formType = body.formType;
        const text = sanitizeMultilineText(body.text, 10000);
        const lang = body.lang;

        assertNoPromptInjection({
            formType,
            text,
            lang,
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

        const fieldDescriptions = Object.entries(schema.fields)
            .map(([fieldName, info]) => `  "${fieldName}": ${info.type} - ${info.description}`)
            .join('\n');

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[lang] || 'Polish';
        const isProcedureGeneration = formType === 'procedure';

        const prompt = isProcedureGeneration
            ? `You are a senior medical copywriter for a luxury plastic surgery clinic (Art Medical Center, Szczecin, Poland).

Generate a structured JSON object for a procedure form based ONLY on the provided procedure name.
The output language should be ${langName}.

FORM TYPE: ${formType}
EXPECTED FIELDS:
${fieldDescriptions}

EXAMPLE OUTPUT:
${JSON.stringify(schema.example, null, 2)}

MANDATORY CONTENT RULES FOR PROCEDURE:
1. "name" must match the provided procedure name exactly (minor cleanup allowed, no meaning change).
2. Generate rich, medically responsible content for:
   - description
   - requirements
   - preparations
   - contraindications
   - adverse_events
3. Keep claims realistic and ethical. Never guarantee outcomes.
4. Use professional clinic tone and clear patient language.
5. Return ONLY a valid JSON object with the exact field names listed above.
6. If numeric values (price, duration) are uncertain, use conservative defaults (0 for price, realistic estimate for duration).

PROCEDURE NAME:
${text.trim()}`
            : `You are a data extraction assistant for a luxury medical clinic (Art Medical Center, Szczecin, Poland).

Extract structured data from the following text and return it as a JSON object.
The output language should be ${langName}.

FORM TYPE: ${formType}
EXPECTED FIELDS:
${fieldDescriptions}

EXAMPLE OUTPUT:
${JSON.stringify(schema.example, null, 2)}

RULES:
1. Return ONLY a valid JSON object with the exact field names listed above.
2. If a field value cannot be determined, use an empty string for strings or 0 for numbers.
3. Do NOT invent information not present in the text.
4. Keep medical terminology accurate.
5. Use a professional medical clinic tone.

TEXT TO EXTRACT FROM:
${text}`;

        const rawResult = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: isProcedureGeneration ? 4096 : 2048,
        })) as Record<string, unknown>;

        const validated: Record<string, string | number> = {};
        for (const [fieldName, info] of Object.entries(schema.fields)) {
            const value = rawResult[fieldName];
            if (value === undefined || value === null) {
                validated[fieldName] = info.type === 'number' ? 0 : '';
            } else if (info.type === 'number') {
                validated[fieldName] =
                    typeof value === 'number' ? value : Number.parseFloat(String(value)) || 0;
            } else {
                validated[fieldName] = typeof value === 'string' ? value : String(value);
            }
        }

        return NextResponse.json({ success: true, data: validated });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/fill-form',
                message: 'Invalid AI form request',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/fill-form',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to fill form with AI');
        log.error('AI form fill error', {
            route: '/api/ai/fill-form',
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/ai/fill-form' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
