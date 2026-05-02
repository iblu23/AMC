import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { revalidatePath } from 'next/cache';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from '../auth';
import { LANG_NAMES, SEO_SLUG_FIELDS, SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../constants';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import {
    detectAutoTranslatedContent,
    generateLocalizedSlug,
    normalizeLocaleMetadata,
    validateTranslationQuality,
} from '@/server/services/translationIntegrityService';
import { getChatbotConfig } from '@/server/services/chatbot';
import {
    DEFAULT_HUGGINGFACE_MODEL,
    callHuggingFaceChat,
    collectHuggingFaceApiKeys,
    extractJsonPayload,
    resolveHuggingFaceModel,
} from '@/ai/huggingface';
import { upsertContentTranslation } from '../_lib/upsertContentTranslation';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

class HuggingFaceTranslationError extends Error {
    status: number;
    retryAfterSeconds?: number;

    constructor(message: string, status: number, retryAfterSeconds?: number) {
        super(message);
        this.name = 'HuggingFaceTranslationError';
        this.status = status;
        this.retryAfterSeconds = retryAfterSeconds;
    }
}

function isAllowedTranslatableField(
    entityType: string,
    allowedFields: string[],
    field: string
): boolean {
    if (allowedFields.includes(field)) {
        return true;
    }

    if (
        entityType === 'procedures' &&
        /^sec__.+__(title|body|summary|bullets|faq_\d+__(q|a))$/.test(field)
    ) {
        return true;
    }

    if (entityType === 'price_catalog_entries' && /^additional_cost_label_\d+$/.test(field)) {
        return true;
    }

    return false;
}

