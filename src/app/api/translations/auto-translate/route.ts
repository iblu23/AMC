import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../auth';
import { LANG_NAMES, SEO_SLUG_FIELDS, SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../constants';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import {
    detectAutoTranslatedContent,
    generateLocalizedSlug,
    normalizeLocaleMetadata,
    validateTranslationQuality,
} from '@/server/services/translationIntegrityService';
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

export async function POST(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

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

        const apiKeys = await getHuggingFaceApiKeys();
        if (apiKeys.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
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

                    await query(
                        `INSERT INTO content_translations (
                            entity_type,
                            entity_id,
                            field_name,
                            lang,
                            locale,
                            value,
                            auto_translated,
                            human_verified,
                            source_lang,
                            source_locale,
                            source_value,
                            translation_provider,
                            translation_engine,
                            translation_confidence,
                            linguistic_score,
                            cultural_score,
                            validation_status,
                            validation_issues,
                            slug,
                            slug_encoded,
                            is_rtl,
                            updated_at
                        )
                         VALUES (
                            $1, $2, $3, $4, $5, $6, 1, 0,
                            $7, $8, $9, 'huggingface', 'huggingface', $10, $11, $12,
                            'passed', $13, $14, $15, $16, CURRENT_TIMESTAMP
                        )
                         ON CONFLICT (entity_type, entity_id, field_name, lang)
                         DO UPDATE SET
                            locale = EXCLUDED.locale,
                            value = EXCLUDED.value,
                            auto_translated = 1,
                            human_verified = 0,
                            source_lang = EXCLUDED.source_lang,
                            source_locale = EXCLUDED.source_locale,
                            source_value = EXCLUDED.source_value,
                            translation_provider = EXCLUDED.translation_provider,
                            translation_engine = EXCLUDED.translation_engine,
                            translation_confidence = EXCLUDED.translation_confidence,
                            linguistic_score = EXCLUDED.linguistic_score,
                            cultural_score = EXCLUDED.cultural_score,
                            validation_status = EXCLUDED.validation_status,
                            validation_issues = EXCLUDED.validation_issues,
                            slug = EXCLUDED.slug,
                            slug_encoded = EXCLUDED.slug_encoded,
                            is_rtl = EXCLUDED.is_rtl,
                            updated_at = CURRENT_TIMESTAMP`,
                        [
                            body.entityType,
                            body.entityId,
                            fieldName,
                            targetLang,
                            localeMeta.locale,
                            String(value).trim(),
                            body.sourceLang,
                            sourceLocaleMeta.locale,
                            fieldsToTranslate[fieldName] || null,
                            autoDetection.confidence,
                            quality.linguisticScore,
                            quality.culturalScore,
                            JSON.stringify(quality.issues),
                            slugData.slug,
                            slugData.encodedSlug,
                            localeMeta.isRtl ? 1 : 0,
                        ]
                    );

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

function parseKeyPool(value?: string | null): string[] {
    if (!value) return [];
    return value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

function uniqueKeys(keys: string[]): string[] {
    return Array.from(new Set(keys.map((key) => key.trim()).filter(Boolean)));
}

async function getHuggingFaceApiKeys(): Promise<string[]> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as {
                huggingfaceApiKey?: string;
                huggingfaceApiKeys?: string[];
            };

            const configKeys = Array.isArray(config.huggingfaceApiKeys)
                ? config.huggingfaceApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
                : [];
            const configSingle = String(config.huggingfaceApiKey || '').trim();
            const envKeys = parseKeyPool(process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS);
            const envSingle =
                process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || '';

            return uniqueKeys([
                ...configKeys,
                ...(configSingle ? [configSingle] : []),
                ...envKeys,
                ...(envSingle ? [envSingle] : []),
            ]);
        }
    } catch {
        // ignore DB parse/read issues and fall back to env.
    }

    const envKeys = parseKeyPool(process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS);
    const envSingle = process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || '';
    return uniqueKeys([...envKeys, ...(envSingle ? [envSingle] : [])]);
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

    for (let keyIndex = 0; keyIndex < apiKeys.length; keyIndex += 1) {
        for (let attempt = 0; attempt <= maxRetriesPerKey; attempt += 1) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 45000);
            try {
                const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${apiKeys[keyIndex]}`,
                    },
                    body: JSON.stringify({
                        model: 'Qwen/Qwen2.5-7B-Instruct',
                        messages: [{ role: 'user', content: prompt }],
                        temperature: 0.2,
                        max_tokens: 4096,
                        response_format: { type: 'json_object' },
                    }),
                    signal: controller.signal,
                });
                clearTimeout(timeoutId);

                if (!response.ok) {
                    const payload = (await response.json().catch(() => ({}))) as {
                        error?: unknown;
                    };

                    const retryAfterRaw = response.headers.get('retry-after');
                    const retryAfterSeconds = retryAfterRaw ? Number(retryAfterRaw) : undefined;
                    const errorMessage =
                        typeof payload.error === 'string'
                            ? payload.error
                            : JSON.stringify(payload.error ?? response.statusText);

                    throw new HuggingFaceTranslationError(
                        `Hugging Face API error (${response.status}): ${errorMessage}`,
                        response.status,
                        Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined
                    );
                }

                const payload = (await response.json()) as {
                    choices?: Array<{ message?: { content?: string } }>;
                };
                const text = payload.choices?.[0]?.message?.content?.trim();
                if (!text) throw new Error('Empty response from Hugging Face');

                const cleanText = text
                    .replace(/```json\s*/g, '')
                    .replace(/```\s*/g, '')
                    .trim();
                return JSON.parse(cleanText) as Record<string, string>;
            } catch (error) {
                clearTimeout(timeoutId);

                if (error instanceof Error && error.name === 'AbortError') {
                    if (attempt < maxRetriesPerKey) {
                        await sleep(getRetryDelayMs(attempt));
                        continue;
                    }
                    throw new Error('Hugging Face request timeout while translating content');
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
