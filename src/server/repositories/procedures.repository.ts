import { db } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    procedures,
    procedureSeoMetadata,
    procedureSlugRedirects,
    procedureCategories,
    procedureSteps,
    staffProcedures,
    // services, // unused import
    staff,
    images,
    priceHistory,
    contentTranslations,
    adminUsers,
    priceCatalogEntries,
    priceCatalogAdditionalCosts,
    priceCatalogEntryStaff,
    priceManagerCategoryOptions,
    priceManagerSubcategoryOptions,
    procedureTreatments,
    procedureTreatmentVersions,
    procedureTreatmentComments,
    procedureTreatmentAuditLogs,
} from '@/db/schema';
import { eq, and, ne, asc, desc, sql, inArray, isNotNull, getTableColumns } from 'drizzle-orm';
import type { QueryResultRow } from 'pg';
import { assertSchemaReady } from '@/server/repositories/priceCatalog.repository';
import { generateSlug } from '@/db/helpers';
import { query as executeRawSql } from '@/db/query';
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('amc.procedures.repository');

type TranslationRow = {
    entity_id: number;
    field_name: string;
    value: string;
};

type ProcedureFieldTranslationRow = {
    field_name: string;
    value: string;
};

function getPgErrorCode(error: unknown): string | null {
    if (typeof error === 'object' && error !== null && 'code' in error) {
        const code = (error as { code?: unknown }).code;
        if (typeof code === 'string' && code.length > 0) {
            return code;
        }
    }
    if (typeof error === 'object' && error !== null && 'cause' in error) {
        return getPgErrorCode((error as { cause?: unknown }).cause);
    }
    return null;
}

function getPgErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === 'string') {
            return message;
        }
    }
    if (typeof error === 'object' && error !== null && 'cause' in error) {
        const causeMessage = getPgErrorMessage((error as { cause?: unknown }).cause);
        if (causeMessage) return causeMessage;
    }
    return '';
}

function isUndefinedColumnError(error: unknown): boolean {
    const code = getPgErrorCode(error);
    if (code === '42703') {
        return true;
    }

    const message = getPgErrorMessage(error).toLowerCase();
    return message.includes('column') && message.includes('does not exist');
}

function isLegacyInsertCompatibilityError(error: unknown): boolean {
    const code = getPgErrorCode(error);
    if (code === '22P02' || code === '42703') {
        return true;
    }

    if (code === '23502') {
        const message = getPgErrorMessage(error).toLowerCase();
        return message.includes('column "price"') && message.includes('not-null');
    }

    return false;
}

function isLegacyPriceNotNullError(error: unknown): boolean {
    const code = getPgErrorCode(error);
    if (code !== '23502') return false;
    const message = getPgErrorMessage(error).toLowerCase();
    return message.includes('column "price"') && message.includes('not-null');
}

const MODERN_PROCEDURE_SELECT_COLUMNS = `
    p.id,
    p.name,
    p.slug,
    p.description,
    p.detailed_description,
    p.category,
    p.subcategory,
    p.category_id,
    p.requirements,
    p.preparations,
    p.contraindications,
    p.adverse_events,
    p.service_id,
    p.duration,
    p.duration_minutes,
    p.recovery_time,
    p.results,
    p.price::float8 AS price,
    p.price_range,
    p.price_text,
    p.pricing_config,
    p.image_url,
    p.before_after_images,
    p.is_active,
    p.is_featured,
    p.order_index,
    p.staff_ids,
    p.seo_title,
    p.seo_description,
    p.seo_keywords,
    p.canonical_url,
    p.og_title,
    p.og_description,
    p.og_image_url,
    p.og_image_alt,
    p.image_alt,
    p.seo_score,
    p.seo_data,
    p.schema_markup,
    p.is_archived,
    p.created_at,
    p.updated_at
`;

const LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS = `
    p.id,
    p.name,
    p.slug,
    p.description,
    p.detailed_description,
    p.category,
    p.subcategory,
    NULL::integer AS category_id,
    p.requirements,
    p.preparations,
    p.contraindications,
    p.adverse_events,
    p.service_id,
    NULL::text AS duration,
    p.duration_minutes,
    NULL::text AS recovery_time,
    NULL::text AS results,
    p.price::float8 AS price,
    NULL::text AS price_range,
    p.price_text,
    p.pricing_config,
    p.image_url,
    NULL::json AS before_after_images,
    p.is_active,
    p.is_featured,
    p.order_index,
    p.staff_ids,
    p.seo_title,
    p.seo_description,
    p.seo_keywords,
    p.canonical_url,
    p.og_title,
    p.og_description,
    p.og_image_url,
    p.og_image_alt,
    p.image_alt,
    p.seo_score,
    p.seo_data,
    p.schema_markup,
    p.is_archived,
    p.created_at,
    p.updated_at
`;

async function runProcedureReadWithLegacyFallback<T extends QueryResultRow>(input: {
    modernSql: string;
    modernParams?: unknown[];
    legacySql: string;
    legacyParams?: unknown[];
    context:
        | 'listProcedures'
        | 'listFeaturedProcedures'
        | 'findProcedureById'
        | 'findProcedureBySlugOrId'
        | 'findProcedureBySlug';
}) {
    try {
        const result = await executeRawSql<T>(input.modernSql, input.modernParams ?? []);
        return result.rows;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        log.warn('Legacy procedures schema detected; using compatibility query', {
            route: 'procedures.repository',
            context: input.context,
            error: error instanceof Error ? error.message : String(error),
        });

        const result = await executeRawSql<T>(input.legacySql, input.legacyParams ?? []);
        return result.rows;
    }
}

async function insertProcedureWithLegacyColumns(input: {
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    description: string | null;
    detailedDescription: string | null;
    requirements: string | null;
    preparations: string | null;
    contraindications: string | null;
    adverseEvents: string | null;
    price: number | null;
    durationMinutes: number;
    imageUrl: string | null;
    isActive: boolean;
    isFeatured: boolean;
    serviceId: number | null;
}) {
    const result = await executeRawSql<{ id: number }>(
        `INSERT INTO procedures (
            name,
            slug,
            category,
            subcategory,
            description,
            detailed_description,
            requirements,
            preparations,
            contraindications,
            adverse_events,
            price,
            duration_minutes,
            image_url,
            is_active,
            is_featured,
            service_id
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16
        ) RETURNING id`,
        [
            input.name,
            input.slug,
            input.category,
            input.subcategory,
            input.description,
            input.detailedDescription,
            input.requirements,
            input.preparations,
            input.contraindications,
            input.adverseEvents,
            input.price,
            input.durationMinutes,
            input.imageUrl,
            input.isActive ? 1 : 0,
            input.isFeatured ? 1 : 0,
            input.serviceId,
        ]
    );

    return result.rows[0]?.id ?? null;
}

export async function findProcedureBySlug(slug: string) {
    const rows = await runProcedureReadWithLegacyFallback({
        context: 'findProcedureBySlug',
        modernSql: `
            SELECT
                ${MODERN_PROCEDURE_SELECT_COLUMNS}
            FROM procedures p
            WHERE p.slug = $1
            LIMIT 1
        `,
        modernParams: [slug],
        legacySql: `
            SELECT
                ${LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS}
            FROM procedures p
            WHERE p.slug = $1
            LIMIT 1
        `,
        legacyParams: [slug],
    });
    return rows[0] ?? null;
}

