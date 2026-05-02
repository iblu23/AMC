import { log } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from '../../auth';
import { SEO_SLUG_FIELDS, SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../../constants';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { isSupportedTranslationEntity, parseTranslationEntityId } from '../../rbac';
import {
    detectAutoTranslatedContent,
    generateLocalizedSlug,
    normalizeLocaleMetadata,
    validateTranslationQuality,
} from '@/server/services/translationIntegrityService';
import { upsertContentTranslation, getContentTranslationColumns } from '../../_lib/upsertContentTranslation';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

interface TranslationInputMetadata {
    value: string;
    sourceValue?: string;
    sourceLang?: string;
    sourceLocale?: string;
    locale?: string;
    autoTranslated?: boolean;
    humanVerified?: boolean;
    provider?: string;
    engine?: string;
    verificationNotes?: string;
    verifiedBy?: number;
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

function parseTranslationValue(rawValue: unknown): TranslationInputMetadata | null {
    if (rawValue == null) return null;

    if (typeof rawValue === 'string' || typeof rawValue === 'number') {
        const value = String(rawValue).trim();
        if (!value) return null;
        return { value };
    }

    if (typeof rawValue !== 'object' || Array.isArray(rawValue)) {
        return null;
    }

    const input = rawValue as Record<string, unknown>;
    const value = String(input.value ?? '').trim();
    if (!value) return null;

    return {
        value,
        sourceValue: typeof input.sourceValue === 'string' ? input.sourceValue : undefined,
        sourceLang: typeof input.sourceLang === 'string' ? input.sourceLang : undefined,
        sourceLocale: typeof input.sourceLocale === 'string' ? input.sourceLocale : undefined,
        locale: typeof input.locale === 'string' ? input.locale : undefined,
        autoTranslated:
            typeof input.autoTranslated === 'boolean'
                ? input.autoTranslated
                : typeof input.auto_translated === 'boolean'
                  ? input.auto_translated
                  : undefined,
        humanVerified:
            typeof input.humanVerified === 'boolean'
                ? input.humanVerified
                : typeof input.human_verified === 'boolean'
                  ? input.human_verified
                  : undefined,
        provider:
            typeof input.provider === 'string'
                ? input.provider
                : typeof input.translation_provider === 'string'
                  ? input.translation_provider
                  : undefined,
        engine:
            typeof input.engine === 'string'
                ? input.engine
                : typeof input.translation_engine === 'string'
                  ? input.translation_engine
                  : undefined,
        verificationNotes:
            typeof input.verificationNotes === 'string'
                ? input.verificationNotes
                : typeof input.verification_notes === 'string'
                  ? input.verification_notes
                  : undefined,
        verifiedBy:
            typeof input.verifiedBy === 'number'
                ? input.verifiedBy
                : typeof input.verified_by === 'number'
                  ? input.verified_by
                  : undefined,
    };
}

function parseIssues(value: string | null): string[] {
    if (!value) return [];
    try {
        const parsed = JSON.parse(value) as unknown;
        return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
    } catch {
        return [];
    }
}

function splitAdditionalCostLabels(value: string): string[] {
    return value
        .split(/\r?\n|[|;,]+/g)
        .map((item) => item.trim())
        .filter(Boolean);
}

async function fetchPriceCatalogAdditionalCostLabels(entryId: number): Promise<string[]> {
    const { rows } = await query<{ additional_costs: unknown }>(
        `SELECT additional_costs
         FROM price_catalog_entries
         WHERE id = $1
         LIMIT 1`,
        [entryId]
    );

    const additionalCosts = rows[0]?.additional_costs;
    if (!Array.isArray(additionalCosts)) return [];

    const labels: string[] = [];
    for (const item of additionalCosts as Array<{ label?: unknown }>) {
        if (typeof item?.label !== 'string') continue;
        const normalized = item.label.trim();
        if (!normalized) continue;
        labels.push(normalized);
    }

    return labels;
}

async function upsertIndexedAdditionalCostLabelTranslations(input: {
    entityId: number;
    lang: string;
    locale: string;
    translatedLabelsRaw: string;
    sourceLabelsRaw?: string;
    sourceLang: string | null;
    sourceLocale: string | null;
    provider: string | null;
    engine: string | null;
}) {
    const translatedLabels = splitAdditionalCostLabels(input.translatedLabelsRaw);
    if (translatedLabels.length === 0) return;

    const sourceLabels = splitAdditionalCostLabels(input.sourceLabelsRaw ?? '');
    const canonicalLabels = await fetchPriceCatalogAdditionalCostLabels(input.entityId);
    const maxItems = canonicalLabels.length > 0 ? canonicalLabels.length : translatedLabels.length;
    const labelsToPersist = translatedLabels.slice(0, maxItems);

    for (let index = 0; index < labelsToPersist.length; index += 1) {
        const fieldName = `additional_cost_label_${index + 1}`;
        const value = labelsToPersist[index];
        const sourceValue = sourceLabels[index] ?? canonicalLabels[index] ?? null;

        await upsertContentTranslation({
            entity_type: 'price_catalog_entries',
            entity_id: input.entityId,
            field_name: fieldName,
            lang: input.lang,
            locale: input.locale,
            value,
            auto_translated: 1,
            human_verified: 0,
            source_lang: input.sourceLang,
            source_locale: input.sourceLocale,
            source_value: sourceValue,
            translation_provider: input.provider,
            translation_engine: input.engine,
        });
    }
}

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        if (!isSupportedTranslationEntity(entityType)) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        const parsedEntityId = parseTranslationEntityId(entityId);
        if (!parsedEntityId) {
            return NextResponse.json(
                { success: false, error: 'Invalid entityId' },
                { status: 400 }
            );
        }

        const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.READ, {
            entityType,
        });
        if (!auth.allowed) return auth.response;

        const lang = request.nextUrl.searchParams.get('lang');

        let sql = 'SELECT * FROM content_translations WHERE entity_type = $1 AND entity_id = $2';
        const queryParams: (string | number)[] = [entityType, parsedEntityId];

        if (lang && SUPPORTED_LANGS.includes(lang as (typeof SUPPORTED_LANGS)[number])) {
            sql += ' AND lang = $3';
            queryParams.push(lang);
        }

        sql += ' ORDER BY lang, field_name';

        const { rows } = await query<{
            lang: string;
            locale: string | null;
            field_name: string;
            value: string;
            auto_translated: number | boolean;
            human_verified: number | boolean;
            source_lang: string | null;
            source_locale: string | null;
            source_value: string | null;
            translation_provider: string | null;
            translation_engine: string | null;
            translation_confidence: number | null;
            linguistic_score: number | null;
            cultural_score: number | null;
            validation_status: string | null;
            validation_issues: string | null;
            slug: string | null;
            slug_encoded: string | null;
            is_rtl: number | boolean | null;
            verified_at: string | null;
        }>(sql, queryParams);

        const grouped: Record<
            string,
            Record<
                string,
                {
                    value: string;
                    auto_translated: boolean;
                    human_verified: boolean;
                    source_lang: string | null;
                    source_locale: string | null;
                    source_value: string | null;
                    translation_provider: string | null;
                    translation_engine: string | null;
                    translation_confidence: number | null;
                    linguistic_score: number | null;
                    cultural_score: number | null;
                    validation_status: string | null;
                    validation_issues: string[];
                    slug: string | null;
                    slug_encoded: string | null;
                    locale: string | null;
                    is_rtl: boolean;
                    verified_at: string | null;
                }
            >
        > = {};
        for (const row of rows) {
            if (!grouped[row.lang]) grouped[row.lang] = {};
            grouped[row.lang][row.field_name] = {
                value: row.value,
                auto_translated: Boolean(row.auto_translated),
                human_verified: Boolean(row.human_verified),
                source_lang: row.source_lang,
                source_locale: row.source_locale,
                source_value: row.source_value,
                translation_provider: row.translation_provider,
                translation_engine: row.translation_engine,
                translation_confidence: row.translation_confidence,
                linguistic_score: row.linguistic_score,
                cultural_score: row.cultural_score,
                validation_status: row.validation_status,
                validation_issues: parseIssues(row.validation_issues),
                slug: row.slug,
                slug_encoded: row.slug_encoded,
                locale: row.locale,
                is_rtl: Boolean(row.is_rtl),
                verified_at: row.verified_at,
            };
        }

        return NextResponse.json({ success: true, data: grouped });
    } catch (error) {
        log.error('Error fetching translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch translations' },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/translations/[entityType]/[entityId]',
});

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        if (!isSupportedTranslationEntity(entityType)) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        const parsedEntityId = parseTranslationEntityId(entityId);
        if (!parsedEntityId) {
            return NextResponse.json(
                { success: false, error: 'Invalid entityId' },
                { status: 400 }
            );
        }

        const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.WRITE, {
            entityType,
        });
        if (!auth.allowed) return auth.response;

        const body = (await request.json()) as {
            sourceLang?: string;
            sourceLocale?: string;
            translations?: Record<string, Record<string, unknown>>;
        };

        if (!body.translations || typeof body.translations !== 'object') {
            return NextResponse.json(
                { success: false, error: 'translations object is required' },
                { status: 400 }
            );
        }

        const allowedFields = TRANSLATABLE_FIELDS[entityType];
        if (!allowedFields) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        let savedCount = 0;
        const rejected: Array<{ locale: string; field: string; issues: string[] }> = [];

        for (const [langOrLocale, fields] of Object.entries(body.translations)) {
            const localeMeta = normalizeLocaleMetadata(langOrLocale, body.sourceLang || 'en');
            if (!SUPPORTED_LANGS.includes(localeMeta.lang as (typeof SUPPORTED_LANGS)[number])) {
                continue;
            }

            for (const [fieldName, value] of Object.entries(fields || {})) {
                if (!isAllowedTranslatableField(entityType, allowedFields, fieldName)) continue;

                const parsedValue = parseTranslationValue(value);
                if (!parsedValue) {
                    await query(
                        `DELETE FROM content_translations
                         WHERE entity_type = $1 AND entity_id = $2 AND field_name = $3 AND lang = $4`,
                        [entityType, parsedEntityId, fieldName, localeMeta.lang]
                    );
                    continue;
                }

                const sourceLang = parsedValue.sourceLang || body.sourceLang || null;
                const sourceLocale = parsedValue.sourceLocale || body.sourceLocale || sourceLang;
                const autoDetection = detectAutoTranslatedContent({
                    value: parsedValue.value,
                    explicitAutoTranslated: parsedValue.autoTranslated,
                    provider: parsedValue.provider,
                });
                const quality = validateTranslationQuality({
                    sourceValue: parsedValue.sourceValue,
                    translatedValue: parsedValue.value,
                    sourceLang,
                    targetLang: localeMeta.lang,
                    targetLocale: parsedValue.locale || localeMeta.locale,
                });

                if (autoDetection.autoTranslated && !quality.isValid) {
                    rejected.push({
                        locale: localeMeta.locale,
                        field: fieldName,
                        issues: quality.issues,
                    });
                    continue;
                }

                const useSlug = SEO_SLUG_FIELDS.has(fieldName);
                const slugData = useSlug
                    ? generateLocalizedSlug(
                          parsedValue.value,
                          parsedValue.locale || localeMeta.locale
                      )
                    : { slug: null, encodedSlug: null };
                const humanVerified =
                    typeof parsedValue.humanVerified === 'boolean'
                        ? parsedValue.humanVerified
                        : !autoDetection.autoTranslated;

                await upsertContentTranslation({
                    entity_type: entityType,
                    entity_id: parsedEntityId,
                    field_name: fieldName,
                    lang: localeMeta.lang,
                    locale: parsedValue.locale || localeMeta.locale,
                    value: parsedValue.value,
                    auto_translated: autoDetection.autoTranslated ? 1 : 0,
                    human_verified: humanVerified ? 1 : 0,
                    source_lang: sourceLang,
                    source_locale: sourceLocale,
                    source_value: parsedValue.sourceValue || null,
                    translation_provider: parsedValue.provider || null,
                    translation_engine: parsedValue.engine || null,
                    translation_confidence: autoDetection.confidence,
                    linguistic_score: quality.linguisticScore,
                    cultural_score: quality.culturalScore,
                    validation_status: quality.isValid ? 'passed' : 'failed',
                    validation_issues: JSON.stringify(quality.issues),
                    slug: slugData.slug,
                    slug_encoded: slugData.encodedSlug,
                    is_rtl: localeMeta.isRtl ? 1 : 0,
                    verification_notes: parsedValue.verificationNotes || null,
                    verified_at: humanVerified ? new Date() : null,
                    verified_by: parsedValue.verifiedBy || null,
                });
                savedCount += 1;

                if (
                    entityType === 'price_catalog_entries' &&
                    fieldName === 'additional_cost_labels'
                ) {
                    await upsertIndexedAdditionalCostLabelTranslations({
                        entityId: parsedEntityId,
                        lang: localeMeta.lang,
                        locale: parsedValue.locale || localeMeta.locale,
                        translatedLabelsRaw: parsedValue.value,
                        sourceLabelsRaw: parsedValue.sourceValue,
                        sourceLang,
                        sourceLocale,
                        provider: parsedValue.provider || null,
                        engine: parsedValue.engine || null,
                    });
                }
            }
        }

        if (savedCount === 0 && rejected.length > 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Validation failed for auto-translated content',
                    data: { rejected },
                },
                { status: 422 }
            );
        }

        return NextResponse.json({
            success: true,
            message: `Saved ${savedCount} translations`,
            data: { savedCount, rejected },
        });
    } catch (error) {
        log.error('Error saving translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to save translations' },
            { status: 500 }
        );
    }
}