async function POSTHandler(request: NextRequest) {
    try {
        const body = (await request.json()) as {
            entityType?: string;
            entityId?: number;
            sourceLang?: string;
            sourceLocale?: string;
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

        const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.WRITE, {
            entityType: body.entityType,
        });
        if (!auth.allowed) return auth.response;

        const apiKeys = await getHuggingFaceApiKeys();
        if (apiKeys.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }

        const fieldsToTranslate: Record<string, string> = {};
        for (const [field, value] of Object.entries(body.fields)) {
            if (
                isAllowedTranslatableField(body.entityType, allowedFields, field) &&
                value &&
                String(value).trim()
            ) {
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
        const results: Record<
            string,
            | Record<string, string>
            | { _error: string; _fallback?: 'source'; _issues?: Record<string, string[]> }
        > = {};

        for (const targetLang of targetLangs) {
            try {
                const translated = await translateWithHuggingFace(
                    apiKeys,
                    fieldsToTranslate,
                    body.sourceLang,
                    targetLang
                );

                const localeMeta = normalizeLocaleMetadata(targetLang, targetLang);
                const sourceLocaleMeta = normalizeLocaleMetadata(
                    body.sourceLocale || body.sourceLang || 'en',
                    body.sourceLang || 'en'
                );
                const accepted: Record<string, string> = {};
                const rejectedIssues: Record<string, string[]> = {};

                for (const [fieldName, value] of Object.entries(translated)) {
                    if (!value || !String(value).trim()) continue;

                    const autoDetection = detectAutoTranslatedContent({
                        value: String(value).trim(),
                        explicitAutoTranslated: true,
                        provider: 'huggingface',
                    });
                    const quality = validateTranslationQuality({
                        sourceValue: fieldsToTranslate[fieldName],
                        translatedValue: String(value).trim(),
                        sourceLang: body.sourceLang,
                        targetLang,
                        targetLocale: localeMeta.locale,
                    });

                    if (!quality.isValid) {
                        rejectedIssues[fieldName] = quality.issues;
                        continue;
                    }

                    const useSlug = SEO_SLUG_FIELDS.has(fieldName);
                    const slugData = useSlug
                        ? generateLocalizedSlug(String(value).trim(), localeMeta.locale)
                        : { slug: null, encodedSlug: null };

                    await upsertContentTranslation({
                        entity_type: body.entityType,
                        entity_id: body.entityId,
                        field_name: fieldName,
                        lang: targetLang,
                        locale: localeMeta.locale,
                        value: String(value).trim(),
                        auto_translated: 1,
                        human_verified: 0,
                        source_lang: body.sourceLang,
                        source_locale: sourceLocaleMeta.locale,
                        source_value: fieldsToTranslate[fieldName] || null,
                        translation_provider: 'huggingface',
                        translation_engine: 'huggingface',
                        translation_confidence: autoDetection.confidence,
                        linguistic_score: quality.linguisticScore,
                        cultural_score: quality.culturalScore,
                        validation_status: 'passed',
                        validation_issues: JSON.stringify(quality.issues),
                        slug: slugData.slug,
                        slug_encoded: slugData.encodedSlug,
                        is_rtl: localeMeta.isRtl ? 1 : 0,
                    });

                    accepted[fieldName] = String(value).trim();
                }

                if (Object.keys(accepted).length > 0) {
                    results[targetLang] = accepted;
                } else if (Object.keys(rejectedIssues).length > 0) {
                    results[targetLang] = {
                        _error: 'Translation quality validation failed',
                        _fallback: 'source',
                        _issues: rejectedIssues,
                    };
                } else {
                    results[targetLang] = {
                        _error: 'Translation service returned no usable fields',
                        _fallback: 'source',
                    };
                }
            } catch (error) {
                const message = safeErrorMessage(error, 'Translation failed');
                results[targetLang] = { _error: message, _fallback: 'source' };
            }
        }

        if (body.entityType === 'content_locations') {
            await revalidateTranslatedContentLocation(body.entityId);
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/translations/auto-translate' });

async function revalidateTranslatedContentLocation(contentLocationId: number): Promise<void> {
    const { rows } = await query<{
        entity_type: string;
        location_slug: string | null;
        procedure_slug: string | null;
        staff_slug: string | null;
        news_slug: string | null;
        patient_content_slug: string | null;
    }>(
        `SELECT
            cl.entity_type,
            l.slug AS location_slug,
            p.slug AS procedure_slug,
            s.slug AS staff_slug,
            n.slug AS news_slug,
            pc.slug AS patient_content_slug
         FROM content_locations cl
         JOIN locations l ON l.id = cl.location_id
         LEFT JOIN procedures p ON cl.entity_type = 'procedure' AND p.id = cl.entity_id
         LEFT JOIN staff s ON cl.entity_type = 'staff' AND s.id = cl.entity_id
         LEFT JOIN news n ON cl.entity_type = 'news' AND n.id = cl.entity_id
         LEFT JOIN patient_content pc ON cl.entity_type = 'patient_content' AND pc.id = cl.entity_id
         WHERE cl.id = $1
         LIMIT 1`,
        [contentLocationId]
    );

    const row = rows[0];
    if (!row) return;

    const locales: Array<'pl' | 'en' | 'de'> = ['pl', 'en', 'de'];
    const localePrefix = (locale: 'pl' | 'en' | 'de') => `/${locale}`;

    const paths = new Set<string>();

    if (row.entity_type === 'procedure' && row.procedure_slug && row.location_slug) {
        for (const locale of locales) {
            paths.add(`${localePrefix(locale)}/zabiegi/${row.procedure_slug}/${row.location_slug}`);
        }
        paths.add('/api/sitemap/procedures');
    }

    if (row.entity_type === 'staff' && row.staff_slug && row.location_slug) {
        for (const locale of locales) {
            paths.add(`${localePrefix(locale)}/staff/${row.staff_slug}/${row.location_slug}`);
        }
        paths.add('/api/sitemap/staff');
    }

    if (row.entity_type === 'news' && row.news_slug && row.location_slug) {
        for (const locale of locales) {
            paths.add(`${localePrefix(locale)}/blog/${row.news_slug}/${row.location_slug}`);
        }
        paths.add('/api/sitemap/news');
    }

    if (row.entity_type === 'patient_content' && row.patient_content_slug) {
        for (const locale of locales) {
            paths.add(`${localePrefix(locale)}/patients/${row.patient_content_slug}`);
            paths.add(`${localePrefix(locale)}/dla-pacjentow/${row.patient_content_slug}`);
        }
        paths.add('/api/sitemap/patients');
    }

    paths.add('/api/sitemap/index');
    paths.add('/sitemap.xml');

    for (const path of paths) {
        revalidatePath(path);
    }
}

async function getHuggingFaceApiKeys(): Promise<string[]> {
    try {
        const config = await getChatbotConfig();
        return collectHuggingFaceApiKeys(config ?? undefined);
    } catch {
        // ignore DB parse/read issues and fall back to env.
    }

    return collectHuggingFaceApiKeys();
}

function getRetryDelayMs(
    attempt: number,
    retryAfterSeconds?: number,
    fallbackDelayMs = 1200
): number {
    if (retryAfterSeconds && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
        return Math.min(Math.floor(retryAfterSeconds * 1000), 15000);
    }

    return Math.min(fallbackDelayMs * Math.pow(2, attempt), 8000);
}

async function sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
}

async function translateWithHuggingFace(
    apiKeys: string[],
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

    const maxRetriesPerKey = 2;
    let lastRateLimitError: HuggingFaceTranslationError | null = null;
    const chatbotConfig = await getChatbotConfig().catch(() => null);
    const model = resolveHuggingFaceModel(chatbotConfig?.model, DEFAULT_HUGGINGFACE_MODEL);

    for (let keyIndex = 0; keyIndex < apiKeys.length; keyIndex += 1) {
        for (let attempt = 0; attempt <= maxRetriesPerKey; attempt += 1) {
            const controller = new AbortController();
            // 15 s per attempt × 3 attempts ≈ 50 s total, safely within the
            // 90-second client-side Promise.race budget in TranslationTabs.
            const timeoutId = setTimeout(() => controller.abort(), 15000);
            try {
                const text = await callHuggingFaceChat(
                    apiKeys[keyIndex],
                    model,
                    [{ role: 'user', content: prompt }],
                    0.2,
                    4096,
                    controller.signal
                );
                clearTimeout(timeoutId);
                if (!text) throw new Error('Empty response from Hugging Face');
                const parsed = extractJsonPayload(text);
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    throw new Error('Invalid JSON object in Hugging Face translation response');
                }

                const normalized: Record<string, string> = {};
                for (const [fieldName, value] of Object.entries(
                    parsed as Record<string, unknown>
                )) {
                    if (typeof value === 'string') {
                        normalized[fieldName] = value.trim();
                        continue;
                    }
                    if (value != null) {
                        normalized[fieldName] = String(value).trim();
                    }
                }

                return normalized;
            } catch (error) {
                clearTimeout(timeoutId);

                if (error instanceof Error && error.name === 'AbortError') {
                    if (attempt < maxRetriesPerKey) {
                        await sleep(getRetryDelayMs(attempt));
                        continue;
                    }
                    throw new Error('Hugging Face request timeout while translating content');
                }

                if (
                    error &&
                    typeof error === 'object' &&
                    'status' in error &&
                    typeof (error as { status?: unknown }).status === 'number'
                ) {
                    const status = (error as { status: number }).status;
                    if (status === 429) {
                        const apiError = new HuggingFaceTranslationError(
                            error instanceof Error
                                ? error.message
                                : 'Hugging Face rate limit reached',
                            status
                        );
                        lastRateLimitError = apiError;

                        if (attempt < maxRetriesPerKey) {
                            await sleep(getRetryDelayMs(attempt, apiError.retryAfterSeconds));
                            continue;
                        }

                        if (keyIndex < apiKeys.length - 1) {
                            log.warn('Hugging Face translation quota reached, switching API key', {
                                route: '/api/translations/auto-translate',
                                keyIndex,
                                totalKeys: apiKeys.length,
                                sourceLang,
                                targetLang,
                            });
                            break;
                        }
                    }
                }

                if (error instanceof HuggingFaceTranslationError && error.status === 429) {
                    lastRateLimitError = error;

                    if (attempt < maxRetriesPerKey) {
                        await sleep(getRetryDelayMs(attempt, error.retryAfterSeconds));
                        continue;
                    }

                    if (keyIndex < apiKeys.length - 1) {
                        log.warn('Hugging Face translation quota reached, switching API key', {
                            route: '/api/translations/auto-translate',
                            keyIndex,
                            totalKeys: apiKeys.length,
                            sourceLang,
                            targetLang,
                        });
                        break;
                    }
                }

                throw error;
            }
        }
    }

    if (lastRateLimitError) {
        throw new Error(
            'Hugging Face quota temporarily exceeded for translation. Please retry in about a minute or add another API key.'
        );
    }

    throw new Error('Failed to translate with Hugging Face');
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