export async function resolveProcedureRedirect(slug: string) {
    const rows = await db
        .select({ newSlug: procedureSlugRedirects.newSlug })
        .from(procedureSlugRedirects)
        .where(eq(procedureSlugRedirects.oldSlug, slug))
        .limit(1);
    return rows[0]?.newSlug ?? null;
}

export async function insertProcedureSlugRedirect(
    procedureId: number,
    oldSlug: string,
    newSlug: string
) {
    await db
        .insert(procedureSlugRedirects)
        .values({
            procedureId,
            oldSlug,
            newSlug,
        })
        .onConflictDoUpdate({
            target: procedureSlugRedirects.oldSlug,
            set: {
                procedureId,
                newSlug,
                updatedAt: new Date(),
            },
        });
}

export async function deleteProcedureSlugRedirects(procedureId: number) {
    await db
        .delete(procedureSlugRedirects)
        .where(eq(procedureSlugRedirects.procedureId, procedureId));
}

export async function updateProcedureAtomic(input: {
    id: number;
    previousSlug: string | null;
    slug: string;
    name: string;
    category: string | null;
    subcategory: string | null;
    categoryId?: number | null;
    description: string | null;
    detailedDescription: string | null;
    requirements: string | null;
    preparations: string | null;
    contraindications: string | null;
    adverseEvents: string | null;
    price: number | null;
    priceText: string | null;
    pricingConfig: unknown;
    durationMinutes: number;
    imageUrl: string | null;
    isActive: boolean;
    isFeatured: boolean;
    staffIdsJson: string;
    serviceId: number | null;
    seoTitle: string | null;
    seoDescription: string | null;
    seoKeywords: string | null;
    canonicalUrl: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImageUrl: string | null;
    ogImageAlt: string | null;
    imageAlt: string | null;
    seoScore: number;
    seoData?: unknown;
    schemaMarkup?: string | null;
    staffIds?: number[];
    priceChange?: {
        oldPrice: number;
        newPrice: number;
        changedBy: number | null;
    };
}) {
    await db.transaction(async (tx) => {
        // Pessimistic lock
        const lockRows = await tx
            .select({ slug: procedures.slug })
            .from(procedures)
            .where(eq(procedures.id, input.id))
            .for('update');

        if (!lockRows[0]) {
            const notFoundError = new Error('Procedure not found');
            (notFoundError as Error & { code?: string }).code = 'P404';
            throw notFoundError;
        }

        const existingSlug = lockRows[0].slug;

        // Check slug collision
        const collisionRows = await tx
            .select({ id: procedures.id })
            .from(procedures)
            .where(and(eq(procedures.slug, input.slug), ne(procedures.id, input.id)))
            .limit(1);

        if (collisionRows[0]) {
            const conflictError = new Error('Procedure slug already exists');
            (conflictError as Error & { code?: string }).code = '23505';
            throw conflictError;
        }

        // Update procedure
        await tx
            .update(procedures)
            .set({
                name: input.name,
                slug: input.slug,
                category: input.category,
                subcategory: input.subcategory,
                ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
                description: input.description,
                detailedDescription: input.detailedDescription,
                requirements: input.requirements,
                preparations: input.preparations,
                contraindications: input.contraindications,
                adverseEvents: input.adverseEvents,
                price: input.price != null ? String(input.price) : null,
                priceText: input.priceText,
                pricingConfig: input.pricingConfig ?? null,
                durationMinutes: input.durationMinutes,
                imageUrl: input.imageUrl,
                isActive: input.isActive ? 1 : 0,
                isFeatured: input.isFeatured ? 1 : 0,
                staffIds: input.staffIdsJson,
                serviceId: input.serviceId,
                seoTitle: input.seoTitle,
                seoDescription: input.seoDescription,
                seoKeywords: input.seoKeywords,
                canonicalUrl: input.canonicalUrl,
                ogTitle: input.ogTitle,
                ogDescription: input.ogDescription,
                ogImageUrl: input.ogImageUrl,
                ogImageAlt: input.ogImageAlt,
                imageAlt: input.imageAlt,
                seoScore: input.seoScore,
                seoData: input.seoData ?? null,
                ...(input.schemaMarkup !== undefined
                    ? { schemaMarkup: input.schemaMarkup ? JSON.parse(input.schemaMarkup) : null }
                    : {}),
                updatedAt: new Date(),
            })
            .where(eq(procedures.id, input.id));

        // Upsert SEO metadata
        await tx
            .insert(procedureSeoMetadata)
            .values({
                procedureId: input.id,
                metaTitle: input.seoTitle,
                metaDescription: input.seoDescription,
                seoKeywords: input.seoKeywords,
                canonicalUrl: input.canonicalUrl,
                ogTitle: input.ogTitle,
                ogDescription: input.ogDescription,
                ogImageUrl: input.ogImageUrl,
                ogImageAlt: input.ogImageAlt,
                imageAlt: input.imageAlt,
                seoScore: input.seoScore,
                seoData: input.seoData ?? null,
            })
            .onConflictDoUpdate({
                target: procedureSeoMetadata.procedureId,
                set: {
                    metaTitle: input.seoTitle,
                    metaDescription: input.seoDescription,
                    seoKeywords: input.seoKeywords,
                    canonicalUrl: input.canonicalUrl,
                    ogTitle: input.ogTitle,
                    ogDescription: input.ogDescription,
                    ogImageUrl: input.ogImageUrl,
                    ogImageAlt: input.ogImageAlt,
                    imageAlt: input.imageAlt,
                    seoScore: input.seoScore,
                    seoData: input.seoData ?? null,
                    updatedAt: new Date(),
                },
            });

        // Sync staff assignments
        if (Array.isArray(input.staffIds)) {
            await tx.delete(staffProcedures).where(eq(staffProcedures.procedureId, input.id));

            if (input.staffIds.length > 0) {
                await tx
                    .insert(staffProcedures)
                    .values(
                        input.staffIds.map((staffId) => ({
                            staffId,
                            procedureId: input.id,
                        }))
                    )
                    .onConflictDoNothing();
            }
        }

        // Record price change
        if (input.priceChange && input.priceChange.oldPrice !== input.priceChange.newPrice) {
            await tx.insert(priceHistory).values({
                procedureId: input.id,
                oldPrice: String(input.priceChange.oldPrice),
                newPrice: String(input.priceChange.newPrice),
                changedBy: input.priceChange.changedBy,
            });
        }

        // Handle slug redirect
        const oldSlug = (input.previousSlug ?? existingSlug ?? '').trim();
        if (oldSlug && oldSlug !== input.slug) {
            await tx
                .insert(procedureSlugRedirects)
                .values({
                    procedureId: input.id,
                    oldSlug,
                    newSlug: input.slug,
                })
                .onConflictDoUpdate({
                    target: procedureSlugRedirects.oldSlug,
                    set: {
                        procedureId: input.id,
                        newSlug: input.slug,
                        updatedAt: new Date(),
                    },
                });
        }
    });

    const updated = await findProcedureById(input.id);

    return {
        previousSlug: input.previousSlug,
        currentSlug: (updated?.slug as string) ?? input.slug,
        procedure: updated,
    };
}

