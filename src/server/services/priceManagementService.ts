import { query } from '@/db/drizzle';
import type {
    PriceEntry,
    PriceManagerStats,
    PriceAuditEntry,
    PaginatedResponse,
    PriceExportRow,
    PriceChangeType,
    PriceAuditMetadata,
} from '@/domains/price-management/types';
import type { PriceEntryFiltersInput, PriceAuditFiltersInput } from '@/domains/price-management';
import { formatCurrencyValue } from '@/lib/currency';
import { areJsonValuesEqual } from '@/lib/objectSerialization';
import { convertFromPln, getCurrentExchangeRates } from '@/server/services/exchangeRatesService';
import { recordPriceAuditEntry } from '@/server/services/priceAuditService';
import { syncProcedurePricingFields } from '@/server/services/procedurePricingSyncService';
import { createProcedureInService } from '@/server/services/proceduresService';
import type { JwtPayload } from '@/server/services/authService';
import { generateSeoSlug } from '@/lib/procedureSeo';
import {
    ensurePriceCatalogReady,
    mirrorPriceCatalogEntryToLegacyProcedure,
} from '@/server/repositories/priceCatalog.repository';

function isUndefinedTableError(error: unknown, tableName?: string): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as { code?: unknown; message?: unknown };
    if (candidate.code !== '42P01') {
        return false;
    }

    if (!tableName) {
        return true;
    }

    return typeof candidate.message === 'string' && candidate.message.includes(`"${tableName}"`);
}

function isMissingColumnError(error: unknown, columnName: string): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as { code?: unknown; message?: unknown };
    return (
        candidate.code === '42703' &&
        typeof candidate.message === 'string' &&
        candidate.message.includes(columnName)
    );
}

// ─── Price Entries (Procedures with pricing) ─────────────

