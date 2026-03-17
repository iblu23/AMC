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
import type { JwtPayload } from '@/server/services/authService';
import { generateSeoSlug } from '@/lib/procedureSeo';
import {
    ensurePriceCatalogReady,
    listPriceManagerDropdownOptions,
    listPriceManagerCategories as repoListCategories,
    createPriceManagerCategory as repoCreateCategory,
    updatePriceManagerCategory as repoUpdateCategory,
    deletePriceManagerCategory as repoDeleteCategory,
    listPriceManagerProcedureNames as repoListProcNames,
    createPriceManagerProcedureName as repoCreateProcName,
    updatePriceManagerProcedureName as repoUpdateProcName,
    deletePriceManagerProcedureName as repoDeleteProcName,
    type PriceManagerCategoryOption,
    type PriceManagerProcedureNameOption,
} from '@/server/repositories/priceCatalog.repository';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';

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

// ─── Price Entries ─────────────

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
            `(LOWER(pc.name) LIKE $${paramIndex} OR LOWER(COALESCE(pc.description, '')) LIKE $${paramIndex} OR LOWER(COALESCE(pc.category, '')) LIKE $${paramIndex})`
        );
        params.push(`%${filters.search.toLowerCase()}%`);
        paramIndex++;
    }

    if (filters.category) {
        conditions.push(`pc.category = $${paramIndex}`);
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
        name: 'pc.name',
        price: 'CAST(COALESCE(pc.price, 0) AS numeric)',
        category: 'pc.category',
        updated_at: 'pc.updated_at',
        created_at: 'pc.created_at',
    };
    const orderBy = `${sortColumn[sortBy] ?? 'pc.name'} ${sortOrder === 'desc' ? 'DESC' : 'ASC'}`;

    const countResult = await query(
        `SELECT COUNT(*) as total
         FROM price_catalog_entries pc
         ${whereClause}`,
        params
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
        `SELECT 
            pc.id, pc.name, pc.slug, pc.category, pc.subcategory, pc.description,
            pc.price, pc.price_text, pc.pricing_config, pc.duration_minutes,
            pc.image_url, pc.is_active, pc.is_archived,
            COALESCE(pc.is_price_list_only, 0) as is_price_list_only,
            pc.procedure_id,
            pc.created_at, pc.updated_at,
            0 as is_featured,
            NULL::integer as service_id,
            NULL::text as service_name,
            COALESCE(
                (SELECT COUNT(*) FROM staff_procedures sp WHERE sp.procedure_id = pc.procedure_id AND pc.procedure_id IS NOT NULL),
                0
            ) as assigned_staff_count,
            COALESCE(
                (SELECT json_agg(sp.staff_id) FROM staff_procedures sp WHERE sp.procedure_id = pc.procedure_id AND pc.procedure_id IS NOT NULL),
                '[]'::json
            ) as assigned_staff_ids_arr,
            COALESCE(
                (SELECT COUNT(*) FROM price_catalog_doctor_overrides dp WHERE dp.price_catalog_entry_id = pc.id),
                0
            ) as doctor_override_count
        FROM price_catalog_entries pc
        ${whereClause}
        ORDER BY ${orderBy}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        dataParams
    );

    const data: PriceEntry[] = dataResult.rows.map((row) => ({
        id: row.id as number,
        procedure_id: row.procedure_id != null ? (row.procedure_id as number) : null,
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
            COUNT(*) as total_entries,
            COUNT(*) FILTER (WHERE pc.is_active = 1 AND pc.is_archived = 0) as active_entries,
            COUNT(*) FILTER (WHERE pc.is_archived = 1) as archived_entries,
            COUNT(DISTINCT pc.category) FILTER (WHERE pc.category IS NOT NULL) as categories_count,
            COALESCE(AVG(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1), 0) as average_price,
            COALESCE(MIN(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1 AND CAST(pc.price AS numeric) > 0), 0) as min_price,
            COALESCE(MAX(CAST(pc.price AS numeric)) FILTER (WHERE pc.is_active = 1), 0) as max_price
        FROM price_catalog_entries pc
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
        total_entries: Number(row.total_entries) || 0,
        active_entries: Number(row.active_entries) || 0,
        archived_entries: Number(row.archived_entries) || 0,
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
            COALESCE(pc.category, 'Inne') as category,
            COUNT(*) as count,
            COALESCE(AVG(CAST(pc.price AS numeric)), 0) as avg_price
        FROM price_catalog_entries pc
        WHERE pc.is_archived = 0
        GROUP BY pc.category
        ORDER BY pc.category ASC
    `);

    return result.rows.map((row) => ({
        category: (row.category as string) || 'Inne',
        count: Number(row.count) || 0,
        avgPrice: Math.round((Number(row.avg_price) || 0) * 100) / 100,
    }));
}