export async function createProcedure(input: {
    name: string;
    slug?: string | null;
    category: string | null;
    subcategory: string | null;
    categoryId?: number | null;
    description: string | null;
    detailedDescription: string | null;
    requirements: string | null;
    preparations: string | null;
    contraindications: string | null;
    adverseEvents: string | null;
    price: number | null;
    priceText: string | null;
    pricingConfig: unknown;
    durationMinutes: number;
    imageUrl: string | null;
    isActive: boolean;
    isFeatured: boolean;
    staffIdsJson: string;
    serviceId: number | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    seoKeywords?: string | null;
    canonicalUrl?: string | null;
    ogTitle?: string | null;
    ogDescription?: string | null;
    ogImageUrl?: string | null;
    ogImageAlt?: string | null;
    imageAlt?: string | null;
    seoScore?: number;
    /** JSON string of @graph / JSON-LD; stored as jsonb on `procedures.schema_markup`. */
    schemaMarkup?: string | null;
}) {
    const baseSlug = (input.slug ?? '').trim() || generateSlug(input.name);
    let finalSlug = baseSlug;
    let slugSuffix = 0;

    // Check for existing slug and append suffix if needed
    while (true) {
        const existing = await executeRawSql<{ id: number }>(
            'SELECT id FROM procedures WHERE slug = $1 LIMIT 1',
            [finalSlug]
        );
        if (existing.rows.length === 0) break;
        slugSuffix++;
        finalSlug = `${baseSlug}-${slugSuffix}`;
    }

    const schemaMarkupJson = (() => {
        const raw = input.schemaMarkup;
        if (raw == null || typeof raw !== 'string' || !raw.trim()) {
            return null;
        }
        try {
            return JSON.parse(raw) as unknown;
        } catch {
            return null;
        }
    })();

    try {
        const modernInsert = await executeRawSql<{ id: number }>(
            `INSERT INTO procedures (
                name,
                slug,
                category,
                subcategory,
                category_id,
                description,
                detailed_description,
                requirements,
                preparations,
                contraindications,
                adverse_events,
                price,
                price_text,
                pricing_config,
                duration_minutes,
                image_url,
                is_active,
                is_featured,
                staff_ids,
                service_id,
                seo_title,
                seo_description,
                seo_keywords,
                canonical_url,
                og_title,
                og_description,
                og_image_url,
                og_image_alt,
                image_alt,
                seo_score,
                schema_markup
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
                $21, $22, $23, $24, $25, $26, $27, $28, $29, $30,
                $31
            ) RETURNING id`,
            [
                input.name,
                finalSlug,
                input.category,
                input.subcategory,
                input.categoryId ?? null,
                input.description,
                input.detailedDescription,
                input.requirements,
                input.preparations,
                input.contraindications,
                input.adverseEvents,
                input.price,
                input.priceText,
                input.pricingConfig ?? null,
                input.durationMinutes,
                input.imageUrl,
                input.isActive ? 1 : 0,
                input.isFeatured ? 1 : 0,
                input.staffIdsJson,
                input.serviceId,
                input.seoTitle ?? null,
                input.seoDescription ?? null,
                input.seoKeywords ?? null,
                input.canonicalUrl ?? null,
                input.ogTitle ?? null,
                input.ogDescription ?? null,
                input.ogImageUrl ?? null,
                input.ogImageAlt ?? null,
                input.imageAlt ?? null,
                input.seoScore ?? 0,
                schemaMarkupJson,
            ]
        );

        return modernInsert.rows[0]?.id ?? null;
    } catch (error) {
        if (!isLegacyInsertCompatibilityError(error)) {
            throw error;
        }

        const shouldForceLegacyPrice = isLegacyPriceNotNullError(error);
        const firstLegacyPrice = shouldForceLegacyPrice ? (input.price ?? 0) : input.price;

        try {
            return await insertProcedureWithLegacyColumns({
                name: input.name,
                slug: finalSlug,
                category: input.category,
                subcategory: input.subcategory,
                description: input.description,
                detailedDescription: input.detailedDescription,
                requirements: input.requirements,
                preparations: input.preparations,
                contraindications: input.contraindications,
                adverseEvents: input.adverseEvents,
                price: firstLegacyPrice,
                durationMinutes: input.durationMinutes,
                imageUrl: input.imageUrl,
                isActive: input.isActive,
                isFeatured: input.isFeatured,
                serviceId: input.serviceId,
            });
        } catch (legacyError) {
            if (
                !isLegacyPriceNotNullError(legacyError) ||
                firstLegacyPrice === (input.price ?? 0)
            ) {
                throw legacyError;
            }

            return await insertProcedureWithLegacyColumns({
                name: input.name,
                slug: finalSlug,
                category: input.category,
                subcategory: input.subcategory,
                description: input.description,
                detailedDescription: input.detailedDescription,
                requirements: input.requirements,
                preparations: input.preparations,
                contraindications: input.contraindications,
                adverseEvents: input.adverseEvents,
                price: input.price ?? 0,
                durationMinutes: input.durationMinutes,
                imageUrl: input.imageUrl,
                isActive: input.isActive,
                isFeatured: input.isFeatured,
                serviceId: input.serviceId,
            });
        }
    }
}

function escapeSqlLikePattern(value: string): string {
    return value.replace(/[%_\\]/g, (character) => `\\${character}`);
}

export async function listProcedures(activeOnly?: boolean, search?: string) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (activeOnly === true) {
        conditions.push('p.is_active = 1');
    } else if (activeOnly === false) {
        conditions.push('p.is_active = 0');
    }

    const normalizedSearch = search?.trim().toLowerCase();
    if (normalizedSearch) {
        params.push(`%${escapeSqlLikePattern(normalizedSearch)}%`);
        const searchParamIndex = params.length;
        conditions.push(`(
            LOWER(COALESCE(p.name, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.slug, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.subcategory, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.description, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.detailed_description, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.requirements, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.preparations, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.contraindications, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.adverse_events, '')) LIKE $${searchParamIndex} ESCAPE '\\'
            OR LOWER(COALESCE(p.price_text, '')) LIKE $${searchParamIndex} ESCAPE '\\'
        )`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return runProcedureReadWithLegacyFallback({
        context: 'listProcedures',
        modernSql: `
            SELECT
                ${MODERN_PROCEDURE_SELECT_COLUMNS},
                pms.localized_labels AS subcategory_labels,
                s.name AS service_name,
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            LEFT JOIN services s ON s.id = p.service_id
            LEFT JOIN procedure_categories pc
                ON LOWER(TRIM(pc.name)) = LOWER(COALESCE(NULLIF(TRIM(p.category), ''), 'Inne'))
            LEFT JOIN price_manager_subcategory_options pms
                ON pms.is_deleted = 0
                AND LOWER(TRIM(pms.name)) = LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne'))
            ${whereClause}
            ORDER BY
                CASE WHEN pc.order_index IS NULL THEN 1 ELSE 0 END ASC,
                pc.order_index ASC,
                LOWER(COALESCE(NULLIF(TRIM(p.category), ''), 'Inne')) ASC,
                CASE WHEN LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne')) = LOWER('Ogólne') THEN 0 ELSE 1 END ASC,
                CASE WHEN pms.order_index IS NULL THEN 1 ELSE 0 END ASC,
                pms.order_index ASC,
                LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne')) ASC,
                CASE WHEN p.order_index IS NULL THEN 1 ELSE 0 END ASC,
                p.order_index ASC,
                LOWER(COALESCE(p.name, '')) ASC
        `,
        modernParams: params,
        legacySql: `
            SELECT
                ${LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS},
                pms.localized_labels AS subcategory_labels,
                s.name AS service_name,
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            LEFT JOIN services s ON s.id = p.service_id
            LEFT JOIN procedure_categories pc
                ON LOWER(TRIM(pc.name)) = LOWER(COALESCE(NULLIF(TRIM(p.category), ''), 'Inne'))
            LEFT JOIN price_manager_subcategory_options pms
                ON pms.is_deleted = 0
                AND LOWER(TRIM(pms.name)) = LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne'))
            ${whereClause}
            ORDER BY
                CASE WHEN pc.order_index IS NULL THEN 1 ELSE 0 END ASC,
                pc.order_index ASC,
                LOWER(COALESCE(NULLIF(TRIM(p.category), ''), 'Inne')) ASC,
                CASE WHEN LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne')) = LOWER('Ogólne') THEN 0 ELSE 1 END ASC,
                CASE WHEN pms.order_index IS NULL THEN 1 ELSE 0 END ASC,
                pms.order_index ASC,
                LOWER(COALESCE(NULLIF(TRIM(p.subcategory), ''), 'Ogólne')) ASC,
                CASE WHEN p.order_index IS NULL THEN 1 ELSE 0 END ASC,
                p.order_index ASC,
                LOWER(COALESCE(p.name, '')) ASC
        `,
        legacyParams: params,
    });
}

export async function listProcedureTranslations(lang: string, ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'procedures'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );
    return rows as TranslationRow[];
}

