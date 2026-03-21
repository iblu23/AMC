import type { PoolClient } from 'pg';
import { pool, query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { ensurePriceCatalogReady } from '@/server/repositories/priceCatalog.repository';

type TranslationRow = {
    entity_id: number;
    field_name: string;
    value: string;
};

type ProcedureFieldTranslationRow = {
    field_name: string;
    value: string;
};

function generateSlug(name: string) {
    return name
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

function isMissingArchivedColumnError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as { code?: unknown; message?: unknown };
    return (
        candidate.code === '42703' &&
        typeof candidate.message === 'string' &&
        candidate.message.includes('is_archived')
    );
}

export async function findProcedureBySlug(slug: string, client?: PoolClient) {
    const runner = client ?? pool;
    const { rows } = await runner.query('SELECT * FROM procedures WHERE slug = $1 LIMIT 1', [slug]);
    return rows[0] ?? null;
}

export async function resolveProcedureRedirect(slug: string) {
    const { rows } = await query<{ new_slug: string }>(
        `SELECT new_slug
         FROM procedure_slug_redirects
         WHERE old_slug = $1
         LIMIT 1`,
        [slug]
    );
    return rows[0]?.new_slug ?? null;
}

export async function insertProcedureSlugRedirect(
    procedureId: number,
    oldSlug: string,
    newSlug: string
) {
    await query(
        `INSERT INTO procedure_slug_redirects (procedure_id, old_slug, new_slug, created_at, updated_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT (old_slug)
         DO UPDATE SET
             procedure_id = EXCLUDED.procedure_id,
             new_slug = EXCLUDED.new_slug,
             updated_at = CURRENT_TIMESTAMP`,
        [procedureId, oldSlug, newSlug]
    );
}

export async function deleteProcedureSlugRedirects(procedureId: number) {
    await query('DELETE FROM procedure_slug_redirects WHERE procedure_id = $1', [procedureId]);
}

async function ensureProcedureAtomicUpdateColumns(client: PoolClient) {
    await client.query(
        `ALTER TABLE procedures
         ADD COLUMN IF NOT EXISTS detailed_description TEXT,
         ADD COLUMN IF NOT EXISTS pricing_config JSONB`
    );
}

export async function updateProcedureAtomic(input: {
    id: number;
    previousSlug: string | null;
    slug: string;
    name: string;
    category: string | null;
    subcategory: string | null;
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
    staffIds?: number[];
    priceChange?: {
        oldPrice: number;
        newPrice: number;
        changedBy: number | null;
    };
}) {
    const client = await pool.connect();

    try {
        await ensureProcedureAtomicUpdateColumns(client);
        await client.query('BEGIN');

        const { rows: lockRows } = await client.query<{ slug: string | null }>(
            'SELECT slug FROM procedures WHERE id = $1 FOR UPDATE',
            [input.id]
        );

        if (!lockRows[0]) {
            const notFoundError = new Error('Procedure not found');
            (notFoundError as Error & { code?: string }).code = 'P404';
            throw notFoundError;
        }

        const existingSlug = lockRows[0].slug;

        const { rows: collisionRows } = await client.query<{ id: number }>(
            'SELECT id FROM procedures WHERE slug = $1 AND id <> $2 LIMIT 1',
            [input.slug, input.id]
        );

        if (collisionRows[0]) {
            const conflictError = new Error('Procedure slug already exists');
            (conflictError as Error & { code?: string }).code = '23505';
            throw conflictError;
        }

        await client.query(
            `UPDATE procedures SET
                name = $1,
                slug = $2,
                category = $3,
                subcategory = $4,
                description = $5,
                detailed_description = $6,
                requirements = $7,
                preparations = $8,
                contraindications = $9,
                adverse_events = $10,
                price = $11,
                price_text = $12,
                     pricing_config = $13,
                     duration_minutes = $14,
                     image_url = $15,
                     is_active = $16,
                     is_featured = $17,
                     staff_ids = $18,
                     service_id = $19,
                     seo_title = $20,
                     seo_description = $21,
                     seo_keywords = $22,
                     canonical_url = $23,
                     og_title = $24,
                     og_description = $25,
                     og_image_url = $26,
                     og_image_alt = $27,
                     image_alt = $28,
                     seo_score = $29,
                     seo_data = $30,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $31`,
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
                input.priceText,
                input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
                input.durationMinutes,
                input.imageUrl,
                input.isActive ? 1 : 0,
                input.isFeatured ? 1 : 0,
                input.staffIdsJson,
                input.serviceId,
                input.seoTitle,
                input.seoDescription,
                input.seoKeywords,
                input.canonicalUrl,
                input.ogTitle,
                input.ogDescription,
                input.ogImageUrl,
                input.ogImageAlt,
                input.imageAlt,
                input.seoScore,
                input.seoData ? JSON.stringify(input.seoData) : null,
                input.id,
            ]
        );

        await client.query(
            `INSERT INTO procedure_seo_metadata (
                procedure_id,
                meta_title,
                meta_description,
                seo_keywords,
                canonical_url,
                og_title,
                og_description,
                og_image_url,
                og_image_alt,
                image_alt,
                seo_score,
                seo_data,
                created_at,
                updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (procedure_id) DO UPDATE SET
                meta_title = EXCLUDED.meta_title,
                meta_description = EXCLUDED.meta_description,
                seo_keywords = EXCLUDED.seo_keywords,
                canonical_url = EXCLUDED.canonical_url,
                og_title = EXCLUDED.og_title,
                og_description = EXCLUDED.og_description,
                og_image_url = EXCLUDED.og_image_url,
                og_image_alt = EXCLUDED.og_image_alt,
                image_alt = EXCLUDED.image_alt,
                seo_score = EXCLUDED.seo_score,
                seo_data = EXCLUDED.seo_data,
                updated_at = CURRENT_TIMESTAMP`,
            [
                input.id,
                input.seoTitle,
                input.seoDescription,
                input.seoKeywords,
                input.canonicalUrl,
                input.ogTitle,
                input.ogDescription,
                input.ogImageUrl,
                input.ogImageAlt,
                input.imageAlt,
                input.seoScore,
                input.seoData ? JSON.stringify(input.seoData) : null,
            ]
        );

        if (Array.isArray(input.staffIds)) {
            await client.query('DELETE FROM staff_procedures WHERE procedure_id = $1', [input.id]);
            for (const staffId of input.staffIds) {
                await client.query(
                    'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                    [staffId, input.id]
                );
            }
        }

        if (input.priceChange && input.priceChange.oldPrice !== input.priceChange.newPrice) {
            await client.query(
                'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES ($1, $2, $3, $4)',
                [
                    input.id,
                    input.priceChange.oldPrice,
                    input.priceChange.newPrice,
                    input.priceChange.changedBy,
                ]
            );
        }

        const oldSlug = (input.previousSlug ?? existingSlug ?? '').trim();
        if (oldSlug && oldSlug !== input.slug) {
            await client.query(
                `INSERT INTO procedure_slug_redirects (procedure_id, old_slug, new_slug, created_at, updated_at)
                 VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                 ON CONFLICT (old_slug)
                 DO UPDATE SET
                    procedure_id = EXCLUDED.procedure_id,
                    new_slug = EXCLUDED.new_slug,
                    updated_at = CURRENT_TIMESTAMP`,
                [input.id, oldSlug, input.slug]
            );
        }

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }

    const { rows } = await query('SELECT * FROM procedures WHERE id = $1 LIMIT 1', [input.id]);
    const updated = rows[0] ?? null;

    return {
        previousSlug: input.previousSlug,
        currentSlug: (updated?.slug as string | null) ?? input.slug,
        procedure: updated,
    };
}