export async function listPriceEntries(
    filters: PriceEntryFiltersInput
): Promise<PaginatedResponse<PriceEntry>> {
    await ensurePriceCatalogReady();

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;
    const offset = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'name';
    const sortOrder = filters.sortOrder ?? 'asc';

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.search) {
        conditions.push(
            `(LOWER(p.name) LIKE $${paramIndex} OR LOWER(COALESCE(p.description, '')) LIKE $${paramIndex} OR LOWER(COALESCE(p.category, '')) LIKE $${paramIndex})`
        );
        params.push(`%${filters.search.toLowerCase()}%`);
        paramIndex++;
    }

    if (filters.category) {
        conditions.push(`p.category = $${paramIndex}`);
        params.push(filters.category);
        paramIndex++;
    }

    if (filters.status === 'active') {
        conditions.push('pc.is_active = 1 AND pc.is_archived = 0');
    } else if (filters.status === 'inactive') {
        conditions.push('pc.is_active = 0 AND pc.is_archived = 0');
    } else if (filters.status === 'archived') {
        conditions.push('pc.is_archived = 1');
    }

    if (filters.minPrice != null) {
        conditions.push(`CAST(COALESCE(pc.price, 0) AS numeric) >= $${paramIndex}`);
        params.push(filters.minPrice);
        paramIndex++;
    }

    if (filters.maxPrice != null) {
        conditions.push(`CAST(COALESCE(pc.price, 0) AS numeric) <= $${paramIndex}`);
        params.push(filters.maxPrice);
        paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumn: Record<string, string> = {
        name: 'p.name',
        price: 'CAST(COALESCE(pc.price, 0) AS numeric)',
        category: 'p.category',
        updated_at: 'pc.updated_at',
        created_at: 'pc.created_at',
    };
    const orderBy = `${sortColumn[sortBy] ?? 'p.name'} ${sortOrder === 'desc' ? 'DESC' : 'ASC'}`;

    const countResult = await query(
        `SELECT COUNT(*) as total
         FROM price_catalog_entries pc
         INNER JOIN procedures p ON p.id = pc.procedure_id
         ${whereClause}`,
        params
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
        `SELECT 
            p.id, p.name, p.slug, p.category, p.subcategory, p.description,
            pc.price, pc.price_text, pc.pricing_config, p.duration_minutes,
            p.image_url, pc.is_active, pc.is_archived, COALESCE(pc.is_price_list_only, 0) as is_price_list_only, p.is_featured,
            p.service_id, s.name as service_name,
            p.staff_ids, pc.created_at, pc.updated_at,
            COALESCE(
                (SELECT COUNT(*) FROM staff_procedures sp WHERE sp.procedure_id = p.id),
                0
            ) as assigned_staff_count,
            COALESCE(
                (SELECT json_agg(sp.staff_id) FROM staff_procedures sp WHERE sp.procedure_id = p.id),
                '[]'::json
            ) as assigned_staff_ids_arr,
            COALESCE(
                (SELECT COUNT(*) FROM price_catalog_doctor_overrides dp WHERE dp.procedure_id = p.id),
                0
            ) as doctor_override_count
        FROM price_catalog_entries pc
        INNER JOIN procedures p ON p.id = pc.procedure_id
        LEFT JOIN services s ON p.service_id = s.id
        ${whereClause}
        ORDER BY ${orderBy}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        dataParams
    );

    const data: PriceEntry[] = dataResult.rows.map((row) => ({
        id: row.id as number,
        name: row.name as string,
        slug: row.slug as string,
        category: (row.category as string) ?? null,
        subcategory: (row.subcategory as string) ?? null,
        description: (row.description as string) ?? null,
        price: row.price != null ? Number(row.price) || 0 : 0,
        price_text: (row.price_text as string) ?? null,
        pricing_config: row.pricing_config ?? null,
        duration_minutes: (row.duration_minutes as number) ?? 0,
        image_url: (row.image_url as string) ?? null,
        is_active: row.is_active === 1,
        is_archived: row.is_archived === 1,
        is_price_list_only: row.is_price_list_only === 1,
        is_featured: row.is_featured === 1,
        service_id: (row.service_id as number) ?? null,
        service_name: (row.service_name as string) ?? null,
        assigned_staff_count: Number(row.assigned_staff_count) || 0,
        assigned_staff_ids: Array.isArray(row.assigned_staff_ids_arr)
            ? row.assigned_staff_ids_arr
            : [],
        doctor_override_count: Number(row.doctor_override_count) || 0,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));

    return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}

// ─── Dashboard Stats ─────────────

export async function getPriceManagerStats(): Promise<PriceManagerStats> {
    await ensurePriceCatalogReady();

    const result = await query(`
        SELECT
            COUNT(*) as total_procedures,
            COUNT(*) FILTER (WHERE pc.is_active = 1 AND pc.is_archived = 0) as active_procedures,
            COUNT(*) FILTER (WHERE pc.is_archived = 1) as archived_procedures,
            COUNT(DISTINCT category) FILTER (WHERE category IS NOT NULL) as categories_count,
            COALESCE(AVG(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1), 0) as average_price,
            COALESCE(MIN(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1 AND CAST(pc.price AS numeric) > 0), 0) as min_price,
            COALESCE(MAX(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1), 0) as max_price
        FROM price_catalog_entries pc
        INNER JOIN procedures p ON p.id = pc.procedure_id
    `);

    const overridesResult = await query(
        'SELECT COUNT(*) as count FROM price_catalog_doctor_overrides'
    );

    let recentChangesCount = 0;
    try {
        const recentResult = await query(
            "SELECT COUNT(*) as count FROM price_audit_log WHERE created_at > NOW() - INTERVAL '30 days'"
        );
        recentChangesCount = Number(recentResult.rows[0]?.count) || 0;
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_audit_log')) {
            throw error;
        }
    }

    const row = result.rows[0] ?? {};
    return {
        total_procedures: Number(row.total_procedures) || 0,
        active_procedures: Number(row.active_procedures) || 0,
        archived_procedures: Number(row.archived_procedures) || 0,
        categories_count: Number(row.categories_count) || 0,
        average_price: Math.round((Number(row.average_price) || 0) * 100) / 100,
        min_price: Number(row.min_price) || 0,
        max_price: Number(row.max_price) || 0,
        doctor_overrides_count: Number(overridesResult.rows[0]?.count) || 0,
        recent_changes_count: recentChangesCount,
    };
}

// ─── Categories ─────────────

export async function listPriceCategories(): Promise<
    { category: string; count: number; avgPrice: number }[]
> {
    await ensurePriceCatalogReady();

    const result = await query(`
        SELECT 
            COALESCE(category, 'Inne') as category,
            COUNT(*) as count,
            COALESCE(AVG(CAST(pc.price AS numeric)), 0) as avg_price
        FROM price_catalog_entries pc
        INNER JOIN procedures p ON p.id = pc.procedure_id
        WHERE pc.is_archived = 0
        GROUP BY category
        ORDER BY category ASC
    `);

    return result.rows.map((row) => ({
        category: (row.category as string) || 'Inne',
        count: Number(row.count) || 0,
        avgPrice: Math.round((Number(row.avg_price) || 0) * 100) / 100,
    }));
}

// ─── Create standalone price-list entry ─────────────

export async function createPriceEntry(
    input: {
        name: string;
        slug?: string;
        category?: string | null;
        subcategory?: string | null;
        description?: string | null;
        price: number;
        price_text?: string | null;
        pricing_config?: unknown;
        duration_minutes?: number;
        is_active?: boolean;
    },
    user: JwtPayload | null,
    ipAddress: string | null
): Promise<{ id: number }> {
    const created = await createProcedureInService(
        {
            name: input.name,
            slug: input.slug || generateSeoSlug(input.name),
            category: input.category ?? null,
            subcategory: input.subcategory ?? null,
            description: input.description ?? null,
            price: input.price,
            price_text: input.price_text ?? null,
            pricing_config: input.pricing_config ?? null,
            duration_minutes: input.duration_minutes ?? 60,
            is_active: false,
            is_featured: false,
            staff_ids: [],
        },
        user,
        { ipAddress, userAgent: null },
        { allowPricingUpdates: true }
    );

    const procedureId = Number(created?.id);
    if (!Number.isInteger(procedureId)) {
        throw new PriceManagementError('Failed to create price entry', 500);
    }

    const syncedPricing = syncProcedurePricingFields({
        existing: {
            price: input.price,
            priceText: input.price_text ?? null,
            pricingConfig: input.pricing_config ?? null,
        },
        updates: {
            price: input.price,
            priceText: input.price_text ?? null,
            pricingConfig: input.pricing_config ?? null,
        },
        priceTextPolicy: 'preserve',
    });

    await ensurePriceCatalogReady();

    await query(
        `UPDATE price_catalog_entries
         SET price = $1,
             price_text = $2,
             pricing_config = $3,
             is_active = $4,
             is_archived = 0,
             is_price_list_only = 1,
             updated_at = NOW()
         WHERE procedure_id = $5`,
        [
            syncedPricing.price,
            syncedPricing.priceText,
            syncedPricing.pricingConfig ? JSON.stringify(syncedPricing.pricingConfig) : null,
            input.is_active === false ? 0 : 1,
            procedureId,
        ]
    );

    return { id: procedureId };
}

// ─── Single Price Update ─────────────

export async function updatePriceEntry(
    procedureId: number,
    updates: {
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        is_active?: boolean;
    },
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<void> {
    await ensurePriceCatalogReady();

    const current = await query(
        'SELECT price, price_text, pricing_config, is_active FROM price_catalog_entries WHERE procedure_id = $1',
        [procedureId]
    );

    if (current.rows.length === 0) {
        throw new PriceManagementError('Procedure not found', 404);
    }

    const oldPrice = current.rows[0].price != null ? Number(current.rows[0].price) || 0 : null;
    const oldPriceText = current.rows[0].price_text as string | null;
    const oldPricingConfig = current.rows[0].pricing_config;
    const oldIsActive = Number(current.rows[0].is_active) === 1;

    const hasPricingUpdates =
        updates.price !== undefined ||
        updates.price_text !== undefined ||
        updates.pricing_config !== undefined;

    const nextPricing = hasPricingUpdates
        ? syncProcedurePricingFields({
              existing: {
                  price: oldPrice ?? 0,
                  priceText: oldPriceText,
                  pricingConfig: oldPricingConfig,
              },
              updates: {
                  price: updates.price,
                  priceText: updates.price_text,
                  pricingConfig: updates.pricing_config,
              },
              priceTextPolicy: 'preserve',
          })
        : {
              price: oldPrice ?? 0,
              priceText: oldPriceText,
              pricingConfig: oldPricingConfig,
          };

    const nextIsActive = updates.is_active === undefined ? oldIsActive : updates.is_active;
    const pricingChanged =
        nextPricing.price !== (oldPrice ?? 0) ||
        nextPricing.priceText !== oldPriceText ||
        !areJsonValuesEqual(nextPricing.pricingConfig ?? null, oldPricingConfig ?? null);
    const visibilityChanged = nextIsActive !== oldIsActive;

    if (!pricingChanged && !visibilityChanged) {
        return;
    }

    await query(
        'UPDATE price_catalog_entries SET price = $1, price_text = $2, pricing_config = $3, is_active = $4, updated_at = NOW() WHERE procedure_id = $5',
        [
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            nextIsActive ? 1 : 0,
            procedureId,
        ]
    );

    if (hasPricingUpdates && pricingChanged) {
        await mirrorPriceCatalogEntryToLegacyProcedure({
            procedureId,
            price: nextPricing.price,
            priceText: nextPricing.priceText,
            pricingConfig: nextPricing.pricingConfig,
        });
    }

    if (hasPricingUpdates && pricingChanged && oldPrice !== nextPricing.price) {
        await query(
            'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by, changed_at) VALUES ($1, $2, $3, $4, NOW())',
            [procedureId, oldPrice, nextPricing.price, userId]
        );
    }

    await recordPriceAuditEntry({
        procedureId,
        staffId: null,
        changeType: 'update',
        oldPrice,
        newPrice: nextPricing.price,
        oldPriceText,
        newPriceText: nextPricing.priceText,
        oldPricingConfig,
        newPricingConfig: nextPricing.pricingConfig,
        changedBy: userId,
        changedByName: userName,
        ipAddress,
        userAgent: null,
        metadata: visibilityChanged
            ? {
                  visibility_changed: true,
                  old_is_active: oldIsActive,
                  new_is_active: nextIsActive,
              }
            : null,
    });
}

// ─── Bulk Price Update ─────────────

export async function bulkUpdatePriceEntries(
    updates: { id: number; price: number; price_text?: string | null }[],
    reason: string | undefined,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ updated: number }> {
    await ensurePriceCatalogReady();

    const bulkUpdateId = crypto.randomUUID();

    for (const update of updates) {
        const current = await query(
            'SELECT price, price_text, pricing_config FROM price_catalog_entries WHERE procedure_id = $1',
            [update.id]
        );

        if (current.rows.length === 0) continue;

        const oldPrice = current.rows[0].price != null ? Number(current.rows[0].price) || 0 : null;
        const oldPriceText = current.rows[0].price_text as string | null;
        const oldPricingConfig = current.rows[0].pricing_config;

        const nextPricing = syncProcedurePricingFields({
            existing: {
                price: oldPrice ?? 0,
                priceText: oldPriceText,
                pricingConfig: oldPricingConfig,
            },
            updates: {
                price: update.price,
                priceText: update.price_text,
            },
            priceTextPolicy: 'preserve',
        });

        await query(
            'UPDATE price_catalog_entries SET price = $1, price_text = $2, pricing_config = $3, updated_at = NOW() WHERE procedure_id = $4',
            [
                nextPricing.price,
                nextPricing.priceText,
                nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
                update.id,
            ]
        );

        await mirrorPriceCatalogEntryToLegacyProcedure({
            procedureId: update.id,
            price: nextPricing.price,
            priceText: nextPricing.priceText,
            pricingConfig: nextPricing.pricingConfig,
        });

        await query(
            'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by, changed_at) VALUES ($1, $2, $3, $4, NOW())',
            [update.id, oldPrice, nextPricing.price, userId]
        );

        await recordPriceAuditEntry({
            procedureId: update.id,
            staffId: null,
            changeType: 'bulk_update',
            oldPrice,
            newPrice: nextPricing.price,
            oldPriceText,
            newPriceText: nextPricing.priceText,
            oldPricingConfig,
            newPricingConfig: nextPricing.pricingConfig,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: { reason, bulk_update_id: bulkUpdateId, affected_count: updates.length },
        });
    }

    return { updated: updates.length };
}

// ─── Archive / Restore ─────────────

export async function archivePriceEntries(
    ids: number[],
    reason: string | undefined,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ archived: number }> {
    await ensurePriceCatalogReady();

    await query(
        'UPDATE price_catalog_entries SET is_archived = 1, is_active = 0, updated_at = NOW() WHERE procedure_id = ANY($1)',
        [ids]
    );

    try {
        await query(
            'UPDATE procedures SET is_archived = 1, is_active = 0, updated_at = NOW() WHERE id = ANY($1)',
            [ids]
        );
    } catch (error) {
        if (!isMissingColumnError(error, 'is_archived')) {
            throw error;
        }

        await query('UPDATE procedures SET is_active = 0, updated_at = NOW() WHERE id = ANY($1)', [
            ids,
        ]);
    }

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: id,
            staffId: null,
            changeType: 'archive',
            oldPrice: null,
            newPrice: null,
            oldPriceText: null,
            newPriceText: null,
            oldPricingConfig: null,
            newPricingConfig: null,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: { reason },
        });
    }

    return { archived: ids.length };
}

export async function restorePriceEntries(
    ids: number[],
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ restored: number }> {
    await ensurePriceCatalogReady();

    await query(
        'UPDATE price_catalog_entries SET is_archived = 0, is_active = 1, updated_at = NOW() WHERE procedure_id = ANY($1)',
        [ids]
    );

    try {
        await query(
            `UPDATE procedures p
             SET is_archived = 0,
                 is_active = CASE WHEN COALESCE(pc.is_price_list_only, 0) = 1 THEN 0 ELSE 1 END,
                 updated_at = NOW()
             FROM price_catalog_entries pc
             WHERE p.id = pc.procedure_id
               AND p.id = ANY($1)`,
            [ids]
        );
    } catch (error) {
        if (!isMissingColumnError(error, 'is_archived')) {
            throw error;
        }

        await query(
            `UPDATE procedures p
             SET is_active = CASE WHEN COALESCE(pc.is_price_list_only, 0) = 1 THEN 0 ELSE 1 END,
                 updated_at = NOW()
             FROM price_catalog_entries pc
             WHERE p.id = pc.procedure_id
               AND p.id = ANY($1)`,
            [ids]
        );
    }

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: id,
            staffId: null,
            changeType: 'restore',
            oldPrice: null,
            newPrice: null,
            oldPriceText: null,
            newPriceText: null,
            oldPricingConfig: null,
            newPricingConfig: null,
            changedBy: userId,
            changedByName: userName,
            ipAddress,
            userAgent: null,
            metadata: null,
        });
    }

    return { restored: ids.length };
}

export async function permanentlyDeletePriceEntries(ids: number[]): Promise<{ deleted: number }> {
    await ensurePriceCatalogReady();

    const catalogEntriesResult = await query(
        `SELECT procedure_id, is_archived
         FROM price_catalog_entries
         WHERE procedure_id = ANY($1)`,
        [ids]
    );

    const notArchivedIds = catalogEntriesResult.rows
        .filter((row) => Number(row.is_archived) !== 1)
        .map((row) => Number(row.procedure_id))
        .filter((id) => Number.isFinite(id));

    if (notArchivedIds.length > 0) {
        throw new PriceManagementError(
            'Trwałe usuwanie jest dostępne tylko dla pozycji znajdujących się w archiwum',
            400
        );
    }

    const deleteByProcedureIds = async (sql: string) => {
        try {
            await query(sql, [ids]);
        } catch (error) {
            if (!isUndefinedTableError(error)) {
                throw error;
            }
        }
    };

    // Explicit clean-up keeps behavior stable even when some DB environments
    // have drifted FK/cascade definitions.
    await deleteByProcedureIds(
        'DELETE FROM price_catalog_doctor_overrides WHERE procedure_id = ANY($1)'
    );
    await deleteByProcedureIds('DELETE FROM doctor_procedure_prices WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM price_catalog_entries WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM price_history WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM procedure_steps WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM staff_procedures WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM procedure_slug_redirects WHERE procedure_id = ANY($1)');
    await deleteByProcedureIds('DELETE FROM procedure_seo_metadata WHERE procedure_id = ANY($1)');

    const deleted = await query('DELETE FROM procedures WHERE id = ANY($1) RETURNING id', [ids]);
    return { deleted: deleted.rows.length };
}

// ─── Duplicate ─────────────

export async function duplicatePriceEntry(
    sourceId: number,
    name: string,
    slug: string,
    priceMultiplier: number,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ id: number }> {
    await ensurePriceCatalogReady();

    const source = await query(
        `SELECT
            p.*, 
            pc.price AS catalog_price,
            pc.price_text AS catalog_price_text,
            pc.pricing_config AS catalog_pricing_config
         FROM procedures p
         INNER JOIN price_catalog_entries pc ON pc.procedure_id = p.id
         WHERE p.id = $1`,
        [sourceId]
    );

    if (source.rows.length === 0) {
        throw new PriceManagementError('Source procedure not found', 404);
    }

    const src = source.rows[0];
    const oldPrice = src.catalog_price != null ? Number(src.catalog_price) || 0 : 0;
    const oldPriceText = (src.catalog_price_text as string | null) ?? null;
    const oldPricingConfig = src.catalog_pricing_config;
    const newPrice = Math.round(oldPrice * priceMultiplier * 100) / 100;
    const nextPricing = syncProcedurePricingFields({
        existing: {
            price: oldPrice,
            priceText: oldPriceText,
            pricingConfig: oldPricingConfig,
        },
        updates: {
            price: newPrice,
            pricingConfig: oldPricingConfig,
        },
        priceTextPolicy: 'preserve',
    });

    const insertResult = await query(
        `INSERT INTO procedures (name, slug, category, subcategory, description, detailed_description,
            requirements, preparations, contraindications, adverse_events,
            price, price_text, pricing_config, duration_minutes, image_url,
            is_active, is_featured, is_archived, order_index, service_id, staff_ids,
            created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 0, 0, 0, 0, $16, $17, NOW(), NOW())
        RETURNING id`,
        [
            name,
            slug,
            src.category,
            src.subcategory,
            src.description,
            src.detailed_description,
            src.requirements,
            src.preparations,
            src.contraindications,
            src.adverse_events,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            src.duration_minutes,
            src.image_url,
            src.service_id,
            src.staff_ids ? JSON.stringify(src.staff_ids) : null,
        ]
    );

    const newId = insertResult.rows[0].id as number;

    await ensurePriceCatalogReady();

    await query(
        `UPDATE price_catalog_entries
         SET is_active = 1,
             is_archived = 0,
             is_price_list_only = 1,
             updated_at = NOW()
         WHERE procedure_id = $1`,
        [newId]
    );

    await recordPriceAuditEntry({
        procedureId: newId,
        staffId: null,
        changeType: 'duplicate',
        oldPrice: null,
        newPrice: nextPricing.price,
        oldPriceText: null,
        newPriceText: nextPricing.priceText,
        oldPricingConfig: null,
        newPricingConfig: nextPricing.pricingConfig,
        changedBy: userId,
        changedByName: userName,
        ipAddress,
        userAgent: null,
        metadata: { source_id: sourceId, price_multiplier: priceMultiplier },
    });

    return { id: newId };
}

// ─── Audit Log ─────────────

export async function listPriceAuditLog(
    filters: PriceAuditFiltersInput
): Promise<PaginatedResponse<PriceAuditEntry>> {
    await ensurePriceCatalogReady();

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.procedure_id) {
        conditions.push(`a.procedure_id = $${paramIndex}`);
        params.push(filters.procedure_id);
        paramIndex++;
    }

    if (filters.staff_id) {
        conditions.push(`a.staff_id = $${paramIndex}`);
        params.push(filters.staff_id);
        paramIndex++;
    }

    if (filters.change_type) {
        conditions.push(`a.change_type = $${paramIndex}`);
        params.push(filters.change_type);
        paramIndex++;
    }

    if (filters.changed_by) {
        conditions.push(`a.changed_by = $${paramIndex}`);
        params.push(filters.changed_by);
        paramIndex++;
    }

    if (filters.from_date) {
        conditions.push(`a.created_at >= $${paramIndex}`);
        params.push(filters.from_date);
        paramIndex++;
    }

    if (filters.to_date) {
        conditions.push(`a.created_at <= $${paramIndex}`);
        params.push(filters.to_date);
        paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let total = 0;
    let dataRows: Array<Record<string, unknown>> = [];

    try {
        const countResult = await query(
            `SELECT COUNT(*) as total FROM price_audit_log a ${whereClause}`,
            params
        );
        total = Number(countResult.rows[0]?.total ?? 0);

        const dataParams = [...params, limit, offset];
        const dataResult = await query(
            `SELECT 
                a.*,
                p.name as procedure_name,
                st.name as staff_name_lookup
            FROM price_audit_log a
            LEFT JOIN procedures p ON a.procedure_id = p.id
            LEFT JOIN staff st ON a.staff_id = st.id
            ${whereClause}
            ORDER BY a.created_at DESC
            LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
            dataParams
        );
        dataRows = dataResult.rows as Array<Record<string, unknown>>;
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_audit_log')) {
            throw error;
        }
    }

    const data: PriceAuditEntry[] = dataRows.map((row) => ({
        id: row.id as number,
        procedure_id: row.procedure_id as number | null,
        procedure_name: (row.procedure_name as string) ?? undefined,
        staff_id: row.staff_id as number | null,
        staff_name: (row.staff_name_lookup as string) ?? undefined,
        change_type: row.change_type as PriceChangeType,
        old_price: row.old_price != null ? Number(row.old_price) : null,
        new_price: row.new_price != null ? Number(row.new_price) : null,
        old_price_text: (row.old_price_text as string) ?? null,
        new_price_text: (row.new_price_text as string) ?? null,
        old_pricing_config:
            (row.old_pricing_config as PriceAuditEntry['old_pricing_config']) ?? null,
        new_pricing_config:
            (row.new_pricing_config as PriceAuditEntry['new_pricing_config']) ?? null,
        metadata: row.metadata as PriceAuditMetadata | null,
        changed_by: row.changed_by as number | null,
        changed_by_name: (row.changed_by_name as string) ?? null,
        ip_address: (row.ip_address as string) ?? null,
        created_at: String(row.created_at),
    }));

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─── Export ─────────────