export async function listPriceCatalogEntryTranslations(lang: string, ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'price_catalog_entries'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );
    return rows as TranslationRow[];
}

export async function findProcedureBySlugOrId(slugOrId: string, routeId: number) {
    const rows = await runProcedureReadWithLegacyFallback({
        context: 'findProcedureBySlugOrId',
        modernSql: `
            SELECT
                ${MODERN_PROCEDURE_SELECT_COLUMNS},
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            WHERE p.slug = $1
               OR p.id = $2
               OR EXISTS (
                    SELECT 1
                    FROM procedure_slug_redirects psr
                    WHERE psr.procedure_id = p.id
                      AND psr.old_slug = $1
               )
            LIMIT 1
        `,
        modernParams: [slugOrId, routeId],
        legacySql: `
            SELECT
                ${LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS},
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            WHERE p.slug = $1
               OR p.id = $2
               OR EXISTS (
                    SELECT 1
                    FROM procedure_slug_redirects psr
                    WHERE psr.procedure_id = p.id
                      AND psr.old_slug = $1
               )
            LIMIT 1
        `,
        legacyParams: [slugOrId, routeId],
    });
    return rows[0] ?? null;
}

export async function listAssignedStaffForProcedure(procedureId: number) {
    const rows = await db
        .select({
            id: staff.id,
            name: staff.name,
            title: staff.title,
            specialization: staff.specialization,
            image_url: staff.imageUrl,
        })
        .from(staff)
        .innerJoin(staffProcedures, eq(staff.id, staffProcedures.staffId))
        .where(eq(staffProcedures.procedureId, procedureId));
    return rows;
}

export async function listStepsForProcedure(procedureId: number) {
    const rows = await db
        .select({
            ...getTableColumns(procedureSteps),
            image_url: images.url,
            image_filename: images.filename,
            image_alt: images.altText,
        })
        .from(procedureSteps)
        .leftJoin(images, eq(procedureSteps.imageId, images.id))
        .where(eq(procedureSteps.procedureId, procedureId))
        .orderBy(asc(procedureSteps.orderIndex));
    return rows;
}

export async function listStepTranslations(lang: string, stepIds: number[]) {
    if (stepIds.length === 0) return [];
    const rows = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'procedure_steps'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, stepIds)
            )
        );
    return rows as TranslationRow[];
}

export async function listProcedureFieldTranslations(lang: string, entityId: number) {
    const rows = await db
        .select({
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'procedures'),
                eq(contentTranslations.lang, lang),
                eq(contentTranslations.entityId, entityId)
            )
        );
    return rows as ProcedureFieldTranslationRow[];
}

export async function clearStaffAssignments(procedureId: number) {
    await db.delete(staffProcedures).where(eq(staffProcedures.procedureId, procedureId));
}

export async function assignStaffToProcedure(staffId: number, procedureId: number) {
    await db.insert(staffProcedures).values({ staffId, procedureId }).onConflictDoNothing();
}

export async function updateProcedureStaffIds(procedureId: number, staffIdsJson: string) {
    await db
        .update(procedures)
        .set({ staffIds: staffIdsJson, updatedAt: new Date() })
        .where(eq(procedures.id, procedureId));
}

export async function findProcedureById(id: number) {
    const rows = await runProcedureReadWithLegacyFallback({
        context: 'findProcedureById',
        modernSql: `
            SELECT
                ${MODERN_PROCEDURE_SELECT_COLUMNS},
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            WHERE p.id = $1
            LIMIT 1
        `,
        modernParams: [id],
        legacySql: `
            SELECT
                ${LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS},
                (
                    SELECT STRING_AGG(DISTINCT sp.staff_id::text, ',')
                    FROM staff_procedures sp
                    WHERE sp.procedure_id = p.id
                ) AS assigned_staff_ids
            FROM procedures p
            WHERE p.id = $1
            LIMIT 1
        `,
        legacyParams: [id],
    });
    return rows[0] ?? null;
}

export type ProcedureTreatmentUpsertInput = {
    procedureId: number;
    locale: 'pl' | 'en' | 'de';
    duration?: string | null;
    objective?: string | null;
    scope?: string | null;
    aboutProcedure?: string | null;
    indications?: string | null;
    effects?: string | null;
    procedureCourse?: string | null;
    consultationAndQualification?: string | null;
    preparationForProcedure?: string | null;
    convalescence?: string | null;
    contraindications?: string | null;
    possibleComplications?: string | null;
    prerequisites?: string[] | null;
    workflowInputs?: unknown;
    workflowOutputs?: unknown;
    workflowSteps?: unknown;
    workflowRoles?: unknown;
    workflowResponsibilities?: unknown;
    workflowApprovals?: unknown;
    workflowDependencies?: unknown;
    workflowAttachments?: unknown;
    customFieldDefinitions?: unknown;
    runtimeFieldSchema?: Record<string, unknown> | null;
    runtimeFieldValues?: Record<string, unknown> | null;
    workflowVersion?: number;
    richContentBlocks?: unknown;
    editorialStatus?: 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published' | 'archived';
    editorialNotes?: string | null;
    contentTags?: string[] | null;
    contentCategories?: string[] | null;
    relatedTreatments?: number[] | null;
    scheduledPublishAt?: Date | null;
    publishedAt?: Date | null;
    unpublishedAt?: Date | null;
    approvedBy?: number | null;
    approvedAt?: Date | null;
    actorId?: number | null;
    changeSummary?: string | null;
};

export async function getProcedureTreatmentByProcedureId(
    procedureId: number,
    locale: string = 'pl'
) {
    const rows = await db
        .select()
        .from(procedureTreatments)
        .where(
            and(
                eq(procedureTreatments.procedureId, procedureId),
                eq(procedureTreatments.locale, locale)
            )
        )
        .limit(1);

    return rows[0] ?? null;
}

export async function listProcedureTreatmentVersions(procedureId: number, locale: string = 'pl') {
    return db
        .select()
        .from(procedureTreatmentVersions)
        .where(
            and(
                eq(procedureTreatmentVersions.procedureId, procedureId),
                eq(procedureTreatmentVersions.locale, locale)
            )
        )
        .orderBy(desc(procedureTreatmentVersions.versionNumber));
}

export async function listProcedureTreatmentComments(procedureId: number, locale: string = 'pl') {
    return db
        .select()
        .from(procedureTreatmentComments)
        .where(
            and(
                eq(procedureTreatmentComments.procedureId, procedureId),
                eq(procedureTreatmentComments.locale, locale)
            )
        )
        .orderBy(desc(procedureTreatmentComments.createdAt));
}

