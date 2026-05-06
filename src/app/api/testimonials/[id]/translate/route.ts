import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from '../../auth';
import { callHuggingFaceWithRetries, getHuggingFaceApiKey } from '../../../ai/huggingface';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { contentTranslations, testimonials } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function POSTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const tid = Number.parseInt(id, 10);

        const rows = await db.select().from(testimonials).where(eq(testimonials.id, tid)).limit(1);
        const testimonial = rows[0];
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
- procedure_name: "${testimonial.procedureName || ''}"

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
                await db
                    .insert(contentTranslations)
                    .values({
                        entityType: 'testimonials',
                        entityId: tid,
                        fieldName: field,
                        lang,
                        value,
                        autoTranslated: 1,
                    })
                    .onConflictDoUpdate({
                        target: [
                            contentTranslations.entityType,
                            contentTranslations.entityId,
                            contentTranslations.fieldName,
                            contentTranslations.lang,
                        ],
                        set: {
                            value,
                            autoTranslated: 1,
                            updatedAt: new Date(),
                        },
                    });
                savedCount++;
            }
        }

        return success({ ...translationResult, saved: savedCount });
    } catch (e) {
        log.error('Error translating testimonial', {
            route: '/api/testimonials/[id]/translate',
            error: e,
        });
        return error('Translation failed', 502);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/testimonials/[id]/translate' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