export const PUT = withErrorHandling(PUTHandler, {
    route: '/api/translations/[entityType]/[entityId]',
});

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        if (!isSupportedTranslationEntity(entityType)) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        const parsedEntityId = parseTranslationEntityId(entityId);
        if (!parsedEntityId) {
            return NextResponse.json(
                { success: false, error: 'Invalid entityId' },
                { status: 400 }
            );
        }

        const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.PUBLISH, {
            entityType,
        });
        if (!auth.allowed) return auth.response;

        await query('DELETE FROM content_translations WHERE entity_type = $1 AND entity_id = $2', [
            entityType,
            parsedEntityId,
        ]);

        return NextResponse.json({ success: true, message: 'Translations deleted' });
    } catch (error) {
        log.error('Error deleting translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete translations' },
            { status: 500 }
        );
    }
}

export const DELETE = withErrorHandling(DELETEHandler, {
    route: '/api/translations/[entityType]/[entityId]',
});

async function PATCHHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        if (!isSupportedTranslationEntity(entityType)) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        const parsedEntityId = parseTranslationEntityId(entityId);
        if (!parsedEntityId) {
            return NextResponse.json(
                { success: false, error: 'Invalid entityId' },
                { status: 400 }
            );
        }

        const allowedFields = TRANSLATABLE_FIELDS[entityType];
        if (!allowedFields) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        const body = (await request.json().catch(() => ({}))) as {
            lang?: string;
            fields?: string[];
            verificationNotes?: string;
            verifyAllAutoTranslated?: boolean;
        };

        const requiredPermission = body.verifyAllAutoTranslated
            ? TRANSLATION_PERMISSIONS.PUBLISH
            : TRANSLATION_PERMISSIONS.REVIEW;
        const auth = await requireTranslationPermission(request, requiredPermission, {
            entityType,
        });
        if (!auth.allowed) return auth.response;

        // Validate lang before fetching DB columns so we can return 400 early.
        let normalizedLang: string | null = null;
        if (body.lang) {
            const localeMeta = normalizeLocaleMetadata(body.lang, body.lang);
            if (!SUPPORTED_LANGS.includes(localeMeta.lang as (typeof SUPPORTED_LANGS)[number])) {
                return NextResponse.json(
                    { success: false, error: 'Invalid lang parameter' },
                    { status: 400 }
                );
            }
            normalizedLang = localeMeta.lang;
        }

        let filteredFields: string[] | null = null;
        if (!body.verifyAllAutoTranslated) {
            const fields = Array.isArray(body.fields)
                ? body.fields.filter((field) =>
                      isAllowedTranslatableField(entityType, allowedFields, field)
                  )
                : [];

            if (fields.length === 0) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'fields is required unless verifyAllAutoTranslated is true',
                    },
                    { status: 400 }
                );
            }
            filteredFields = fields;
        }

        // Build SET and WHERE clauses defensively — optional columns
        // (verified_by, verified_at, verification_notes, auto_translated,
        // updated_at) may not exist in older DB deployments. Mirror the same
        // column-existence check used by upsertContentTranslation.
        const availableColumns = await getContentTranslationColumns();

        if (!availableColumns.has('human_verified')) {
            // Table predates the human_verified column; nothing to mark verified.
            return NextResponse.json({
                success: true,
                data: { verifiedCount: 0, verified: {} },
            });
        }

        // Params list: $1 = entityType, $2 = entityId, then dynamically appended.
        const queryParams: Array<string | number | string[] | null> = [
            entityType,
            parsedEntityId,
        ];

        const setClauses: string[] = ['human_verified = 1'];

        if (availableColumns.has('verification_notes')) {
            queryParams.push(body.verificationNotes?.trim() || null);
            setClauses.push(`verification_notes = $${queryParams.length}`);
        }

        if (availableColumns.has('verified_by')) {
            queryParams.push(auth.user.id);
            setClauses.push(`verified_by = $${queryParams.length}`);
        }

        if (availableColumns.has('verified_at')) {
            setClauses.push('verified_at = CURRENT_TIMESTAMP');
        }

        if (availableColumns.has('updated_at')) {
            setClauses.push('updated_at = CURRENT_TIMESTAMP');
        }

        let whereSql = 'WHERE entity_type = $1 AND entity_id = $2 AND human_verified = 0';

        if (availableColumns.has('auto_translated')) {
            whereSql += ' AND auto_translated = 1';
        }

        if (normalizedLang) {
            queryParams.push(normalizedLang);
            whereSql += ` AND lang = $${queryParams.length}`;
        }

        if (filteredFields) {
            queryParams.push(filteredFields);
            whereSql += ` AND field_name = ANY($${queryParams.length}::text[])`;
        }

        const { rows } = await query<{ lang: string; field_name: string }>(
            `UPDATE content_translations
             SET ${setClauses.join(', ')}
             ${whereSql}
             RETURNING lang, field_name`,
            queryParams
        );

        const verified: Record<string, string[]> = {};
        for (const row of rows) {
            if (!verified[row.lang]) verified[row.lang] = [];
            verified[row.lang].push(row.field_name);
        }

        return NextResponse.json({
            success: true,
            data: {
                verifiedCount: rows.length,
                verified,
            },
        });
    } catch (error) {
        log.error('Error verifying translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to verify translations' },
            { status: 500 }
        );
    }
}

export const PATCH = withErrorHandling(PATCHHandler, {
    route: '/api/translations/[entityType]/[entityId]',
});

export const POST = methodNotAllowed('POST');