export async function addProcedureTreatmentComment(input: {
    procedureId: number;
    treatmentId: number;
    locale: 'pl' | 'en' | 'de';
    comment: string;
    actorId?: number | null;
}) {
    const rows = await db
        .insert(procedureTreatmentComments)
        .values({
            procedureId: input.procedureId,
            treatmentId: input.treatmentId,
            locale: input.locale,
            comment: input.comment,
            createdBy: input.actorId ?? null,
        })
        .returning();
    return rows[0] ?? null;
}

export async function upsertProcedureTreatment(input: ProcedureTreatmentUpsertInput) {
    return db.transaction(async (tx) => {
        const existingRows = await tx
            .select()
            .from(procedureTreatments)
            .where(
                and(
                    eq(procedureTreatments.procedureId, input.procedureId),
                    eq(procedureTreatments.locale, input.locale)
                )
            )
            .limit(1)
            .for('update');

        const payload: Omit<
            typeof procedureTreatments.$inferInsert,
            'procedureId' | 'locale' | 'createdBy'
        > = {
            duration: input.duration ?? null,
            objective: input.objective ?? null,
            scope: input.scope ?? null,
            aboutProcedure: input.aboutProcedure ?? null,
            indications: input.indications ?? null,
            effects: input.effects ?? null,
            procedureCourse: input.procedureCourse ?? null,
            consultationAndQualification: input.consultationAndQualification ?? null,
            preparationForProcedure: input.preparationForProcedure ?? null,
            convalescence: input.convalescence ?? null,
            contraindications: input.contraindications ?? null,
            possibleComplications: input.possibleComplications ?? null,
            prerequisites:
                (input.prerequisites as (typeof procedureTreatments.$inferInsert)['prerequisites']) ??
                [],
            workflowInputs:
                (input.workflowInputs as (typeof procedureTreatments.$inferInsert)['workflowInputs']) ??
                [],
            workflowOutputs:
                (input.workflowOutputs as (typeof procedureTreatments.$inferInsert)['workflowOutputs']) ??
                [],
            workflowSteps:
                (input.workflowSteps as (typeof procedureTreatments.$inferInsert)['workflowSteps']) ??
                [],
            workflowRoles:
                (input.workflowRoles as (typeof procedureTreatments.$inferInsert)['workflowRoles']) ??
                [],
            workflowResponsibilities:
                (input.workflowResponsibilities as (typeof procedureTreatments.$inferInsert)['workflowResponsibilities']) ??
                [],
            workflowApprovals:
                (input.workflowApprovals as (typeof procedureTreatments.$inferInsert)['workflowApprovals']) ??
                [],
            workflowDependencies:
                (input.workflowDependencies as (typeof procedureTreatments.$inferInsert)['workflowDependencies']) ??
                [],
            workflowAttachments:
                (input.workflowAttachments as (typeof procedureTreatments.$inferInsert)['workflowAttachments']) ??
                [],
            customFieldDefinitions:
                (input.customFieldDefinitions as (typeof procedureTreatments.$inferInsert)['customFieldDefinitions']) ??
                [],
            runtimeFieldSchema:
                (input.runtimeFieldSchema as (typeof procedureTreatments.$inferInsert)['runtimeFieldSchema']) ??
                null,
            runtimeFieldValues:
                (input.runtimeFieldValues as (typeof procedureTreatments.$inferInsert)['runtimeFieldValues']) ??
                null,
            workflowVersion: input.workflowVersion ?? 1,
            richContentBlocks:
                (input.richContentBlocks as (typeof procedureTreatments.$inferInsert)['richContentBlocks']) ??
                [],
            editorialStatus: input.editorialStatus ?? 'draft',
            editorialNotes: input.editorialNotes ?? null,
            contentTags: input.contentTags ?? [],
            contentCategories: input.contentCategories ?? [],
            relatedTreatments: input.relatedTreatments ?? [],
            scheduledPublishAt: input.scheduledPublishAt ?? null,
            publishedAt: input.publishedAt ?? null,
            unpublishedAt: input.unpublishedAt ?? null,
            approvedBy: input.approvedBy ?? null,
            approvedAt: input.approvedAt ?? null,
            updatedBy: input.actorId ?? null,
            updatedAt: new Date(),
        };

        let treatmentId: number;
        let currentRow: typeof procedureTreatments.$inferSelect;

        if (existingRows[0]) {
            treatmentId = existingRows[0].id;
            const updatedRows = await tx
                .update(procedureTreatments)
                .set(payload)
                .where(eq(procedureTreatments.id, treatmentId))
                .returning();
            currentRow = updatedRows[0] as typeof procedureTreatments.$inferSelect;
        } else {
            const insertedRows = await tx
                .insert(procedureTreatments)
                .values({
                    procedureId: input.procedureId,
                    locale: input.locale,
                    ...payload,
                    createdBy: input.actorId ?? null,
                })
                .returning();

            currentRow = insertedRows[0] as typeof procedureTreatments.$inferSelect;
            treatmentId = currentRow.id;
        }

        const versionRows = await tx
            .select({
                maxVersion: sql<number>`COALESCE(MAX(${procedureTreatmentVersions.versionNumber}), 0)`,
            })
            .from(procedureTreatmentVersions)
            .where(eq(procedureTreatmentVersions.treatmentId, treatmentId));

        const nextVersion = Number(versionRows[0]?.maxVersion ?? 0) + 1;

        await tx.insert(procedureTreatmentVersions).values({
            treatmentId,
            procedureId: input.procedureId,
            locale: input.locale,
            versionNumber: nextVersion,
            snapshot: currentRow,
            changeSummary: input.changeSummary ?? null,
            createdBy: input.actorId ?? null,
        });

        await tx.insert(procedureTreatmentAuditLogs).values({
            treatmentId,
            procedureId: input.procedureId,
            locale: input.locale,
            action: existingRows[0] ? 'update' : 'create',
            actorId: input.actorId ?? null,
            diff: {
                versionNumber: nextVersion,
                summary: input.changeSummary ?? null,
            },
        });

        return currentRow;
    });
}

