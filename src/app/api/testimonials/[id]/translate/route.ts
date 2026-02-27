import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../../auth';
import { callHuggingFaceWithRetries, getHuggingFaceApiKey } from '../../../ai/huggingface';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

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

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            return error('Hugging Face API key not configured', 503);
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

        const translationResult = (await callHuggingFaceWithRetries(apiKey, prompt, {
            maxOutputTokens: 1024,
            temperature: 0.2,
        })) as Record<string, Record<string, string>>;

        const langs = ['en', 'de'];
        const fields = ['content', 'author', 'procedure_name'];
        let savedCount = 0;

        for (const lang of langs) {
            if (!translationResult[lang]) continue;
            for (const field of fields) {
                const value = translationResult[lang][field];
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

        return success({ ...translationResult, saved: savedCount });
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
