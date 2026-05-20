import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdminRole } from '../../_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';
import { upsertContentTranslation } from '../../translations/_lib/upsertContentTranslation';
import { generateLocalizedSlug } from '@/server/services/translationIntegrityService';
import { getChatbotConfig } from '@/server/services/chatbot';
import {
    DEFAULT_HUGGINGFACE_MODEL,
    callHuggingFaceChat,
    collectHuggingFaceApiKeys,
    extractJsonPayload,
    resolveHuggingFaceModel,
} from '@/ai/huggingface';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const SLUG_ENTITY_TYPES = [
    'procedures',
    'news',
    'staff',
    'services',
    'procedure_categories',
] as const;
type SlugEntityType = (typeof SLUG_ENTITY_TYPES)[number];

const ENTITY_TABLE_MAP: Record<SlugEntityType, { table: string; nameCol: string }> = {
    procedures: { table: 'procedures', nameCol: 'name' },
    news: { table: 'news', nameCol: 'title' },
    staff: { table: 'staff', nameCol: 'name' },
    services: { table: 'services', nameCol: 'name' },
    procedure_categories: { table: 'procedure_categories', nameCol: 'name' },
};

const HF_ATTEMPT_TIMEOUT_MS = 30_000;

function normalizeSlug(raw: string): string {
    return raw
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

function buildSlugPrompt(entries: Array<{ name: string; slug: string }>): string {
    return `You are an SEO specialist for a luxury medical clinic website (Art Medical Center, Poland).
Given a list of Polish content entries with their Polish slugs, generate URL-friendly English and German slug translations.

Rules:
- Slugs must be lowercase, hyphen-separated, URL-safe ASCII only
- Translate meaning accurately for medical/aesthetic procedures, staff names, news titles
- For person names (staff): transliterate or keep original, do NOT translate
- Keep slugs concise (max 60 chars)
- Return ONLY valid JSON, no markdown, no explanation

Input entries (Polish):
${JSON.stringify(entries, null, 2)}

Return JSON array in this exact format:
[{"slug": "<polish-slug>", "en": "<english-slug>", "de": "<german-slug>"}]`;
}

async function translateSlugsWithHF(
    apiKeys: string[],
    model: string,
    entries: Array<{ name: string; slug: string }>
): Promise<Array<{ slug: string; en: string; de: string }>> {
    const prompt = buildSlugPrompt(entries);

    for (const apiKey of apiKeys) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), HF_ATTEMPT_TIMEOUT_MS);
        try {
            const text = await callHuggingFaceChat(
                apiKey,
                model,
                [{ role: 'user', content: prompt }],
                0,
                1024,
                controller.signal
            );
            clearTimeout(timeoutId);

            if (!text || !text.trim()) continue;

            const parsed = extractJsonPayload(text);
            if (!Array.isArray(parsed)) continue;

            const valid: Array<{ slug: string; en: string; de: string }> = [];
            for (const item of parsed) {
                if (
                    item &&
                    typeof item === 'object' &&
                    typeof (item as Record<string, unknown>).slug === 'string' &&
                    typeof (item as Record<string, unknown>).en === 'string' &&
                    typeof (item as Record<string, unknown>).de === 'string'
                ) {
                    const cast = item as { slug: string; en: string; de: string };
                    valid.push({
                        slug: cast.slug,
                        en: normalizeSlug(cast.en),
                        de: normalizeSlug(cast.de),
                    });
                }
            }
            return valid;
        } catch {
            clearTimeout(timeoutId);
        }
    }

    return [];
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const body = (await request.json()) as {
        entityType?: string;
        entityIds?: number[];
        overwrite?: boolean;
    };

    if (!body.entityType || !SLUG_ENTITY_TYPES.includes(body.entityType as SlugEntityType)) {
        return NextResponse.json({ success: false, error: 'Invalid entityType' }, { status: 400 });
    }

    const entityType = body.entityType as SlugEntityType;
    const overwrite = body.overwrite === true;
    const { table, nameCol } = ENTITY_TABLE_MAP[entityType];

    const chatbotConfig = await getChatbotConfig().catch(() => null);
    const apiKeys = collectHuggingFaceApiKeys(chatbotConfig ?? undefined);
    if (apiKeys.length === 0) {
        return NextResponse.json(
            { success: false, error: 'Hugging Face API key not configured.' },
            { status: 503 }
        );
    }
    const model = resolveHuggingFaceModel(chatbotConfig?.model, DEFAULT_HUGGINGFACE_MODEL);

    let idFilter = '';
    const queryParams: unknown[] = [entityType];

    if (Array.isArray(body.entityIds) && body.entityIds.length > 0) {
        const ids = body.entityIds.map(Number).filter((n) => Number.isInteger(n) && n > 0);
        if (ids.length === 0) {
            return NextResponse.json({ success: false, error: 'No valid entityIds' }, { status: 400 });
        }
        idFilter = ' AND e.id = ANY($2::int[])';
        queryParams.push(ids);
    }

    const skipTranslatedClause = overwrite
        ? ''
        : `AND NOT EXISTS (
               SELECT 1 FROM content_translations ct
               WHERE ct.entity_type = $1 AND ct.entity_id = e.id
                 AND ct.field_name = 'slug' AND ct.lang IN ('en','de')
           )`;

    const { rows } = await query<{ id: number; name: string; slug: string }>(
        `SELECT e.id, e.${nameCol} AS name, e.slug
         FROM ${table} e
         WHERE e.slug IS NOT NULL AND e.slug != ''
         ${skipTranslatedClause}
         ${idFilter}
         ORDER BY e.${nameCol}`,
        queryParams
    );

    if (rows.length === 0) {
        return NextResponse.json({
            success: true,
            data: { translated: 0, skipped: 0, message: 'All entries already have slug translations.' },
        });
    }

    const BATCH_SIZE = 10;
    let totalTranslated = 0;
    let totalFailed = 0;

    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        const entries = batch.map((r) => ({ name: r.name, slug: r.slug }));

        const translations = await translateSlugsWithHF(apiKeys, model, entries);

        for (const row of batch) {
            const hit = translations.find((t) => t.slug === row.slug);
            if (!hit) {
                totalFailed += 1;
                continue;
            }

            for (const lang of ['en', 'de'] as const) {
                const value = hit[lang];
                if (!value) continue;

                const locale = lang === 'en' ? 'en-GB' : 'de-DE';
                const slugData = generateLocalizedSlug(value, locale);

                try {
                    await upsertContentTranslation({
                        entity_type: entityType,
                        entity_id: row.id,
                        field_name: 'slug',
                        lang,
                        locale,
                        value,
                        auto_translated: 1,
                        human_verified: 0,
                        source_lang: 'pl',
                        source_locale: 'pl-PL',
                        source_value: row.slug,
                        translation_provider: 'huggingface',
                        translation_engine: model,
                        translation_confidence: 80,
                        linguistic_score: null,
                        cultural_score: null,
                        validation_status: 'passed',
                        validation_issues: '[]',
                        slug: slugData.slug,
                        slug_encoded: slugData.encodedSlug,
                        is_rtl: 0,
                        verification_notes: null,
                        verified_at: null,
                        verified_by: null,
                    });
                } catch (upsertError) {
                    log.warn('url_slug_auto_translate_upsert_failed', {
                        route: '/api/url-translations/auto-translate',
                        entityType,
                        entityId: row.id,
                        lang,
                        error: upsertError instanceof Error ? upsertError.message : String(upsertError),
                    });
                }
            }

            totalTranslated += 1;
        }
    }

    log.info('url_slug_auto_translate_complete', {
        route: '/api/url-translations/auto-translate',
        entityType,
        total: rows.length,
        translated: totalTranslated,
        failed: totalFailed,
        actorId: auth.user.id,
    });

    return NextResponse.json({
        success: true,
        data: { translated: totalTranslated, failed: totalFailed },
    });
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/url-translations/auto-translate' });
export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