export async function revertProcedureTreatmentVersion(input: {
    procedureId: number;
    locale: 'pl' | 'en' | 'de';
    versionId: number;
    actorId?: number | null;
}) {
    return db.transaction(async (tx) => {
        const versionRows = await tx
            .select()
            .from(procedureTreatmentVersions)
            .where(
                and(
                    eq(procedureTreatmentVersions.id, input.versionId),
                    eq(procedureTreatmentVersions.procedureId, input.procedureId),
                    eq(procedureTreatmentVersions.locale, input.locale)
                )
            )
            .limit(1)
            .for('update');

        if (!versionRows[0]) {
            return null;
        }

        const snapshot = versionRows[0].snapshot as Record<string, unknown>;
        const treatmentId = Number(versionRows[0].treatmentId);

        const updatedRows = await tx
            .update(procedureTreatments)
            .set({
                duration: (snapshot.duration as string | null) ?? null,
                objective: (snapshot.objective as string | null) ?? null,
                scope: (snapshot.scope as string | null) ?? null,
                aboutProcedure: (snapshot.aboutProcedure as string | null) ?? null,
                indications: (snapshot.indications as string | null) ?? null,
                effects: (snapshot.effects as string | null) ?? null,
                procedureCourse: (snapshot.procedureCourse as string | null) ?? null,
                consultationAndQualification:
                    (snapshot.consultationAndQualification as string | null) ?? null,
                preparationForProcedure:
                    (snapshot.preparationForProcedure as string | null) ?? null,
                convalescence: (snapshot.convalescence as string | null) ?? null,
                contraindications: (snapshot.contraindications as string | null) ?? null,
                possibleComplications: (snapshot.possibleComplications as string | null) ?? null,
                prerequisites: (snapshot.prerequisites as string[] | null) ?? [],
                workflowInputs:
                    (snapshot.workflowInputs as
                        | typeof procedureTreatments.$inferInsert.workflowInputs
                        | null) ?? [],
                workflowOutputs:
                    (snapshot.workflowOutputs as
                        | typeof procedureTreatments.$inferInsert.workflowOutputs
                        | null) ?? [],
                workflowSteps:
                    (snapshot.workflowSteps as
                        | typeof procedureTreatments.$inferInsert.workflowSteps
                        | null) ?? [],
                workflowRoles:
                    (snapshot.workflowRoles as
                        | typeof procedureTreatments.$inferInsert.workflowRoles
                        | null) ?? [],
                workflowResponsibilities:
                    (snapshot.workflowResponsibilities as
                        | typeof procedureTreatments.$inferInsert.workflowResponsibilities
                        | null) ?? [],
                workflowApprovals:
                    (snapshot.workflowApprovals as
                        | typeof procedureTreatments.$inferInsert.workflowApprovals
                        | null) ?? [],
                workflowDependencies:
                    (snapshot.workflowDependencies as
                        | typeof procedureTreatments.$inferInsert.workflowDependencies
                        | null) ?? [],
                workflowAttachments:
                    (snapshot.workflowAttachments as
                        | typeof procedureTreatments.$inferInsert.workflowAttachments
                        | null) ?? [],
                customFieldDefinitions:
                    (snapshot.customFieldDefinitions as
                        | typeof procedureTreatments.$inferInsert.customFieldDefinitions
                        | null) ?? [],
                runtimeFieldSchema:
                    (snapshot.runtimeFieldSchema as Record<string, unknown> | null) ?? null,
                runtimeFieldValues:
                    (snapshot.runtimeFieldValues as Record<string, unknown> | null) ?? null,
                workflowVersion: Number(snapshot.workflowVersion ?? 1),
                richContentBlocks:
                    (snapshot.richContentBlocks as
                        | typeof procedureTreatments.$inferInsert.richContentBlocks
                        | null) ?? [],
                editorialStatus:
                    (snapshot.editorialStatus as
                        | 'draft'
                        | 'in_review'
                        | 'approved'
                        | 'scheduled'
                        | 'published'
                        | 'archived') ?? 'draft',
                editorialNotes: (snapshot.editorialNotes as string | null) ?? null,
                contentTags: (snapshot.contentTags as string[] | null) ?? [],
                contentCategories: (snapshot.contentCategories as string[] | null) ?? [],
                relatedTreatments: (snapshot.relatedTreatments as number[] | null) ?? [],
                scheduledPublishAt:
                    snapshot.scheduledPublishAt instanceof Date
                        ? snapshot.scheduledPublishAt
                        : null,
                publishedAt: snapshot.publishedAt instanceof Date ? snapshot.publishedAt : null,
                unpublishedAt:
                    snapshot.unpublishedAt instanceof Date ? snapshot.unpublishedAt : null,
                approvedBy: (snapshot.approvedBy as number | null) ?? null,
                approvedAt: snapshot.approvedAt instanceof Date ? snapshot.approvedAt : null,
                updatedBy: input.actorId ?? null,
                updatedAt: new Date(),
            })
            .where(eq(procedureTreatments.id, treatmentId))
            .returning();

        await tx.insert(procedureTreatmentAuditLogs).values({
            treatmentId,
            procedureId: input.procedureId,
            locale: input.locale,
            action: 'revert',
            actorId: input.actorId ?? null,
            metadata: { versionId: input.versionId },
        });

        return updatedRows[0] ?? null;
    });
}

export async function deleteProcedure(id: number) {
    await deleteProcedureSlugRedirects(id);

    await db
        .update(procedures)
        .set({
            isActive: 0,
            isArchived: 1,
            isFeatured: 0,
            updatedAt: new Date(),
        })
        .where(eq(procedures.id, id));
}

export async function bulkDeleteProcedures(ids: number[]) {
    if (ids.length === 0) return;

    await db.delete(procedureSlugRedirects).where(inArray(procedureSlugRedirects.procedureId, ids));

    await db
        .update(procedures)
        .set({
            isActive: 0,
            isArchived: 1,
            isFeatured: 0,
            updatedAt: new Date(),
        })
        .where(inArray(procedures.id, ids));
}

export async function listFeaturedProcedures(limit?: number) {
    const hasLimit = typeof limit === 'number' && limit > 0;
    const params = hasLimit ? [limit] : [];
    const limitClause = hasLimit ? 'LIMIT $1' : '';

    return runProcedureReadWithLegacyFallback({
        context: 'listFeaturedProcedures',
        modernSql: `
            SELECT
                ${MODERN_PROCEDURE_SELECT_COLUMNS},
                s.name AS service_name
            FROM procedures p
            LEFT JOIN services s ON s.id = p.service_id
            WHERE p.is_featured = 1
            ORDER BY
                CASE WHEN p.order_index IS NULL THEN 1 ELSE 0 END ASC,
                p.order_index ASC,
                p.name ASC
            ${limitClause}
        `,
        modernParams: params,
        legacySql: `
            SELECT
                ${LEGACY_COMPATIBLE_PROCEDURE_SELECT_COLUMNS},
                s.name AS service_name
            FROM procedures p
            LEFT JOIN services s ON s.id = p.service_id
            WHERE p.is_featured = 1
            ORDER BY
                CASE WHEN p.order_index IS NULL THEN 1 ELSE 0 END ASC,
                p.order_index ASC,
                p.name ASC
            ${limitClause}
        `,
        legacyParams: params,
    });
}

export async function listProcedureCategories(activeOnly = false) {
    const countSubquery = db
        .select({
            category: procedures.category,
            c: sql<number>`count(*)`.as('c'),
        })
        .from(procedures)
        .where(and(eq(procedures.isActive, 1), isNotNull(procedures.category)))
        .groupBy(procedures.category)
        .as('cnt');

    const base = db
        .select({
            id: procedureCategories.id,
            name: procedureCategories.name,
            slug: procedureCategories.slug,
            description: procedureCategories.description,
            icon_url: procedureCategories.iconUrl,
            background_image_url: procedureCategories.backgroundImageUrl,
            order_index: procedureCategories.orderIndex,
            is_active: sql<boolean>`${procedureCategories.isActive} = 1`.as('is_active'),
            category: procedureCategories.name,
            subcategory: sql<null>`NULL`.as('subcategory'),
            count: sql<number>`COALESCE(${countSubquery.c}, 0)`.as('count'),
        })
        .from(procedureCategories)
        .leftJoin(countSubquery, eq(countSubquery.category, procedureCategories.name));

    const rows = await (
        activeOnly ? base.where(eq(procedureCategories.isActive, 1)) : base
    ).orderBy(asc(procedureCategories.orderIndex), asc(procedureCategories.name));
    return rows;
}

export async function updateProcedureOrder(id: number, orderIndex: number) {
    await db.update(procedures).set({ orderIndex }).where(eq(procedures.id, id));
}

export async function updateProcedureIsFeatured(id: number, isFeatured: boolean) {
    await db
        .update(procedures)
        .set({ isFeatured: isFeatured ? 1 : 0, updatedAt: new Date() })
        .where(eq(procedures.id, id));
}