async function ensureProcedureMedicalDetailColumns() {
    log.warn('Auto-adding missing procedure medical detail columns', {
        route: 'procedures.repository',
        table: 'procedures',
        columns: [
            'preparations',
            'contraindications',
            'adverse_events',
            'is_featured',
            'pricing_config',
        ],
    });

    await query(
        `ALTER TABLE procedures
         ADD COLUMN IF NOT EXISTS preparations TEXT,
         ADD COLUMN IF NOT EXISTS contraindications TEXT,
         ADD COLUMN IF NOT EXISTS adverse_events TEXT,
         ADD COLUMN IF NOT EXISTS is_featured INTEGER DEFAULT 0,
         ADD COLUMN IF NOT EXISTS pricing_config JSONB`
    );
}

function isMissingMedicalDetailColumnError(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code;
    const message = String((error as { message?: string } | null)?.message || '').toLowerCase();

    if (code !== '42703') return false;

    return (
        message.includes('preparations') ||
        message.includes('contraindications') ||
        message.includes('adverse_events') ||
        message.includes('is_featured') ||
        message.includes('pricing_config')
    );
}

function isRequiredPriceColumnError(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code;
    const message = String((error as { message?: string } | null)?.message || '').toLowerCase();

    return code === '23502' && message.includes('price');
}

