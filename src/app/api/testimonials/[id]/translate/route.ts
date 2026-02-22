import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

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
        // fallback to env
    }
    return process.env.GEMINI_API_KEY?.trim() || null;
}

async function callGemini(apiKey: string, prompt: string): Promise<unknown> {
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1024,
            responseMimeType: 'application/json',
        },
    };

    const MAX_RETRIES = 2;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 30000);
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: controller.signal,
            });
            clearTimeout(tid);

            if (!res.ok) {
                if (res.status === 429 && attempt < MAX_RETRIES) {
                    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
                    continue;
                }
                const err = (await res.json().catch(() => ({}))) as {
                    error?: { message?: string };
                };
                throw new Error(
                    `Gemini error ${res.status}: ${err.error?.message || res.statusText}`
                );
            }

            const data = (await res.json()) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text?.trim()) throw new Error('Empty Gemini response');

            const clean = text
                .replace(/```json\s*/g, '')
                .replace(/```\s*/g, '')
                .trim();
            return JSON.parse(clean);
        } catch (err) {
            clearTimeout(tid);
            if (err instanceof Error && err.name === 'AbortError' && attempt < MAX_RETRIES)
                continue;
            if (attempt >= MAX_RETRIES) throw err;
        }
    }
    throw new Error('Gemini call failed');
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const { rows } = await query('SELECT * FROM testimonials WHERE id = $1', [tid]);
        const testimonial = rows[0] as Record<string, unknown> | undefined;
        if (!testimonial) {
            return error('Not found', 404);
        }

        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return error('Gemini API key not configured', 503);
        }

        const prompt = `You are a professional medical translator for a luxury aesthetic medicine clinic (Art Medical Center, Szczecin, Poland).

Translate the following patient testimonial from Polish into English and German.
Keep the tone authentic, warm, and patient-like. Do not over-formalize.
Preserve the author name and procedure name as-is (do not translate proper nouns).

INPUT:
- author: "${testimonial.author}"
- content: "${testimonial.content}"
- procedure_name: "${testimonial.procedure_name || ''}"

Return a JSON object with this exact structure:
{
  "en": { "content": "...", "author": "...", "procedure_name": "..." },
  "de": { "content": "...", "author": "...", "procedure_name": "..." }
}

Rules:
1. Return ONLY valid JSON, no markdown fences.
2. Keep author name identical across all languages.
3. Translate procedure_name if it is a Polish medical term, otherwise keep as-is.
4. Maintain a genuine patient voice.`;

        const geminiResult = (await callGemini(apiKey, prompt)) as Record<
            string,
            Record<string, string>
        >;

        const langs = ['en', 'de'];
        const fields = ['content', 'author', 'procedure_name'];
        let savedCount = 0;

        for (const lang of langs) {
            if (!geminiResult[lang]) continue;
            for (const field of fields) {
                const value = geminiResult[lang][field];
                if (!value) continue;
                await query(
                    `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated)
                     VALUES ('testimonials', $1, $2, $3, $4, 1)
                     ON CONFLICT (entity_type, entity_id, field_name, lang)
                     DO UPDATE SET value = EXCLUDED.value, auto_translated = 1, updated_at = CURRENT_TIMESTAMP`,
                    [tid, field, lang, value]
                );
                savedCount++;
            }
        }

        return success({ ...geminiResult, saved: savedCount });
    } catch (e) {
        log.error('Error translating testimonial', {
            route: '/api/testimonials/[id]/translate',
            error: e,
        });
        return error(e instanceof Error ? e.message : 'Translation failed', 502);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