export async function exportPriceData(
    category: string | undefined,
    status: string | undefined,
    currency: 'PLN' | 'EUR' | 'USD'
): Promise<PriceExportRow[]> {
    await ensurePriceCatalogReady();

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (category) {
        conditions.push(`p.category = $${paramIndex}`);
        params.push(category);
        paramIndex++;
    }

    if (status === 'active') conditions.push('pc.is_active = 1 AND pc.is_archived = 0');
    else if (status === 'inactive') conditions.push('pc.is_active = 0 AND pc.is_archived = 0');
    else if (status === 'archived') conditions.push('pc.is_archived = 1');

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
        `SELECT 
            p.id, p.name, COALESCE(p.category, 'Inne') as category,
            COALESCE(p.subcategory, '') as subcategory,
            pc.price, pc.price_text, pc.is_active, pc.is_archived,
            p.duration_minutes, pc.updated_at,
            COALESCE((SELECT COUNT(*) FROM price_catalog_doctor_overrides dp WHERE dp.procedure_id = p.id), 0) as doctor_overrides,
            (SELECT au.name FROM price_history ph LEFT JOIN admin_users au ON ph.changed_by = au.id WHERE ph.procedure_id = p.id ORDER BY ph.changed_at DESC LIMIT 1) as last_changed_by
        FROM price_catalog_entries pc
        INNER JOIN procedures p ON p.id = pc.procedure_id
        ${whereClause}
        ORDER BY p.category ASC, p.name ASC`,
        params
    );

    let rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null = null;
    if (currency !== 'PLN') {
        try {
            rates = await getCurrentExchangeRates({ allowExternalRefresh: true });
        } catch {
            rates = null;
        }
    }

    return result.rows.map((row) => {
        const pricePln = Number(row.price) || 0;
        let priceEur: number | null = null;
        let priceUsd: number | null = null;

        if (rates) {
            try {
                priceEur = convertFromPln(pricePln, 'EUR', rates) ?? null;
            } catch {
                priceEur = null;
            }
            try {
                priceUsd = convertFromPln(pricePln, 'USD', rates) ?? null;
            } catch {
                priceUsd = null;
            }
        }

        const isArchived = row.is_archived === 1;
        const isActive = row.is_active === 1;

        return {
            procedure_id: row.id as number,
            procedure_name: row.name as string,
            category: row.category as string,
            subcategory: row.subcategory as string,
            price_pln: pricePln,
            price_eur: priceEur,
            price_usd: priceUsd,
            price_text: (row.price_text as string) || formatCurrencyValue(pricePln, 'PLN'),
            status: isArchived
                ? ('archived' as const)
                : isActive
                  ? ('active' as const)
                  : ('inactive' as const),
            duration_minutes: (row.duration_minutes as number) || 0,
            doctor_overrides: Number(row.doctor_overrides) || 0,
            last_changed: String(row.updated_at),
            last_changed_by: (row.last_changed_by as string) || 'System',
        };
    });
}

// ─── Error class ─────────────

export class PriceManagementError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number = 400
    ) {
        super(message);
        this.name = 'PriceManagementError';
    }
}