export async function createProcedure(input: {
    name: string;
    slug?: string | null;
    category: string | null;
    subcategory: string | null;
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
}) {
    // Generate slug and handle potential collisions
    const slug = (input.slug ?? '').trim() || generateSlug(input.name);
    let slugSuffix = 0;
    let finalSlug = slug;

    // Check for existing slug and append suffix if needed
    while (true) {
        const { rows: existing } = await query('SELECT id FROM procedures WHERE slug = $1', [
            finalSlug,
        ]);
        if (existing.length === 0) break;
        slugSuffix++;
        finalSlug = `${slug}-${slugSuffix}`;
    }

    const buildInsertValues = (price: number | null) => [
        input.name,
        finalSlug,
        input.category,
        input.subcategory,
        input.description,
        input.detailedDescription,
        input.requirements,
        input.preparations,
        input.contraindications,
        input.adverseEvents,
        price,
        input.priceText,
        input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
        input.durationMinutes,
        input.imageUrl,
        input.isActive ? 1 : 0,
        input.isFeatured ? 1 : 0,
        input.staffIdsJson,
        input.serviceId,
    ];

    const seoValues = [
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
    ];

    const withLegacyPriceCompatibility = async <T>(
        operation: (price: number | null) => Promise<T>
    ) => {
        try {
            return await operation(input.price);
        } catch (error) {
            if (input.price != null || !isRequiredPriceColumnError(error)) {
                throw error;
            }

            log.warn('Legacy procedures.price NOT NULL constraint detected during create', {
                route: 'procedures.repository',
                slug: finalSlug,
            });

            return operation(0);
        }
    };

    const insertWithAllColumns = async (price: number | null) => {
        const { rows } = await query(
            `INSERT INTO procedures (
                name, slug, category, subcategory, description, detailed_description,
                requirements, preparations, contraindications, adverse_events, price,
                price_text, pricing_config, duration_minutes, image_url, is_active, is_featured,
                staff_ids, service_id,
                seo_title, seo_description, seo_keywords, canonical_url,
                og_title, og_description, og_image_url, og_image_alt, image_alt, seo_score,
                created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING id`,
            [...buildInsertValues(price), ...seoValues]
        );
        return rows[0]?.id;
    };

    const insertLegacyWithMedicalDetails = async (price: number | null) => {
        const { rows } = await query(
            `INSERT INTO procedures (
                name, slug, category, subcategory, description, detailed_description,
                requirements, preparations, contraindications, adverse_events, price,
                price_text, duration_minutes, image_url, is_active, is_featured,
                created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING id`,
            [
                input.name,
                finalSlug,
                input.category,
                input.subcategory,
                input.description,
                input.detailedDescription,
                input.requirements,
                input.preparations,
                input.contraindications,
                input.adverseEvents,
                price,
                input.priceText,
                input.durationMinutes,
                input.imageUrl,
                input.isActive ? 1 : 0,
                input.isFeatured ? 1 : 0,
            ]
        );
        return rows[0]?.id;
    };

    const insertLegacyMinimal = async (price: number | null) => {
        const { rows } = await query(
            `INSERT INTO procedures (
                name, slug, category, subcategory, description, requirements, price,
                duration_minutes, image_url, is_active, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING id`,
            [
                input.name,
                finalSlug,
                input.category,
                input.subcategory,
                input.description,
                input.requirements,
                price,
                input.durationMinutes,
                input.imageUrl,
                input.isActive ? 1 : 0,
            ]
        );
        return rows[0]?.id;
    };

    try {
        return await withLegacyPriceCompatibility(insertWithAllColumns);
    } catch (error) {
        const code = (error as { code?: string } | null)?.code;
        const message = String((error as { message?: string } | null)?.message || '').toLowerCase();
        const isLegacyCompatibilityCode = code === '42703' || code === '42804' || code === '22P02';
        const isStaffOrServiceColumnIssue =
            (message.includes('staff_ids') || message.includes('service_id')) &&
            (code === '42703' || code === '42804' || code === '22P02');

        if (isStaffOrServiceColumnIssue) {
            try {
                return await withLegacyPriceCompatibility(insertLegacyWithMedicalDetails);
            } catch (legacyError) {
                if (isMissingMedicalDetailColumnError(legacyError)) {
                    await ensureProcedureMedicalDetailColumns();
                    return await withLegacyPriceCompatibility(insertLegacyWithMedicalDetails);
                }
                if ((legacyError as { code?: string } | null)?.code === '42703') {
                    return await withLegacyPriceCompatibility(insertLegacyMinimal);
                }
                throw legacyError;
            }
        }

        if (isMissingMedicalDetailColumnError(error)) {
            await ensureProcedureMedicalDetailColumns();
            try {
                return await withLegacyPriceCompatibility(insertWithAllColumns);
            } catch (retryError) {
                if ((retryError as { code?: string } | null)?.code === '42703') {
                    try {
                        return await withLegacyPriceCompatibility(insertLegacyWithMedicalDetails);
                    } catch (legacyError) {
                        if ((legacyError as { code?: string } | null)?.code === '42703') {
                            return await withLegacyPriceCompatibility(insertLegacyMinimal);
                        }
                        throw legacyError;
                    }
                }
                throw retryError;
            }
        }

        if (code === '42703' || (!isStaffOrServiceColumnIssue && isLegacyCompatibilityCode)) {
            try {
                return await withLegacyPriceCompatibility(insertLegacyWithMedicalDetails);
            } catch (legacyError) {
                if (isMissingMedicalDetailColumnError(legacyError)) {
                    await ensureProcedureMedicalDetailColumns();
                    return await withLegacyPriceCompatibility(insertLegacyWithMedicalDetails);
                }
                if ((legacyError as { code?: string } | null)?.code === '42703') {
                    return await withLegacyPriceCompatibility(insertLegacyMinimal);
                }
                throw legacyError;
            }
        }

        throw error;
    }
}