export async function listPriceDropdownOptions(): Promise<{
    categories: string[];
    procedureNames: string[];
}> {
    return listPriceManagerDropdownOptions();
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
    await ensurePriceCatalogReady();

    const slug = input.slug || generateSeoSlug(input.name);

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

    const result = await query(
        `INSERT INTO price_catalog_entries (
            name, slug, category, subcategory, description,
            duration_minutes, price, price_text, pricing_config,
            is_active, is_archived, is_price_list_only, display_order,
            created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, 1, 0, NOW(), NOW())
        RETURNING id`,
        [
            input.name,
            slug,
            input.category ?? null,
            input.subcategory ?? null,
            input.description ?? null,
            input.duration_minutes ?? 60,
            syncedPricing.price,
            syncedPricing.priceText,
            syncedPricing.pricingConfig ? JSON.stringify(syncedPricing.pricingConfig) : null,
            input.is_active === false ? 0 : 1,
        ]
    );

    const newId = Number(result.rows[0]?.id);
    if (!Number.isInteger(newId)) {
        throw new PriceManagementError('Failed to create price entry', 500);
    }

    await recordPriceAuditEntry({
        procedureId: null,
        staffId: null,
        changeType: 'create',
        oldPrice: null,
        newPrice: syncedPricing.price,
        oldPriceText: null,
        newPriceText: syncedPricing.priceText,
        oldPricingConfig: null,
        newPricingConfig: syncedPricing.pricingConfig,
        changedBy: user?.id ?? null,
        changedByName: user?.email ?? null,
        ipAddress,
        userAgent: null,
        metadata: { price_catalog_entry_id: newId },
    });

    invalidateProceduresContent();

    return { id: newId };
}

// ─── Single Price Update ─────────────