export async function listPriceList() {
    return tracer.startActiveSpan('repository.listPriceList', async (span) => {
        try {
            await assertSchemaReady();

            const baseRows = await db
                .select({
                    id: priceCatalogEntries.id,
                    name: priceCatalogEntries.name,
                    slug: priceCatalogEntries.slug,
                    category: priceCatalogEntries.category,
                    subcategory: priceCatalogEntries.subcategory,
                    subcategory_labels: priceManagerSubcategoryOptions.localizedLabels,
                    category_id: priceCatalogEntries.categoryId,
                    short_description: priceCatalogEntries.shortDescription,
                    description: priceCatalogEntries.description,
                    additional_fields: priceCatalogEntries.additionalFields,
                    additional_costs: priceCatalogEntries.additionalCosts,
                    duration: priceCatalogEntries.duration,
                    duration_minutes: priceCatalogEntries.durationMinutes,
                    image_url: priceCatalogEntries.imageUrl,
                    price: sql<number>`${priceCatalogEntries.price}::float8`.as('price'),
                    exact_price: sql<number | null>`${priceCatalogEntries.exactPrice}::float8`.as(
                        'exact_price'
                    ),
                    price_range_min: sql<
                        number | null
                    >`${priceCatalogEntries.priceRangeMin}::float8`.as('price_range_min'),
                    price_range_max: sql<
                        number | null
                    >`${priceCatalogEntries.priceRangeMax}::float8`.as('price_range_max'),
                    price_text: priceCatalogEntries.priceText,
                    pricing_config: priceCatalogEntries.pricingConfig,
                    is_active: priceCatalogEntries.isActive,
                    is_archived: priceCatalogEntries.isArchived,
                    is_price_list_only: priceCatalogEntries.isPriceListOnly,
                    display_order: priceCatalogEntries.displayOrder,
                    procedure_id: priceCatalogEntries.procedureId,
                    created_at: priceCatalogEntries.createdAt,
                    updated_at: priceCatalogEntries.updatedAt,
                    category_order: priceManagerCategoryOptions.orderIndex,
                    subcategory_order: priceManagerSubcategoryOptions.orderIndex,
                })
                .from(priceCatalogEntries)
                .leftJoin(
                    priceManagerCategoryOptions,
                    sql`LOWER(TRIM(${priceManagerCategoryOptions.name})) = LOWER(TRIM(COALESCE(${priceCatalogEntries.category}, '')))`
                )
                .leftJoin(
                    priceManagerSubcategoryOptions,
                    sql`${priceManagerSubcategoryOptions.isDeleted} = 0 AND (
                ${priceCatalogEntries.subcategoryId} = ${priceManagerSubcategoryOptions.id}
                OR (
                    ${priceCatalogEntries.subcategoryId} IS NULL
                    AND LOWER(TRIM(${priceManagerSubcategoryOptions.name})) = LOWER(TRIM(COALESCE(${priceCatalogEntries.subcategory}, '')))
                )
            )`
                )
                .where(
                    and(eq(priceCatalogEntries.isActive, 1), eq(priceCatalogEntries.isArchived, 0))
                )
                .orderBy(
                    sql`CASE WHEN ${priceManagerCategoryOptions.orderIndex} IS NULL THEN 1 ELSE 0 END ASC`,
                    asc(priceManagerCategoryOptions.orderIndex),
                    sql`CASE WHEN ${priceManagerSubcategoryOptions.orderIndex} IS NULL THEN 1 ELSE 0 END ASC`,
                    asc(priceManagerSubcategoryOptions.orderIndex),
                    asc(priceCatalogEntries.displayOrder),
                    asc(priceCatalogEntries.category),
                    asc(priceCatalogEntries.subcategory),
                    asc(priceCatalogEntries.name)
                );

            const entryIds = baseRows.map((row) => row.id);
            const procedureIds = baseRows
                .map((row) => row.procedure_id)
                .filter((value): value is number => typeof value === 'number');

            const [additionalCostRows, assignedStaffRows, entryStaffRows] = await Promise.all([
                entryIds.length > 0
                    ? db
                          .select({
                              price_catalog_entry_id:
                                  priceCatalogAdditionalCosts.priceCatalogEntryId,
                              label: priceCatalogAdditionalCosts.label,
                              amount: sql<number>`${priceCatalogAdditionalCosts.amount}::float8`.as(
                                  'amount'
                              ),
                              amountMode: priceCatalogAdditionalCosts.amountMode,
                              amountMin: sql<
                                  number | null
                              >`${priceCatalogAdditionalCosts.amountMin}::float8`.as('amount_min'),
                              amountMax: sql<
                                  number | null
                              >`${priceCatalogAdditionalCosts.amountMax}::float8`.as('amount_max'),
                              required: priceCatalogAdditionalCosts.required,
                              countsTowardMax: priceCatalogAdditionalCosts.countsTowardMax,
                          })
                          .from(priceCatalogAdditionalCosts)
                          .where(inArray(priceCatalogAdditionalCosts.priceCatalogEntryId, entryIds))
                          .orderBy(
                              asc(priceCatalogAdditionalCosts.sortOrder),
                              asc(priceCatalogAdditionalCosts.id)
                          )
                    : Promise.resolve([]),
                procedureIds.length > 0
                    ? db
                          .select({
                              procedure_id: staffProcedures.procedureId,
                              staff_id: staffProcedures.staffId,
                          })
                          .from(staffProcedures)
                          .where(inArray(staffProcedures.procedureId, procedureIds))
                          .orderBy(asc(staffProcedures.staffId))
                    : Promise.resolve([]),
                entryIds.length > 0
                    ? db
                          .select({
                              price_catalog_entry_id: priceCatalogEntryStaff.priceCatalogEntryId,
                              staff_id: priceCatalogEntryStaff.staffId,
                          })
                          .from(priceCatalogEntryStaff)
                          .where(inArray(priceCatalogEntryStaff.priceCatalogEntryId, entryIds))
                          .orderBy(asc(priceCatalogEntryStaff.staffId))
                    : Promise.resolve([]),
            ]);

            const additionalCostsByEntry = new Map<number, unknown[]>();
            for (const row of additionalCostRows) {
                const existing = additionalCostsByEntry.get(row.price_catalog_entry_id) ?? [];
                existing.push({
                    label: row.label,
                    amount: row.amount,
                    amountMode: row.amountMode || 'exact',
                    amountMin: row.amountMin,
                    amountMax: row.amountMax,
                    required: row.required === 1,
                    countsTowardMax: row.countsTowardMax === 1,
                });
                additionalCostsByEntry.set(row.price_catalog_entry_id, existing);
            }

            const staffIdsByProcedure = new Map<number, number[]>();
            for (const row of assignedStaffRows) {
                const existing = staffIdsByProcedure.get(row.procedure_id) ?? [];
                existing.push(row.staff_id);
                staffIdsByProcedure.set(row.procedure_id, existing);
            }

            // Staff directly assigned to price catalog entries (for standalone entries)
            const staffIdsByEntry = new Map<number, number[]>();
            for (const row of entryStaffRows) {
                const existing = staffIdsByEntry.get(row.price_catalog_entry_id) ?? [];
                existing.push(row.staff_id);
                staffIdsByEntry.set(row.price_catalog_entry_id, existing);
            }

            span.setAttribute('amc.price_list.rows', baseRows.length);
            span.setAttribute('amc.price_list.additional_cost_rows', additionalCostRows.length);
            span.setAttribute('amc.price_list.assigned_staff_rows', assignedStaffRows.length);
            span.setAttribute('amc.price_list.entry_staff_rows', entryStaffRows.length);

            return baseRows.map((row) => {
                // Merge staff: from procedure link (staffProcedures) + direct entry link (priceCatalogEntryStaff)
                const procStaff =
                    row.procedure_id != null
                        ? (staffIdsByProcedure.get(row.procedure_id) ?? [])
                        : [];
                const entryStaff = staffIdsByEntry.get(row.id) ?? [];
                const mergedStaffIds = [...new Set([...procStaff, ...entryStaff])];

                return {
                    ...row,
                    additional_costs:
                        Array.isArray(row.additional_costs) && row.additional_costs.length > 0
                            ? row.additional_costs
                            : (additionalCostsByEntry.get(row.id) ?? []),
                    assigned_staff_ids_arr: mergedStaffIds,
                    /** Staff linked only to this catalog row (excludes procedure-wide staff_procedures). */
                    entry_assigned_staff_ids_arr: entryStaff,
                };
            });
        } finally {
            span.end();
        }
    });
}