export async function listProcedures(activeOnly?: boolean) {
    let whereClause = '';

    if (activeOnly === true) {
        whereClause = 'WHERE p.is_active = 1';
    } else if (activeOnly === false) {
        whereClause = 'WHERE p.is_active = 0';
    }

    const { rows } = await query(`
        SELECT 
            p.*,
            p.price::float8 as price,
            s.name as service_name
        FROM procedures p
        LEFT JOIN services s ON p.service_id = s.id
        ${whereClause}
        ORDER BY p.name ASC
    `);
    return rows;
}

export async function listProcedureTranslations(lang: string, ids: number[]) {
    const { rows } = await query<TranslationRow>(
        `SELECT entity_id, field_name, value
         FROM content_translations
         WHERE entity_type = 'procedures' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, ids]
    );
    return rows;
}

export async function listPriceCatalogEntryTranslations(lang: string, ids: number[]) {
    const { rows } = await query<TranslationRow>(
        `SELECT entity_id, field_name, value
         FROM content_translations
         WHERE entity_type = 'price_catalog_entries' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, ids]
    );
    return rows;
}

export async function findProcedureBySlugOrId(slugOrId: string, routeId: number) {
    const { rows } = await query(
        `SELECT 
            p.*,
            p.price::float8 as price,
            STRING_AGG(DISTINCT sp.staff_id::text, ',') as assigned_staff_ids
         FROM procedures p
         LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
         LEFT JOIN procedure_slug_redirects psr ON psr.old_slug = $1
         WHERE p.slug = $1 OR p.id = $2 OR p.id = psr.procedure_id
         GROUP BY p.id`,
        [slugOrId, routeId]
    );
    return rows[0] ?? null;
}

export async function listAssignedStaffForProcedure(procedureId: number) {
    const { rows } = await query(
        `SELECT s.id, s.name, s.title, s.specialization, s.image_url
         FROM staff s
         INNER JOIN staff_procedures sp ON s.id = sp.staff_id
         WHERE sp.procedure_id = $1`,
        [procedureId]
    );
    return rows;
}

export async function listStepsForProcedure(procedureId: number) {
    const { rows } = await query(
        `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
         FROM procedure_steps ps
         LEFT JOIN images i ON ps.image_id = i.id
         WHERE ps.procedure_id = $1
         ORDER BY ps.order_index ASC`,
        [procedureId]
    );
    return rows;
}