export async function updatePriceEntry(
    /** price_catalog_entries.id (NOT procedure_id) */
    entryId: number,
    updates: {
        name?: string;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        is_active?: boolean;
        category?: string | null;
    },
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<void> {
    await ensurePriceCatalogReady();

    const current = await query(
        'SELECT id, name, price, price_text, pricing_config, is_active, category FROM price_catalog_entries WHERE id = $1',
        [entryId]
    );

    if (current.rows.length === 0) {
        throw new PriceManagementError('Price entry not found', 404);
    }

    const oldName = (current.rows[0].name as string) ?? '';
    const oldPrice = current.rows[0].price != null ? Number(current.rows[0].price) || 0 : null;
    const oldPriceText = current.rows[0].price_text as string | null;
    const oldPricingConfig = current.rows[0].pricing_config;
    const oldIsActive = Number(current.rows[0].is_active) === 1;
    const oldCategory = (current.rows[0].category as string | null) ?? null;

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

    const nextName = updates.name !== undefined ? updates.name.trim() : oldName;
    const nextIsActive = updates.is_active === undefined ? oldIsActive : updates.is_active;
    const nextCategory =
        updates.category !== undefined ? updates.category?.trim() || null : oldCategory;
    const nameChanged = nextName !== oldName;
    const pricingChanged =
        nextPricing.price !== (oldPrice ?? 0) ||
        nextPricing.priceText !== oldPriceText ||
        !areJsonValuesEqual(nextPricing.pricingConfig ?? null, oldPricingConfig ?? null);
    const visibilityChanged = nextIsActive !== oldIsActive;
    const categoryChanged = nextCategory !== oldCategory;

    if (!nameChanged && !pricingChanged && !visibilityChanged && !categoryChanged) {
        return;
    }

    await query(
        'UPDATE price_catalog_entries SET name = $1, price = $2, price_text = $3, pricing_config = $4, is_active = $5, category = $6, updated_at = NOW() WHERE id = $7',
        [
            nextName,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            nextIsActive ? 1 : 0,
            nextCategory,
            entryId,
        ]
    );

    await recordPriceAuditEntry({
        procedureId: null,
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
        metadata: {
            price_catalog_entry_id: entryId,
            ...(visibilityChanged
                ? {
                      visibility_changed: true,
                      old_is_active: oldIsActive,
                      new_is_active: nextIsActive,
                  }
                : {}),
            ...(categoryChanged
                ? {
                      category_changed: true,
                      old_category: oldCategory,
                      new_category: nextCategory,
                  }
                : {}),
        },
    });

    invalidateProceduresContent();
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
            'SELECT price, price_text, pricing_config FROM price_catalog_entries WHERE id = $1',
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
            'UPDATE price_catalog_entries SET price = $1, price_text = $2, pricing_config = $3, updated_at = NOW() WHERE id = $4',
            [
                nextPricing.price,
                nextPricing.priceText,
                nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
                update.id,
            ]
        );

        await recordPriceAuditEntry({
            procedureId: null,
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
            metadata: {
                reason,
                bulk_update_id: bulkUpdateId,
                affected_count: updates.length,
                price_catalog_entry_id: update.id,
            },
        });
    }

    if (updates.length > 0) {
        invalidateProceduresContent();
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
        'UPDATE price_catalog_entries SET is_archived = 1, is_active = 0, updated_at = NOW() WHERE id = ANY($1)',
        [ids]
    );

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: null,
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
            metadata: { reason, price_catalog_entry_id: id },
        });
    }

    if (ids.length > 0) {
        invalidateProceduresContent();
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
        'UPDATE price_catalog_entries SET is_archived = 0, is_active = 1, updated_at = NOW() WHERE id = ANY($1)',
        [ids]
    );

    for (const id of ids) {
        await recordPriceAuditEntry({
            procedureId: null,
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
            metadata: { price_catalog_entry_id: id },
        });
    }

    if (ids.length > 0) {
        invalidateProceduresContent();
    }

    return { restored: ids.length };
}

