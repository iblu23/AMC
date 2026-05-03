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

// Vercel Fluid Compute default is 300 s. We keep an explicit ceiling so
// the procedure editor — which can submit 30+ fields × 2 target languages —
// has a defined upper bound and so any deployment platform honours it.
export const maxDuration = 300;

// ── Tunables (kept inline so the test mocks don't need to know them) ─────────
// Worst-case server budget: chunked + parallel languages should stay well under
// this. We use it to pre-empt long-running attempts and surface partial results
// before the client-side abort budget fires.
const REQUEST_DEADLINE_MS = 240_000;
// Max fields per HF call. ProcedureEditor sends 7 base + 2 SEO + many sec__*/FAQ
// fields in a single auto-translate click. One giant prompt was the dominant
// cause of timeouts: the model takes ~3-6 s per ~10 fields, but JSON quality
// degrades and retries explode once the payload crosses ~12 fields.
const FIELDS_PER_CHUNK = 8;
// Per-attempt HF call timeout. With temperature 0 + small chunks, a healthy
// router responds in 4-12 s. 40 s gives headroom for cold routes and the
// longer section/FAQ body translations (sections stage can have bodies of
// 1 000–4 000 characters per field, which push response size toward 4 096
// tokens and need more generation time than short core fields).
const HF_ATTEMPT_TIMEOUT_MS = 40_000;
// Retries per (apiKey, chunk). 1 retry = 2 attempts before failover.
const HF_RETRIES_PER_KEY = 1;
// Concurrency ceiling for DB upserts within one language to avoid pool exhaust.
const DB_UPSERT_CONCURRENCY = 6;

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

// HF returns this hard-coded fallback when it cannot generate a response
// (e.g. router decided the prompt was empty). Treat it as a failed call
// instead of trying to JSON-parse it — that was producing confusing
// "Invalid JSON" errors instead of clean retries / failover.
const HF_EMPTY_FALLBACK = 'Sorry, I could not generate a response.';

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

interface TranslationContext {
    apiKeys: string[];
    model: string;
    deadline: number;
    parentSignal: AbortSignal | null;
}