export async function listStepTranslations(lang: string, stepIds: number[]) {
    const { rows } = await query<TranslationRow>(
        `SELECT entity_id, field_name, value FROM content_translations
         WHERE entity_type = 'procedure_steps' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, stepIds]
    );
    return rows;
}

export async function listProcedureFieldTranslations(lang: string, entityId: number) {
    const { rows } = await query<ProcedureFieldTranslationRow>(
        `SELECT field_name, value FROM content_translations
         WHERE entity_type = 'procedures' AND lang = $1 AND entity_id = $2`,
        [lang, entityId]
    );
    return rows;
}

export async function recordPriceChange(input: {
    procedureId: number;
    oldPrice: number;
    newPrice: number;
    changedBy: number | null;
}) {
    await query(
        'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES ($1, $2, $3, $4)',
        [input.procedureId, input.oldPrice, input.newPrice, input.changedBy]
    );
}

export async function updateProcedure(input: {
    id: number;
    name: string;
    category: string | null;
    subcategory: string | null;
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
}) {
    const updateWithMedicalDetails = async () => {
        await query(
            `UPDATE procedures SET
                name = $1, category = $2, subcategory = $3, description = $4, detailed_description = $5,
                requirements = $6, preparations = $7, contraindications = $8, adverse_events = $9,
                     price = $10, price_text = $11, pricing_config = $12, duration_minutes = $13, image_url = $14, is_active = $15,
                     is_featured = $16, staff_ids = $17, service_id = $18,
                     seo_title = $19, seo_description = $20, seo_keywords = $21, canonical_url = $22,
                     og_title = $23, og_description = $24, og_image_url = $25, og_image_alt = $26,
                     image_alt = $27, seo_score = $28,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $29`,
            [
                input.name,
                input.category,
                input.subcategory,
                input.description,
                input.detailedDescription,
                input.requirements,
                input.preparations,
                input.contraindications,
                input.adverseEvents,
                input.price,
                input.priceText,
                input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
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
                input.id,
            ]
        );
    };

    const updateLegacyWithMedicalDetails = async () => {
        await query(
            `UPDATE procedures SET
                name = $1, category = $2, subcategory = $3, description = $4, detailed_description = $5,
                requirements = $6, preparations = $7, contraindications = $8, adverse_events = $9,
                price = $10, price_text = $11, duration_minutes = $12, image_url = $13, is_active = $14,
                is_featured = $15, updated_at = CURRENT_TIMESTAMP
             WHERE id = $16`,
            [
                input.name,
                input.category,
                input.subcategory,
                input.description,
                input.detailedDescription,
                input.requirements,
                input.preparations,
                input.contraindications,
                input.adverseEvents,
                input.price,
                input.priceText,
                input.durationMinutes,
                input.imageUrl,
                input.isActive ? 1 : 0,
                input.isFeatured ? 1 : 0,
                input.id,
            ]
        );
    };

    try {
        await updateWithMedicalDetails();
        return;
    } catch (error) {
        const code = (error as { code?: string } | null)?.code;
        const message = String((error as { message?: string } | null)?.message || '').toLowerCase();
        const isStaffColumnIssue =
            message.includes('staff_ids') &&
            (code === '42703' || code === '42804' || code === '22P02');

        if (isStaffColumnIssue) {
            await query(
                `UPDATE procedures SET
                    name = $1, category = $2, subcategory = $3, description = $4, detailed_description = $5,
                    requirements = $6, preparations = $7, contraindications = $8, adverse_events = $9,
                    price = $10, price_text = $11, duration_minutes = $12, image_url = $13, is_active = $14,
                    is_featured = $15, service_id = $16, updated_at = CURRENT_TIMESTAMP
                 WHERE id = $17`,
                [
                    input.name,
                    input.category,
                    input.subcategory,
                    input.description,
                    input.detailedDescription,
                    input.requirements,
                    input.preparations,
                    input.contraindications,
                    input.adverseEvents,
                    input.price,
                    input.priceText,
                    input.durationMinutes,
                    input.imageUrl,
                    input.isActive ? 1 : 0,
                    input.isFeatured ? 1 : 0,
                    input.serviceId,
                    input.id,
                ]
            );
            return;
        }

        if (isMissingMedicalDetailColumnError(error)) {
            await ensureProcedureMedicalDetailColumns();
            await updateWithMedicalDetails();
            return;
        }

        if (code === '42703') {
            // Legacy schema fallback: preserve medical detail fields whenever possible.
            try {
                await updateLegacyWithMedicalDetails();
                return;
            } catch (legacyError) {
                if (isMissingMedicalDetailColumnError(legacyError)) {
                    await ensureProcedureMedicalDetailColumns();
                    await updateLegacyWithMedicalDetails();
                    return;
                }

                try {
                    // Secondary fallback: keep medical/featured fields even when some newer
                    // columns (for example service_id/staff_ids) are absent.
                    await query(
                        `UPDATE procedures SET
                            name = $1, category = $2, subcategory = $3, description = $4,
                            requirements = $5, preparations = $6, contraindications = $7, adverse_events = $8,
                            price = $9, duration_minutes = $10, image_url = $11,
                            is_active = $12, is_featured = $13, updated_at = CURRENT_TIMESTAMP
                         WHERE id = $14`,
                        [
                            input.name,
                            input.category,
                            input.subcategory,
                            input.description,
                            input.requirements,
                            input.preparations,
                            input.contraindications,
                            input.adverseEvents,
                            input.price,
                            input.durationMinutes,
                            input.imageUrl,
                            input.isActive ? 1 : 0,
                            input.isFeatured ? 1 : 0,
                            input.id,
                        ]
                    );
                    return;
                } catch (secondaryFallbackError) {
                    if (isMissingMedicalDetailColumnError(secondaryFallbackError)) {
                        await ensureProcedureMedicalDetailColumns();
                        await query(
                            `UPDATE procedures SET
                                name = $1, category = $2, subcategory = $3, description = $4,
                                requirements = $5, preparations = $6, contraindications = $7, adverse_events = $8,
                                price = $9, duration_minutes = $10, image_url = $11,
                                is_active = $12, is_featured = $13, updated_at = CURRENT_TIMESTAMP
                             WHERE id = $14`,
                            [
                                input.name,
                                input.category,
                                input.subcategory,
                                input.description,
                                input.requirements,
                                input.preparations,
                                input.contraindications,
                                input.adverseEvents,
                                input.price,
                                input.durationMinutes,
                                input.imageUrl,
                                input.isActive ? 1 : 0,
                                input.isFeatured ? 1 : 0,
                                input.id,
                            ]
                        );
                        return;
                    }

                    // Final fallback for very old schemas lacking multiple newer columns.
                    await query(
                        `UPDATE procedures SET
                            name = $1, category = $2, subcategory = $3, description = $4,
                            requirements = $5, price = $6, duration_minutes = $7, image_url = $8,
                            is_active = $9, updated_at = CURRENT_TIMESTAMP
                         WHERE id = $10`,
                        [
                            input.name,
                            input.category,
                            input.subcategory,
                            input.description,
                            input.requirements,
                            input.price,
                            input.durationMinutes,
                            input.imageUrl,
                            input.isActive ? 1 : 0,
                            input.id,
                        ]
                    );
                    return;
                }
            }
        }

        throw error;
    }
}

export async function clearStaffAssignments(procedureId: number) {
    await query('DELETE FROM staff_procedures WHERE procedure_id = $1', [procedureId]);
}

export async function assignStaffToProcedure(staffId: number, procedureId: number) {
    await query(
        'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [staffId, procedureId]
    );
}

export async function updateProcedureStaffIds(procedureId: number, staffIdsJson: string) {
    await query(
        'UPDATE procedures SET staff_ids = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [staffIdsJson, procedureId]
    );
}

export async function findProcedureById(id: number) {
    const { rows } = await query('SELECT * FROM procedures WHERE id = $1', [id]);
    return rows[0] ?? null;
}

export async function deleteProcedure(id: number) {
    // First, clean up slug redirects that point to this procedure
    await deleteProcedureSlugRedirects(id);

    // NOTE: Price catalog entries are fully decoupled — no cascade here.

    // Then deactivate the procedure
    try {
        await query(
            `UPDATE procedures
             SET is_active = 0,
                 is_archived = 1,
                 is_featured = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [id]
        );
    } catch (error) {
        if (!isMissingArchivedColumnError(error)) {
            throw error;
        }

        await query(
            `UPDATE procedures
             SET is_active = 0,
                 is_featured = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [id]
        );
    }
}

export async function bulkDeleteProcedures(ids: number[]) {
    if (ids.length === 0) return;

    // Clean up slug redirects for all procedures being deleted
    await query('DELETE FROM procedure_slug_redirects WHERE procedure_id = ANY($1::int[])', [ids]);

    // NOTE: Price catalog entries are fully decoupled — no cascade here.

    // Then deactivate all procedures
    try {
        await query(
            `UPDATE procedures
             SET is_active = 0,
                 is_archived = 1,
                 is_featured = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ANY($1::int[])`,
            [ids]
        );
    } catch (error) {
        if (!isMissingArchivedColumnError(error)) {
            throw error;
        }

        await query(
            `UPDATE procedures
             SET is_active = 0,
                 is_featured = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ANY($1::int[])`,
            [ids]
        );
    }
}

export async function listFeaturedProcedures(limit?: number) {
    const params: unknown[] = [];
    const limitClause = typeof limit === 'number' && limit > 0 ? ' LIMIT $1' : '';

    if (limitClause) {
        params.push(limit);
    }

    const { rows } = await query(
        `SELECT 
            p.*,
            p.price::float8 as price,
            s.name as service_name
         FROM procedures p
         LEFT JOIN services s ON p.service_id = s.id
         WHERE p.is_featured = 1
         ORDER BY p.order_index ASC, p.name ASC
         ${limitClause}`,
        params
    );
    return rows;
}

export async function listProcedureCategories() {
    const { rows } = await query(`
        SELECT
            pc.name   AS category,
            NULL      AS subcategory,
            COALESCE(cnt.c, 0) AS count
        FROM procedure_categories pc
        LEFT JOIN (
            SELECT category, COUNT(*) AS c
            FROM procedures
            WHERE is_active = 1 AND category IS NOT NULL
            GROUP BY category
        ) cnt ON cnt.category = pc.name
        ORDER BY pc.order_index ASC, pc.name ASC
    `);
    return rows;
}

export async function updateProcedureOrder(id: number, orderIndex: number) {
    await query('UPDATE procedures SET order_index = $1 WHERE id = $2', [orderIndex, id]);
}

export async function listPriceList() {
    await ensurePriceCatalogReady();

    const { rows } = await query(`
        SELECT 
            pce.id,
            pce.name,
            pce.slug,
            pce.category,
            pce.subcategory,
            pce.short_description,
            pce.description,
            pce.additional_fields,
            COALESCE(
                CASE WHEN jsonb_typeof(pce.additional_costs) = 'array' AND jsonb_array_length(pce.additional_costs) > 0
                     THEN pce.additional_costs
                     ELSE NULL
                END,
                (SELECT COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'label', pac.label,
                        'amount', (pac.amount::float8),
                        'amountMode', COALESCE(NULLIF(pac.amount_mode, ''), 'exact'),
                        'amountMin', (pac.amount_min::float8),
                        'amountMax', (pac.amount_max::float8),
                        'required', COALESCE(pac.required, 0) = 1,
                        'countsTowardMax', COALESCE(pac.counts_toward_max, 0) = 1
                    )
                    ORDER BY pac.sort_order, pac.id
                ), '[]'::jsonb)
                 FROM price_catalog_additional_costs pac
                 WHERE pac.price_catalog_entry_id = pce.id)
            ) as additional_costs,
            pce.duration,
            pce.duration_minutes,
            pce.image_url,
            pce.price::float8 as price,
            pce.exact_price::float8 as exact_price,
            pce.price_range_min::float8 as price_range_min,
            pce.price_range_max::float8 as price_range_max,
            pce.price_text,
            pce.pricing_config,
            pce.is_active,
            pce.is_archived,
            pce.is_price_list_only,
            pce.display_order,
            pce.procedure_id,
            pce.created_at,
            pce.updated_at,
            COALESCE(
                (SELECT json_agg(sp.staff_id) FROM staff_procedures sp WHERE sp.procedure_id = pce.procedure_id AND pce.procedure_id IS NOT NULL),
                '[]'::json
            ) as assigned_staff_ids_arr
        FROM price_catalog_entries pce
                LEFT JOIN price_manager_category_options pmco ON LOWER(pmco.name) = LOWER(pce.category)
        WHERE pce.is_active = 1
          AND pce.is_archived = 0
                ORDER BY
                        CASE WHEN pmco.order_index IS NULL THEN 1 ELSE 0 END ASC,
                        pmco.order_index ASC,
                        COALESCE(pce.display_order, 0) ASC,
                        pce.category ASC,
                        pce.name ASC
    `);
    return rows;
}

export async function updateProcedureFeaturedStatus(id: number, isFeatured: boolean) {
    await query('UPDATE procedures SET is_featured = $1 WHERE id = $2', [isFeatured ? 1 : 0, id]);
}

export async function listPriceHistoryForProcedure(procedureId: number) {
    const { rows } = await query(
        `SELECT 
            ph.id,
            ph.procedure_id,
            ph.old_price::float8 as old_price,
            ph.new_price::float8 as new_price,
            ph.changed_by,
            ph.changed_at,
            au.name as changed_by_name
         FROM price_history ph
         LEFT JOIN admin_users au ON ph.changed_by = au.id
         WHERE ph.procedure_id = $1
         ORDER BY ph.changed_at DESC
         LIMIT 50`,
        [procedureId]
    );
    return rows;
}

export async function countProceduresInCategory(category: string, subcategory?: string) {
    if (subcategory) {
        const { rows } = await query<{ count: string }>(
            'SELECT COUNT(*) as count FROM procedures WHERE category = $1 AND subcategory = $2',
            [category, subcategory]
        );
        return Number.parseInt(rows[0]?.count ?? '0', 10);
    }

    const { rows } = await query<{ count: string }>(
        'SELECT COUNT(*) as count FROM procedures WHERE category = $1',
        [category]
    );
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function deleteProceduresInCategory(category: string, subcategory?: string) {
    // First get the IDs of procedures being deleted
    const selectQuery = subcategory
        ? 'SELECT id FROM procedures WHERE category = $1 AND subcategory = $2'
        : 'SELECT id FROM procedures WHERE category = $1';
    const selectParams = subcategory ? [category, subcategory] : [category];

    const { rows } = await query<{ id: number }>(selectQuery, selectParams);
    const procedureIds = rows.map((r) => r.id);

    // Clean up slug redirects for all procedures being deleted
    if (procedureIds.length > 0) {
        await query('DELETE FROM procedure_slug_redirects WHERE procedure_id = ANY($1::int[])', [
            procedureIds,
        ]);
    }

    // Then deactivate the procedures
    if (subcategory) {
        await query(
            `UPDATE procedures
             SET is_active = 0, is_featured = 0, updated_at = CURRENT_TIMESTAMP
             WHERE category = $1 AND subcategory = $2`,
            [category, subcategory]
        );
        return;
    }

    await query(
        `UPDATE procedures
         SET is_active = 0, is_featured = 0, updated_at = CURRENT_TIMESTAMP
         WHERE category = $1`,
        [category]
    );
}

export async function deleteCategoryRecord(category: string) {
    await query(
        `UPDATE procedure_categories
         SET is_active = 0, updated_at = CURRENT_TIMESTAMP
         WHERE name = $1`,
        [category]
    );
}

export async function findProcedureStepById(stepId: number, procedureId: number) {
    const { rows } = await query(
        'SELECT * FROM procedure_steps WHERE id = $1 AND procedure_id = $2',
        [stepId, procedureId]
    );
    return rows[0] ?? null;
}

export async function findProcedureStepByIdForDelete(stepId: number, procedureId: number) {
    const { rows } = await query(
        `SELECT ps.*, i.filename as image_filename
         FROM procedure_steps ps
         LEFT JOIN images i ON ps.image_id = i.id
         WHERE ps.id = $1 AND ps.procedure_id = $2`,
        [stepId, procedureId]
    );
    return rows[0] ?? null;
}

export async function listProcedureStepIds(procedureId: number) {
    const { rows } = await query<{ id: number }>(
        'SELECT id FROM procedure_steps WHERE procedure_id = $1',
        [procedureId]
    );
    return rows;
}

export async function getMaxProcedureStepOrder(procedureId: number) {
    const { rows } = await query<{ max_order: number | null }>(
        'SELECT MAX(order_index) as max_order FROM procedure_steps WHERE procedure_id = $1',
        [procedureId]
    );
    return rows[0]?.max_order ?? null;
}

export async function insertProcedureStep(input: {
    procedureId: number;
    orderIndex: number;
    title: string | null;
    instructions: string | null;
    imageId?: number | null;
}) {
    const { rows } = await query<{ id: number }>(
        `INSERT INTO procedure_steps (procedure_id, order_index, title, instructions, image_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
            input.procedureId,
            input.orderIndex,
            input.title,
            input.instructions,
            input.imageId ?? null,
        ]
    );
    return rows[0]?.id ?? null;
}

