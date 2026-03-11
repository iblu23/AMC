import { NextRequest, NextResponse } from 'next/server';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, HuggingFaceError, getHuggingFaceApiKey } from '../huggingface';
import { FORM_SCHEMAS } from '../schemas';
import { log } from '@/lib/logger';
import { safeErrorMessage } from '@/server/utils/safeError';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            formType?: string;
            text?: string;
            lang?: 'pl' | 'en' | 'de';
        };
        const formType = body.formType;
        const text = body.text;
        const lang = body.lang ?? 'pl';

        if (!formType || !text) {
            return NextResponse.json(
                { success: false, error: 'formType and text are required' },
                { status: 400 }
            );
        }

        const schema = FORM_SCHEMAS[formType];
        if (!schema) {
            return NextResponse.json(
                { success: false, error: `Unknown form type: ${formType}` },
                { status: 400 }
            );
        }

        if (text.length > 10000) {
            return NextResponse.json(
                { success: false, error: 'Text too long (max 10000 characters)' },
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

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