async function POSTHandler(request: NextRequest) {
    try {
        const body = (await request.json()) as {
            entityType?: string;
            entityId?: number;
            sourceLang?: string;
            sourceLocale?: string;
            fields?: Record<string, string>;
            // Optional target-language filter so the client can split a large
            // translation into smaller, independently-resumable stages
            // (e.g. EN content → EN FAQ → DE content → DE FAQ). When omitted,
            // every supported non-source lang is translated, preserving the
            // legacy single-call behaviour.
            targetLangs?: string[];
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

        // Hoist chatbot config + key collection + model resolution to ONE pass.
        // The previous code re-resolved the model inside translateWithHuggingFace
        // for every target language — small cost, but it was muddying the picture.
        const chatbotConfig = await getChatbotConfig().catch(() => null);
        const apiKeys = collectHuggingFaceApiKeys(chatbotConfig ?? undefined);
        if (apiKeys.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Hugging Face API key not configured.' },
                { status: 503 }
            );
        }
        const model = resolveHuggingFaceModel(chatbotConfig?.model, DEFAULT_HUGGINGFACE_MODEL);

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

        const requestedTargetLangs = Array.isArray(body.targetLangs)
            ? body.targetLangs.filter((lang): lang is string => typeof lang === 'string')
            : null;
        const targetLangs = SUPPORTED_LANGS.filter((lang) => {
            if (lang === body.sourceLang) return false;
            if (requestedTargetLangs && requestedTargetLangs.length > 0) {
                return requestedTargetLangs.includes(lang);
            }
            return true;
        });
        if (targetLangs.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No target languages to translate' },
                { status: 400 }
            );
        }
        const sourceLocaleMeta = normalizeLocaleMetadata(
            body.sourceLocale || body.sourceLang || 'en',
            body.sourceLang || 'en'
        );

        const ctx: TranslationContext = {
            apiKeys,
            model,
            deadline: Date.now() + REQUEST_DEADLINE_MS,
            // Bridge client-cancel to all in-flight HF calls. NextRequest
            // exposes .signal which fires when the client aborts the fetch.
            parentSignal: request.signal ?? null,
        };

        // ── Translate languages IN PARALLEL ─────────────────────────────────
        // The previous sequential loop multiplied per-language latency, which
        // was the dominant cause of client-side timeouts. Each language is
        // independent — translate them concurrently and merge results.
        const settled = await Promise.allSettled(
            targetLangs.map((targetLang) =>
                translateLanguage({
                    ctx,
                    targetLang,
                    sourceLang: body.sourceLang!,
                    sourceLocaleMeta,
                    entityType: body.entityType!,
                    entityId: body.entityId!,
                    fieldsToTranslate,
                })
            )
        );

        const results: Record<
            string,
            | Record<string, string>
            | { _error: string; _fallback?: 'source'; _issues?: Record<string, string[]> }
        > = {};

        targetLangs.forEach((targetLang, index) => {
            const outcome = settled[index];
            if (outcome.status === 'fulfilled') {
                results[targetLang] = outcome.value;
                return;
            }
            const message = safeErrorMessage(outcome.reason, 'Translation failed');
            results[targetLang] = { _error: message, _fallback: 'source' };
        });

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

interface TranslateLanguageInput {
    ctx: TranslationContext;
    targetLang: string;
    sourceLang: string;
    sourceLocaleMeta: ReturnType<typeof normalizeLocaleMetadata>;
    entityType: string;
    entityId: number;
    fieldsToTranslate: Record<string, string>;
}

async function translateLanguage(
    input: TranslateLanguageInput
): Promise<
    | Record<string, string>
    | { _error: string; _fallback?: 'source'; _issues?: Record<string, string[]> }
> {
    const {
        ctx,
        targetLang,
        sourceLang,
        sourceLocaleMeta,
        entityType,
        entityId,
        fieldsToTranslate,
    } = input;

    try {
        const translated = await translateWithHuggingFace(
            ctx,
            fieldsToTranslate,
            sourceLang,
            targetLang
        );

        const localeMeta = normalizeLocaleMetadata(targetLang, targetLang);
        const accepted: Record<string, string> = {};
        const rejectedIssues: Record<string, string[]> = {};
        const upsertJobs: Array<() => Promise<void>> = [];

        for (const [fieldName, value] of Object.entries(translated)) {
            if (!value || !String(value).trim()) continue;

            const trimmed = String(value).trim();
            const autoDetection = detectAutoTranslatedContent({
                value: trimmed,
                explicitAutoTranslated: true,
                provider: 'huggingface',
            });
            const quality = validateTranslationQuality({
                sourceValue: fieldsToTranslate[fieldName],
                translatedValue: trimmed,
                sourceLang,
                targetLang,
                targetLocale: localeMeta.locale,
            });

            if (!quality.isValid) {
                rejectedIssues[fieldName] = quality.issues;
                continue;
            }

            const useSlug = SEO_SLUG_FIELDS.has(fieldName);
            const slugData = useSlug
                ? generateLocalizedSlug(trimmed, localeMeta.locale)
                : { slug: null, encodedSlug: null };

            upsertJobs.push(() =>
                upsertContentTranslation({
                    entity_type: entityType,
                    entity_id: entityId,
                    field_name: fieldName,
                    lang: targetLang,
                    locale: localeMeta.locale,
                    value: trimmed,
                    auto_translated: 1,
                    human_verified: 0,
                    source_lang: sourceLang,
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
                })
            );

            accepted[fieldName] = trimmed;
        }

        // Bounded-concurrency upserts: large procedures persist 20+ rows per
        // language and the previous code awaited every row sequentially. A small
        // pool-friendly concurrency keeps DB latency negligible vs. HF.
        await runWithConcurrency(upsertJobs, DB_UPSERT_CONCURRENCY);

        if (Object.keys(accepted).length > 0) {
            return accepted;
        }

        if (Object.keys(rejectedIssues).length > 0) {
            return {
                _error: 'Translation quality validation failed',
                _fallback: 'source',
                _issues: rejectedIssues,
            };
        }

        return {
            _error: 'Translation service returned no usable fields',
            _fallback: 'source',
        };
    } catch (error) {
        const message = safeErrorMessage(error, 'Translation failed');
        return { _error: message, _fallback: 'source' };
    }
}

async function runWithConcurrency(
    jobs: Array<() => Promise<void>>,
    concurrency: number
): Promise<void> {
    if (jobs.length === 0) return;
    const limit = Math.max(1, Math.min(concurrency, jobs.length));
    let cursor = 0;
    const workers = Array.from({ length: limit }, async () => {
        while (cursor < jobs.length) {
            const index = cursor++;
            await jobs[index]();
        }
    });
    await Promise.all(workers);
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
        paths.add('/procedures-sitemap.xml');
    }

    if (row.entity_type === 'staff' && row.staff_slug && row.location_slug) {
        for (const locale of locales) {
            paths.add(`${localePrefix(locale)}/staff/${row.staff_slug}/${row.location_slug}`);
        }
        paths.add('/staff-sitemap.xml');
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

function chunkFields(
    fields: Record<string, string>,
    chunkSize: number
): Array<Record<string, string>> {
    const entries = Object.entries(fields);
    if (entries.length <= chunkSize) {
        return [fields];
    }
    const chunks: Array<Record<string, string>> = [];
    for (let i = 0; i < entries.length; i += chunkSize) {
        chunks.push(Object.fromEntries(entries.slice(i, i + chunkSize)));
    }
    return chunks;
}

function buildTranslationPrompt(
    fields: Record<string, string>,
    sourceName: string,
    targetName: string
): string {
    return `You are a professional medical translator for a luxury plastic surgery clinic website (Art Medical Center in Szczecin, Poland).

Translate the following JSON fields from ${sourceName} to ${targetName}.
Keep the same JSON structure and field names. Only translate the values.
Maintain medical terminology accuracy and a premium, professional tone.
Do NOT add any explanation or markdown. Return ONLY valid JSON.

${JSON.stringify(fields, null, 2)}`;
}

async function translateWithHuggingFace(
    ctx: TranslationContext,
    fields: Record<string, string>,
    sourceLang: string,
    targetLang: string
): Promise<Record<string, string>> {
    const sourceName = LANG_NAMES[sourceLang as keyof typeof LANG_NAMES] || sourceLang;
    const targetName = LANG_NAMES[targetLang as keyof typeof LANG_NAMES] || targetLang;

    const chunks = chunkFields(fields, FIELDS_PER_CHUNK);
    const merged: Record<string, string> = {};

    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
        if (Date.now() >= ctx.deadline) {
            // Surface a clean partial result for whatever already merged; if
            // nothing landed yet we still throw so the caller can fall back.
            if (Object.keys(merged).length > 0) {
                log.warn('Auto-translate request budget exhausted, returning partial result', {
                    route: '/api/translations/auto-translate',
                    targetLang,
                    completedChunks: chunkIndex,
                    totalChunks: chunks.length,
                    fieldsTranslated: Object.keys(merged).length,
                });
                return merged;
            }
            throw new Error('Translation request budget exhausted');
        }

        const chunkResult = await translateChunkWithFailover({
            ctx,
            chunk: chunks[chunkIndex],
            sourceName,
            targetName,
            sourceLang,
            targetLang,
            chunkIndex,
            totalChunks: chunks.length,
        });
        Object.assign(merged, chunkResult);
    }

    return merged;
}

interface TranslateChunkInput {
    ctx: TranslationContext;
    chunk: Record<string, string>;
    sourceName: string;
    targetName: string;
    sourceLang: string;
    targetLang: string;
    chunkIndex: number;
    totalChunks: number;
}

async function translateChunkWithFailover(
    input: TranslateChunkInput
): Promise<Record<string, string>> {
    const { ctx, chunk, sourceName, targetName, sourceLang, targetLang, chunkIndex, totalChunks } =
        input;
    const prompt = buildTranslationPrompt(chunk, sourceName, targetName);

    let lastRateLimitError: HuggingFaceTranslationError | null = null;

    for (let keyIndex = 0; keyIndex < ctx.apiKeys.length; keyIndex += 1) {
        for (let attempt = 0; attempt <= HF_RETRIES_PER_KEY; attempt += 1) {
            // Compose a per-attempt timeout with the parent (request) signal so
            // a client cancel propagates instantly to the in-flight fetch.
            const attemptController = new AbortController();
            const remainingBudget = Math.max(0, ctx.deadline - Date.now());
            const attemptTimeoutMs = Math.min(HF_ATTEMPT_TIMEOUT_MS, remainingBudget);
            if (attemptTimeoutMs <= 0) {
                throw new Error('Hugging Face request budget exhausted');
            }
            const timeoutId = setTimeout(() => attemptController.abort(), attemptTimeoutMs);
            const onParentAbort = () => attemptController.abort();
            ctx.parentSignal?.addEventListener('abort', onParentAbort, { once: true });

            try {
                const text = await callHuggingFaceChat(
                    ctx.apiKeys[keyIndex],
                    ctx.model,
                    [{ role: 'user', content: prompt }],
                    // Temperature 0 produces strictly deterministic JSON,
                    // dramatically reducing parse failures vs. 0.2.
                    0,
                    // 4 096 tokens: sections / FAQ stages can contain long
                    // Polish body content (1 000–4 000 chars per field); the
                    // previous 2 048 limit caused response truncation and thus
                    // invalid JSON for section-heavy chunks, permanently
                    // failing stages 2 and 5.
                    4096,
                    attemptController.signal
                );
                clearTimeout(timeoutId);
                ctx.parentSignal?.removeEventListener('abort', onParentAbort);

                if (!text || text.trim() === HF_EMPTY_FALLBACK) {
                    throw new Error('Empty response from Hugging Face');
                }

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
                ctx.parentSignal?.removeEventListener('abort', onParentAbort);

                if (ctx.parentSignal?.aborted) {
                    throw new Error('Translation cancelled by client');
                }

                if (error instanceof Error && error.name === 'AbortError') {
                    if (attempt < HF_RETRIES_PER_KEY) {
                        await sleep(getRetryDelayMs(attempt));
                        continue;
                    }
                    log.warn('Hugging Face translation timed out, attempting key failover', {
                        route: '/api/translations/auto-translate',
                        sourceLang,
                        targetLang,
                        chunkIndex,
                        totalChunks,
                        keyIndex,
                        totalKeys: ctx.apiKeys.length,
                    });
                    if (keyIndex < ctx.apiKeys.length - 1) {
                        break;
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

                        if (attempt < HF_RETRIES_PER_KEY) {
                            await sleep(getRetryDelayMs(attempt, apiError.retryAfterSeconds));
                            continue;
                        }

                        if (keyIndex < ctx.apiKeys.length - 1) {
                            log.warn('Hugging Face translation quota reached, switching API key', {
                                route: '/api/translations/auto-translate',
                                keyIndex,
                                totalKeys: ctx.apiKeys.length,
                                sourceLang,
                                targetLang,
                                chunkIndex,
                                totalChunks,
                            });
                            break;
                        }
                    }
                }

                if (error instanceof HuggingFaceTranslationError && error.status === 429) {
                    lastRateLimitError = error;

                    if (attempt < HF_RETRIES_PER_KEY) {
                        await sleep(getRetryDelayMs(attempt, error.retryAfterSeconds));
                        continue;
                    }

                    if (keyIndex < ctx.apiKeys.length - 1) {
                        log.warn('Hugging Face translation quota reached, switching API key', {
                            route: '/api/translations/auto-translate',
                            keyIndex,
                            totalKeys: ctx.apiKeys.length,
                            sourceLang,
                            targetLang,
                            chunkIndex,
                            totalChunks,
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