export async function updateProcedureStep(input: {
    stepId: number;
    title: string | null;
    instructions: string | null;
    orderIndex: number;
    imageId: unknown;
}) {
    await query(
        `UPDATE procedure_steps
         SET title = $1, instructions = $2, order_index = $3, image_id = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $5`,
        [input.title, input.instructions, input.orderIndex, input.imageId, input.stepId]
    );
}

export async function updateProcedureStepOrderAndContent(input: {
    stepId: number;
    orderIndex: number;
    title: string | null;
    instructions: string | null;
}) {
    await query(
        `UPDATE procedure_steps
         SET order_index = $1, title = $2, instructions = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [input.orderIndex, input.title, input.instructions, input.stepId]
    );
}

export async function deleteProcedureStep(stepId: number) {
    await query('DELETE FROM procedure_steps WHERE id = $1', [stepId]);
}

export async function deleteImage(imageId: number) {
    await query('DELETE FROM images WHERE id = $1', [imageId]);
}

export async function compactProcedureStepsOrder(procedureId: number) {
    await query(
        `UPDATE procedure_steps
         SET order_index = (
             SELECT COUNT(*) FROM procedure_steps ps2
             WHERE ps2.procedure_id = procedure_steps.procedure_id
             AND ps2.order_index < procedure_steps.order_index
         )
         WHERE procedure_id = $1`,
        [procedureId]
    );
}

export async function reorderProcedureStep(
    procedureId: number,
    stepId: number,
    orderIndex: number
) {
    await query(
        'UPDATE procedure_steps SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND procedure_id = $3',
        [orderIndex, stepId, procedureId]
    );
}

export async function listProcedureStepWithImageById(stepId: number) {
    const { rows } = await query(
        `SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
         FROM procedure_steps ps
         LEFT JOIN images i ON ps.image_id = i.id
         WHERE ps.id = $1`,
        [stepId]
    );
    return rows[0] ?? null;
}
