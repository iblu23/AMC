import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../auth';
import { LANG_NAMES, SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../constants';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            entityType?: string;
            entityId?: number;
            sourceLang?: string;
            fields?: Record<string, string>;
        };

        if (!body.entityType || !body.entityId || !body.sourceLang || !body.fields) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'entityType, entityId, sourceLang, and fields are required',
                },
                { status: 400 }
            );
        }

        const allowedFields = TRANSLATABLE_FIELDS[body.entityType];
        if (!allowedFields) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${body.entityType}` },
                { status: 400 }
            );
        }

        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: 'Gemini API key not configured.' },
                { status: 503 }
            );
        }

        const fieldsToTranslate: Record<string, string> = {};
        for (const [field, value] of Object.entries(body.fields)) {
            if (allowedFields.includes(field) && value && String(value).trim()) {
                fieldsToTranslate[field] = String(value).trim();
            }
        }

        if (Object.keys(fieldsToTranslate).length === 0) {
            return NextResponse.json(
                { success: false, error: 'No translatable fields provided' },
                { status: 400 }
            );
        }

        const targetLangs = SUPPORTED_LANGS.filter((lang) => lang !== body.sourceLang);
        const results: Record<string, Record<string, string> | { _error: string }> = {};

        for (const targetLang of targetLangs) {
            try {
                const translated = await translateWithGemini(
                    apiKey,
                    fieldsToTranslate,
                    body.sourceLang,
                    targetLang
                );
                results[targetLang] = translated;

                for (const [fieldName, value] of Object.entries(translated)) {
                    if (!value || !String(value).trim()) continue;

                    await query(
                        `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated, updated_at)
                         VALUES ($1, $2, $3, $4, $5, 1, CURRENT_TIMESTAMP)
                         ON CONFLICT (entity_type, entity_id, field_name, lang)
                         DO UPDATE SET value = $5, auto_translated = 1, updated_at = CURRENT_TIMESTAMP`,
                        [
                            body.entityType,
                            body.entityId,
                            fieldName,
                            targetLang,
                            String(value).trim(),
                        ]
                    );
                }
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : 'Unknown translation error';
                results[targetLang] = { _error: message };
            }
        }

        return NextResponse.json({ success: true, data: results });
    } catch (error) {
        log.error('Error auto-translating', {
            route: '/api/translations/auto-translate',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to auto-translate' },
            { status: 500 }
        );
    }
}

async function getGeminiApiKey(): Promise<string | null> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as { geminiApiKey?: string };
            if (config.geminiApiKey) return config.geminiApiKey.trim();
        }
    } catch {
        // ignore DB parse/read issues and fall back to env.
    }

    const envKey = process.env.GEMINI_API_KEY?.trim();
    return envKey || null;
}

async function translateWithGemini(
    apiKey: string,
    fields: Record<string, string>,
    sourceLang: string,
    targetLang: string
): Promise<Record<string, string>> {
    const sourceName = LANG_NAMES[sourceLang as keyof typeof LANG_NAMES] || sourceLang;
    const targetName = LANG_NAMES[targetLang as keyof typeof LANG_NAMES] || targetLang;

    const prompt = `You are a professional medical translator for a luxury plastic surgery clinic website (Art Medical Center in Szczecin, Poland).

Translate the following JSON fields from ${sourceName} to ${targetName}.
Keep the same JSON structure and field names. Only translate the values.
Maintain medical terminology accuracy and a premium, professional tone.
Do NOT add any explanation or markdown. Return ONLY valid JSON.

${JSON.stringify(fields, null, 2)}`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 4096,
                },
            }),
        }
    );

    if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
            error?: { message?: string };
        };
        throw new Error(
            `Gemini API error (${response.status}): ${payload.error?.message || response.statusText}`
        );
    }

    const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty response from Gemini');

    const cleanText = text
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();
    return JSON.parse(cleanText) as Record<string, string>;
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