export async function permanentlyDeletePriceEntries(ids: number[]): Promise<{ deleted: number }> {
    await ensurePriceCatalogReady();

    const catalogEntriesResult = await query(
        `SELECT id, is_archived
         FROM price_catalog_entries
         WHERE id = ANY($1)`,
        [ids]
    );

    const notArchivedIds = catalogEntriesResult.rows
        .filter((row) => Number(row.is_archived) !== 1)
        .map((row) => Number(row.id))
        .filter((id) => Number.isFinite(id));

    if (notArchivedIds.length > 0) {
        throw new PriceManagementError(
            'Trwałe usuwanie jest dostępne tylko dla pozycji znajdujących się w archiwum',
            400
        );
    }

    const safeDelete = async (sql: string) => {
        try {
            await query(sql, [ids]);
        } catch (error) {
            if (!isUndefinedTableError(error)) {
                throw error;
            }
        }
    };

    // Delete doctor overrides referencing these price catalog entries
    await safeDelete(
        'DELETE FROM price_catalog_doctor_overrides WHERE price_catalog_entry_id = ANY($1)'
    );
    // Delete the price catalog entries themselves
    const deleted = await query(
        'DELETE FROM price_catalog_entries WHERE id = ANY($1) RETURNING id',
        [ids]
    );

    if (deleted.rows.length > 0) {
        invalidateProceduresContent();
    }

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

    const source = await query('SELECT * FROM price_catalog_entries WHERE id = $1', [sourceId]);

    if (source.rows.length === 0) {
        throw new PriceManagementError('Source price entry not found', 404);
    }

    const src = source.rows[0];
    const oldPrice = src.price != null ? Number(src.price) || 0 : 0;
    const oldPriceText = (src.price_text as string | null) ?? null;
    const oldPricingConfig = src.pricing_config;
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
        `INSERT INTO price_catalog_entries (
            name, slug, category, subcategory, description,
            duration, duration_minutes, image_url,
            price, price_text, pricing_config,
            is_active, is_archived, is_price_list_only, display_order,
            created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 1, 0, 1, 0, NOW(), NOW())
        RETURNING id`,
        [
            name,
            slug,
            src.category,
            src.subcategory,
            src.description,
            src.duration,
            src.duration_minutes,
            src.image_url,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
        ]
    );

    const newId = insertResult.rows[0].id as number;

    await recordPriceAuditEntry({
        procedureId: null,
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
        metadata: {
            source_id: sourceId,
            price_multiplier: priceMultiplier,
            price_catalog_entry_id: newId,
        },
    });

    invalidateProceduresContent();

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
        conditions.push(`pc.category = $${paramIndex}`);
        params.push(category);
        paramIndex++;
    }

    if (status === 'active') conditions.push('pc.is_active = 1 AND pc.is_archived = 0');
    else if (status === 'inactive') conditions.push('pc.is_active = 0 AND pc.is_archived = 0');
    else if (status === 'archived') conditions.push('pc.is_archived = 1');

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
        `SELECT 
            pc.id, pc.name, COALESCE(pc.category, 'Inne') as category,
            COALESCE(pc.subcategory, '') as subcategory,
            pc.price, pc.price_text, pc.is_active, pc.is_archived,
            pc.duration_minutes, pc.updated_at,
            COALESCE((SELECT COUNT(*) FROM price_catalog_doctor_overrides dp WHERE dp.price_catalog_entry_id = pc.id), 0) as doctor_overrides
        FROM price_catalog_entries pc
        ${whereClause}
        ORDER BY pc.category ASC, pc.name ASC`,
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
            entry_id: row.id as number,
            name: row.name as string,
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
            last_changed_by: 'System',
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

// ─── Category Management CRUD ─────────────

export type { PriceManagerCategoryOption, PriceManagerProcedureNameOption };

export async function managedListCategories(): Promise<PriceManagerCategoryOption[]> {
    return repoListCategories();
}

export async function managedCreateCategory(name: string): Promise<PriceManagerCategoryOption> {
    return repoCreateCategory(name);
}

export async function managedUpdateCategory(
    id: number,
    name: string
): Promise<PriceManagerCategoryOption> {
    return repoUpdateCategory(id, name);
}

export async function managedDeleteCategory(id: number): Promise<void> {
    return repoDeleteCategory(id);
}

// ─── Procedure Name Management CRUD ─────────────

export async function managedListProcedureNames(): Promise<PriceManagerProcedureNameOption[]> {
    return repoListProcNames();
}

export async function managedCreateProcedureName(
    name: string,
    procedureId: number | null = null
): Promise<PriceManagerProcedureNameOption> {
    return repoCreateProcName(name, procedureId);
}

export async function managedUpdateProcedureName(
    id: number,
    name: string
): Promise<PriceManagerProcedureNameOption> {
    return repoUpdateProcName(id, name);
}

export async function managedDeleteProcedureName(id: number): Promise<void> {
    return repoDeleteProcName(id);
}