export async function listPriceHistoryForProcedure(procedureId: number) {
    const rows = await db
        .select({
            id: priceHistory.id,
            procedure_id: priceHistory.procedureId,
            old_price: sql<number>`${priceHistory.oldPrice}::float8`.as('old_price'),
            new_price: sql<number>`${priceHistory.newPrice}::float8`.as('new_price'),
            changed_by: priceHistory.changedBy,
            changed_at: priceHistory.changedAt,
            changed_by_name: adminUsers.name,
        })
        .from(priceHistory)
        .leftJoin(adminUsers, eq(priceHistory.changedBy, adminUsers.id))
        .where(eq(priceHistory.procedureId, procedureId))
        .orderBy(desc(priceHistory.changedAt))
        .limit(50);
    return rows;
}

export async function countProceduresInCategory(category: string, subcategory?: string) {
    const conditions = subcategory
        ? and(eq(procedures.category, category), eq(procedures.subcategory, subcategory))
        : eq(procedures.category, category);

    const [row] = await db
        .select({ count: sql<number>`count(*)`.as('count') })
        .from(procedures)
        .where(conditions);
    return Number(row?.count ?? 0);
}

export async function deleteProceduresInCategory(category: string, subcategory?: string) {
    const conditions = subcategory
        ? and(eq(procedures.category, category), eq(procedures.subcategory, subcategory))
        : eq(procedures.category, category);

    // Get IDs for slug redirect cleanup
    const rows = await db.select({ id: procedures.id }).from(procedures).where(conditions);
    const procedureIds = rows.map((r) => r.id);

    if (procedureIds.length > 0) {
        await db
            .delete(procedureSlugRedirects)
            .where(inArray(procedureSlugRedirects.procedureId, procedureIds));
    }

    await db
        .update(procedures)
        .set({ isActive: 0, isFeatured: 0, updatedAt: new Date() })
        .where(conditions);
}

export async function deleteCategoryRecord(category: string) {
    await db
        .update(procedureCategories)
        .set({ isActive: 0, updatedAt: new Date() })
        .where(eq(procedureCategories.name, category));
}

export async function findProcedureStepById(stepId: number, procedureId: number) {
    const rows = await db
        .select()
        .from(procedureSteps)
        .where(and(eq(procedureSteps.id, stepId), eq(procedureSteps.procedureId, procedureId)))
        .limit(1);
    return rows[0] ?? null;
}

export async function findProcedureStepByIdForDelete(stepId: number, procedureId: number) {
    const rows = await db
        .select({
            ...getTableColumns(procedureSteps),
            image_filename: images.filename,
        })
        .from(procedureSteps)
        .leftJoin(images, eq(procedureSteps.imageId, images.id))
        .where(and(eq(procedureSteps.id, stepId), eq(procedureSteps.procedureId, procedureId)))
        .limit(1);
    return rows[0] ?? null;
}

export async function listProcedureStepIds(procedureId: number) {
    return db
        .select({ id: procedureSteps.id })
        .from(procedureSteps)
        .where(eq(procedureSteps.procedureId, procedureId));
}

export async function getMaxProcedureStepOrder(procedureId: number) {
    const [row] = await db
        .select({
            max_order: sql<number | null>`MAX(${procedureSteps.orderIndex})`.as('max_order'),
        })
        .from(procedureSteps)
        .where(eq(procedureSteps.procedureId, procedureId));
    return row?.max_order ?? null;
}

export async function insertProcedureStep(input: {
    procedureId: number;
    orderIndex: number;
    title: string | null;
    instructions: string | null;
    imageId?: number | null;
}) {
    const [row] = await db
        .insert(procedureSteps)
        .values({
            procedureId: input.procedureId,
            orderIndex: input.orderIndex,
            title: input.title,
            instructions: input.instructions,
            imageId: input.imageId ?? null,
        })
        .returning({ id: procedureSteps.id });
    return row?.id ?? null;
}

export async function updateProcedureStep(input: {
    stepId: number;
    title: string | null;
    instructions: string | null;
    orderIndex: number;
    imageId: unknown;
}) {
    await db
        .update(procedureSteps)
        .set({
            title: input.title,
            instructions: input.instructions,
            orderIndex: input.orderIndex,
            imageId: input.imageId as number | null,
            updatedAt: new Date(),
        })
        .where(eq(procedureSteps.id, input.stepId));
}

export async function updateProcedureStepOrderAndContent(input: {
    stepId: number;
    orderIndex: number;
    title: string | null;
    instructions: string | null;
}) {
    await db
        .update(procedureSteps)
        .set({
            orderIndex: input.orderIndex,
            title: input.title,
            instructions: input.instructions,
            updatedAt: new Date(),
        })
        .where(eq(procedureSteps.id, input.stepId));
}

export async function deleteProcedureStep(stepId: number) {
    await db.delete(procedureSteps).where(eq(procedureSteps.id, stepId));
}

export async function deleteImage(imageId: number) {
    await db.delete(images).where(eq(images.id, imageId));
}

export async function compactProcedureStepsOrder(procedureId: number) {
    const stepRows = await db
        .select({
            id: procedureSteps.id,
            orderIndex: procedureSteps.orderIndex,
        })
        .from(procedureSteps)
        .where(eq(procedureSteps.procedureId, procedureId))
        .orderBy(asc(procedureSteps.orderIndex), asc(procedureSteps.id));

    for (let index = 0; index < stepRows.length; index += 1) {
        const step = stepRows[index];
        if (step.orderIndex === index) {
            continue;
        }

        await db
            .update(procedureSteps)
            .set({ orderIndex: index, updatedAt: new Date() })
            .where(eq(procedureSteps.id, step.id));
    }
}

export async function reorderProcedureStep(
    procedureId: number,
    stepId: number,
    orderIndex: number
) {
    await db
        .update(procedureSteps)
        .set({ orderIndex, updatedAt: new Date() })
        .where(and(eq(procedureSteps.id, stepId), eq(procedureSteps.procedureId, procedureId)));
}

export async function listProcedureStepWithImageById(stepId: number) {
    const rows = await db
        .select({
            ...getTableColumns(procedureSteps),
            image_url: images.url,
            image_filename: images.filename,
            image_alt: images.altText,
        })
        .from(procedureSteps)
        .leftJoin(images, eq(procedureSteps.imageId, images.id))
        .where(eq(procedureSteps.id, stepId))
        .limit(1);
    return rows[0] ?? null;
}
