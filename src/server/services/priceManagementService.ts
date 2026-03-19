import { query } from '@/db/drizzle';
import type {
    PriceEntry,
    PriceAdditionalCostItem,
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
    reorderPriceManagerCategories as repoReorderCategories,
    listPriceManagerProcedureNames as repoListProcNames,
    createPriceManagerProcedureName as repoCreateProcName,
    updatePriceManagerProcedureName as repoUpdateProcName,
    deletePriceManagerProcedureName as repoDeleteProcName,
    listPriceManagerAdditionalCostLabels as repoListCostLabels,
    createPriceManagerAdditionalCostLabel as repoCreateCostLabel,
    updatePriceManagerAdditionalCostLabel as repoUpdateCostLabel,
    deletePriceManagerAdditionalCostLabel as repoDeleteCostLabel,
    type PriceManagerCategoryOption,
    type PriceManagerProcedureNameOption,
    type PriceManagerAdditionalCostLabelOption,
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

function normalizeAdditionalFields(value: unknown): Record<string, string> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const entries = Object.entries(value as Record<string, unknown>)
        .map(([key, fieldValue]) => {
            if (typeof fieldValue !== 'string') return null;
            const normalizedKey = key.trim();
            const normalizedValue = fieldValue.trim();
            if (!normalizedKey || !normalizedValue) return null;
            return [normalizedKey, normalizedValue] as const;
        })
        .filter((item): item is readonly [string, string] => item != null);

    if (entries.length === 0) {
        return null;
    }

    return Object.fromEntries(entries);
}

function normalizeAdditionalCosts(value: unknown): PriceAdditionalCostItem[] | null {
    if (!Array.isArray(value)) {
        return null;
    }

    const normalized = value
        .map((item) => {
            if (!item || typeof item !== 'object') {
                return null;
            }

            const record = item as {
                label?: unknown;
                amountMode?: unknown;
                amount?: unknown;
                amountMin?: unknown;
                amountMax?: unknown;
                required?: unknown;
                countsTowardMax?: unknown;
            };
            const label = typeof record.label === 'string' ? record.label.trim() : '';
            const amountMode = record.amountMode === 'range' ? 'range' : 'exact';

            let amount = Number.NaN;
            if (typeof record.amount === 'number') {
                amount = record.amount;
            } else if (typeof record.amount === 'string') {
                amount = Number.parseFloat(record.amount);
            }

            let amountMin = Number.NaN;
            if (typeof record.amountMin === 'number') {
                amountMin = record.amountMin;
            } else if (typeof record.amountMin === 'string') {
                amountMin = Number.parseFloat(record.amountMin);
            }

            let amountMax = Number.NaN;
            if (typeof record.amountMax === 'number') {
                amountMax = record.amountMax;
            } else if (typeof record.amountMax === 'string') {
                amountMax = Number.parseFloat(record.amountMax);
            }

            const isRange =
                amountMode === 'range' || Number.isFinite(amountMin) || Number.isFinite(amountMax);

            if (isRange) {
                if (
                    !label ||
                    !Number.isFinite(amountMin) ||
                    amountMin < 0 ||
                    !Number.isFinite(amountMax) ||
                    amountMax < 0 ||
                    amountMin > amountMax
                ) {
                    return null;
                }

                const required = record.required === true || record.required === 1;
                const countsTowardMax =
                    record.countsTowardMax === true || record.countsTowardMax === 1;

                return {
                    label,
                    amountMode: 'range',
                    amount: Math.round(amountMin * 100) / 100,
                    amountMin: Math.round(amountMin * 100) / 100,
                    amountMax: Math.round(amountMax * 100) / 100,
                    ...(required && { required: true }),
                    ...(countsTowardMax && { countsTowardMax: true }),
                } as PriceAdditionalCostItem;
            }

            if (!label || !Number.isFinite(amount) || amount < 0) {
                return null;
            }

            const required = record.required === true || record.required === 1;
            const countsTowardMax = record.countsTowardMax === true || record.countsTowardMax === 1;

            return {
                label,
                amount: Math.round(amount * 100) / 100,
                ...(required && { required: true }),
                ...(countsTowardMax && { countsTowardMax: true }),
            } as PriceAdditionalCostItem;
        })
        .filter((item): item is PriceAdditionalCostItem => item != null);

    return normalized.length > 0 ? normalized : null;
}

async function replaceEntryAdditionalFields(
    entryId: number,
    fields: Record<string, string> | null
): Promise<void> {
    try {
        await query(
            'DELETE FROM price_catalog_additional_fields WHERE price_catalog_entry_id = $1',
            [entryId]
        );

        if (!fields || Object.keys(fields).length === 0) {
            return;
        }

        const entries = Object.entries(fields);
        for (let index = 0; index < entries.length; index += 1) {
            const [fieldKey, fieldValue] = entries[index];
            await query(
                `INSERT INTO price_catalog_additional_fields (
                    price_catalog_entry_id,
                    field_key,
                    field_value,
                    sort_order,
                    created_at,
                    updated_at
                )
                VALUES ($1, $2, $3, $4, NOW(), NOW())`,
                [entryId, fieldKey, fieldValue, index]
            );
        }
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_catalog_additional_fields')) {
            throw error;
        }
    }
}

async function replaceEntryAdditionalCosts(
    entryId: number,
    costs: PriceAdditionalCostItem[] | null
): Promise<void> {
    try {
        await query(
            'DELETE FROM price_catalog_additional_costs WHERE price_catalog_entry_id = $1',
            [entryId]
        );

        if (!costs || costs.length === 0) {
            return;
        }

        for (let index = 0; index < costs.length; index += 1) {
            const cost = costs[index];
            const required = cost.required === true ? 1 : 0;
            const countsTowardMax = cost.required === true || cost.countsTowardMax === true ? 1 : 0;
            const persistedAmount =
                cost.amountMode === 'range' && typeof cost.amountMin === 'number'
                    ? cost.amountMin
                    : cost.amount;
            const persistedAmountMode =
                cost.amountMode === 'range' ||
                typeof cost.amountMin === 'number' ||
                typeof cost.amountMax === 'number'
                    ? 'range'
                    : 'exact';
            await query(
                `INSERT INTO price_catalog_additional_costs (
                    price_catalog_entry_id,
                    label,
                    amount,
                    amount_mode,
                    amount_min,
                    amount_max,
                    sort_order,
                    required,
                    counts_toward_max,
                    created_at,
                    updated_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())`,
                [
                    entryId,
                    cost.label,
                    persistedAmount,
                    persistedAmountMode,
                    cost.amountMode === 'range' ? (cost.amountMin ?? null) : null,
                    cost.amountMode === 'range' ? (cost.amountMax ?? null) : null,
                    index,
                    required,
                    countsTowardMax,
                ]
            );
        }
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_catalog_additional_costs')) {
            throw error;
        }
    }
}

async function syncEntryAdditionalData(
    entryId: number,
    additionalFields: Record<string, string> | null,
    additionalCosts: PriceAdditionalCostItem[] | null
): Promise<void> {
    await replaceEntryAdditionalFields(entryId, additionalFields);
    await replaceEntryAdditionalCosts(entryId, additionalCosts);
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
            pc.id, pc.procedure_name, pc.name, pc.slug, pc.category, pc.subcategory,
            pc.short_description, pc.description, pc.additional_fields,
            COALESCE(
                CASE WHEN jsonb_typeof(pc.additional_costs) = 'array' AND jsonb_array_length(pc.additional_costs) > 0
                     THEN pc.additional_costs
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
                 WHERE pac.price_catalog_entry_id = pc.id)
            )::jsonb as additional_costs,
            pc.exact_price, pc.price_range_min, pc.price_range_max,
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
        procedure_name: (row.procedure_name as string) ?? null,
        name: row.name as string,
        slug: row.slug as string,
        category: (row.category as string) ?? null,
        subcategory: (row.subcategory as string) ?? null,
        short_description: (row.short_description as string) ?? null,
        description: (row.description as string) ?? null,
        additional_fields: normalizeAdditionalFields(row.additional_fields),
        additional_costs: normalizeAdditionalCosts(row.additional_costs),
        exact_price: row.exact_price != null ? Number(row.exact_price) || 0 : null,
        price_range_min: row.price_range_min != null ? Number(row.price_range_min) || 0 : null,
        price_range_max: row.price_range_max != null ? Number(row.price_range_max) || 0 : null,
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
            COALESCE(AVG(CAST(pc.price AS numeric)), 0) as avg_price,
            MIN(pmco.order_index) as category_order
        FROM price_catalog_entries pc
        LEFT JOIN price_manager_category_options pmco ON LOWER(pmco.name) = LOWER(pc.category)
        WHERE pc.is_archived = 0
        GROUP BY pc.category
        ORDER BY
            CASE WHEN MIN(pmco.order_index) IS NULL THEN 1 ELSE 0 END ASC,
            MIN(pmco.order_index) ASC,
            COALESCE(pc.category, 'Inne') ASC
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
    additionalCostLabels: string[];
}> {
    return listPriceManagerDropdownOptions();
}

// ─── Create standalone price-list entry ─────────────

export async function createPriceEntry(
    input: {
        name: string;
        procedure_name?: string | null;
        slug?: string;
        category?: string | null;
        subcategory?: string | null;
        short_description?: string | null;
        description?: string | null;
        additional_fields?: Record<string, string> | null;
        additional_costs?: PriceAdditionalCostItem[] | null;
        exact_price?: number | null;
        price_range_min?: number | null;
        price_range_max?: number | null;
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

    const normalizedAdditionalFields = normalizeAdditionalFields(input.additional_fields);
    const normalizedAdditionalCosts = normalizeAdditionalCosts(input.additional_costs);

    const result = await query(
        `INSERT INTO price_catalog_entries (
            procedure_name, name, slug, category, subcategory, short_description, description,
            additional_fields, additional_costs, exact_price, price_range_min, price_range_max,
            duration_minutes, price, price_text, pricing_config,
            is_active, is_archived, is_price_list_only, display_order,
            created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, $12, $13, $14, $15, $16, $17, 0, 1, 0, NOW(), NOW())
        RETURNING id`,
        [
            input.procedure_name?.trim() || input.name,
            input.name,
            slug,
            input.category ?? null,
            input.subcategory ?? null,
            input.short_description ?? null,
            input.description ?? null,
            normalizedAdditionalFields ? JSON.stringify(normalizedAdditionalFields) : null,
            normalizedAdditionalCosts ? JSON.stringify(normalizedAdditionalCosts) : null,
            input.exact_price ?? null,
            input.price_range_min ?? null,
            input.price_range_max ?? null,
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

    await syncEntryAdditionalData(newId, normalizedAdditionalFields, normalizedAdditionalCosts);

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
        procedure_name?: string | null;
        name?: string;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        is_active?: boolean;
        category?: string | null;
        subcategory?: string | null;
        short_description?: string | null;
        description?: string | null;
        additional_fields?: Record<string, string> | null;
        additional_costs?: PriceAdditionalCostItem[] | null;
        exact_price?: number | null;
        price_range_min?: number | null;
        price_range_max?: number | null;
    },
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<void> {
    await ensurePriceCatalogReady();

    const current = await query(
        `SELECT id, procedure_name, name, price, price_text, pricing_config, is_active, category,
            subcategory, short_description, description, additional_fields, additional_costs,
            exact_price, price_range_min, price_range_max
         FROM price_catalog_entries
         WHERE id = $1`,
        [entryId]
    );

    if (current.rows.length === 0) {
        throw new PriceManagementError('Price entry not found', 404);
    }

    const oldName = (current.rows[0].name as string) ?? '';
    const oldProcedureName = (current.rows[0].procedure_name as string | null) ?? null;
    const oldPrice = current.rows[0].price != null ? Number(current.rows[0].price) || 0 : null;
    const oldPriceText = current.rows[0].price_text as string | null;
    const oldPricingConfig = current.rows[0].pricing_config;
    const oldIsActive = Number(current.rows[0].is_active) === 1;
    const oldCategory = (current.rows[0].category as string | null) ?? null;
    const oldSubcategory = (current.rows[0].subcategory as string | null) ?? null;
    const oldShortDescription = (current.rows[0].short_description as string | null) ?? null;
    const oldDescription = (current.rows[0].description as string | null) ?? null;
    const oldAdditionalFields = normalizeAdditionalFields(current.rows[0].additional_fields);
    const oldAdditionalCosts = normalizeAdditionalCosts(current.rows[0].additional_costs);
    const oldExactPrice =
        current.rows[0].exact_price != null ? Number(current.rows[0].exact_price) || 0 : null;
    const oldPriceRangeMin =
        current.rows[0].price_range_min != null
            ? Number(current.rows[0].price_range_min) || 0
            : null;
    const oldPriceRangeMax =
        current.rows[0].price_range_max != null
            ? Number(current.rows[0].price_range_max) || 0
            : null;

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
    const nextProcedureName =
        updates.procedure_name !== undefined
            ? updates.procedure_name?.trim() || null
            : oldProcedureName;
    const nextIsActive = updates.is_active === undefined ? oldIsActive : updates.is_active;
    const nextCategory =
        updates.category !== undefined ? updates.category?.trim() || null : oldCategory;
    const nextSubcategory =
        updates.subcategory !== undefined ? updates.subcategory?.trim() || null : oldSubcategory;
    const nextShortDescription =
        updates.short_description !== undefined
            ? updates.short_description?.trim() || null
            : oldShortDescription;
    const nextDescription =
        updates.description !== undefined ? updates.description?.trim() || null : oldDescription;
    const nextAdditionalFields =
        updates.additional_fields !== undefined ? updates.additional_fields : oldAdditionalFields;
    const nextAdditionalCosts =
        updates.additional_costs !== undefined ? updates.additional_costs : oldAdditionalCosts;
    const nextExactPrice = updates.exact_price !== undefined ? updates.exact_price : oldExactPrice;
    const nextPriceRangeMin =
        updates.price_range_min !== undefined ? updates.price_range_min : oldPriceRangeMin;
    const nextPriceRangeMax =
        updates.price_range_max !== undefined ? updates.price_range_max : oldPriceRangeMax;
    const nameChanged = nextName !== oldName;
    const procedureNameChanged = nextProcedureName !== oldProcedureName;
    const pricingChanged =
        nextPricing.price !== (oldPrice ?? 0) ||
        nextPricing.priceText !== oldPriceText ||
        !areJsonValuesEqual(nextPricing.pricingConfig ?? null, oldPricingConfig ?? null);
    const visibilityChanged = nextIsActive !== oldIsActive;
    const categoryChanged = nextCategory !== oldCategory;
    const detailFieldsChanged =
        nextSubcategory !== oldSubcategory ||
        nextShortDescription !== oldShortDescription ||
        nextDescription !== oldDescription ||
        !areJsonValuesEqual(nextAdditionalFields ?? null, oldAdditionalFields ?? null) ||
        !areJsonValuesEqual(nextAdditionalCosts ?? null, oldAdditionalCosts ?? null) ||
        nextExactPrice !== oldExactPrice ||
        nextPriceRangeMin !== oldPriceRangeMin ||
        nextPriceRangeMax !== oldPriceRangeMax;

    if (
        !nameChanged &&
        !procedureNameChanged &&
        !pricingChanged &&
        !visibilityChanged &&
        !categoryChanged &&
        !detailFieldsChanged
    ) {
        return;
    }

    await query(
        `UPDATE price_catalog_entries
         SET procedure_name = $1,
             name = $2,
             price = $3,
             price_text = $4,
             pricing_config = $5,
             is_active = $6,
             category = $7,
             subcategory = $8,
             short_description = $9,
             description = $10,
             additional_fields = $11,
             additional_costs = $12,
             exact_price = $13,
             price_range_min = $14,
             price_range_max = $15,
             updated_at = NOW()
         WHERE id = $16`,
        [
            nextProcedureName,
            nextName,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
            nextIsActive ? 1 : 0,
            nextCategory,
            nextSubcategory,
            nextShortDescription,
            nextDescription,
            nextAdditionalFields ? JSON.stringify(nextAdditionalFields) : null,
            nextAdditionalCosts ? JSON.stringify(nextAdditionalCosts) : null,
            nextExactPrice,
            nextPriceRangeMin,
            nextPriceRangeMax,
            entryId,
        ]
    );

    await syncEntryAdditionalData(entryId, nextAdditionalFields, nextAdditionalCosts);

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
            ...(detailFieldsChanged
                ? {
                      detail_fields_changed: true,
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
    const normalizedSourceAdditionalFields = normalizeAdditionalFields(src.additional_fields);
    const normalizedSourceAdditionalCosts = normalizeAdditionalCosts(src.additional_costs);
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
            procedure_name, name, slug, category, subcategory, short_description, description,
            additional_fields, additional_costs, exact_price, price_range_min, price_range_max,
            duration, duration_minutes, image_url,
            price, price_text, pricing_config,
            is_active, is_archived, is_price_list_only, display_order,
            created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, $12, $13, $14, $15, $16, $17, $18, 1, 0, 1, 0, NOW(), NOW())
        RETURNING id`,
        [
            (src.procedure_name as string | null) ?? src.name,
            name,
            slug,
            src.category,
            src.subcategory,
            src.short_description,
            src.description,
            normalizedSourceAdditionalFields
                ? JSON.stringify(normalizedSourceAdditionalFields)
                : null,
            normalizedSourceAdditionalCosts
                ? JSON.stringify(normalizedSourceAdditionalCosts)
                : null,
            src.exact_price,
            src.price_range_min,
            src.price_range_max,
            src.duration,
            src.duration_minutes,
            src.image_url,
            nextPricing.price,
            nextPricing.priceText,
            nextPricing.pricingConfig ? JSON.stringify(nextPricing.pricingConfig) : null,
        ]
    );

    const newId = insertResult.rows[0].id as number;

    await syncEntryAdditionalData(
        newId,
        normalizedSourceAdditionalFields,
        normalizedSourceAdditionalCosts
    );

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

function toManagedOptionError(error: unknown): PriceManagementError {
    if (error instanceof PriceManagementError) {
        return error;
    }

    const message = error instanceof Error ? error.message : 'Failed to manage price metadata';

    if (/already exists|duplicate/i.test(message)) {
        return new PriceManagementError(message, 409);
    }

    if (/not found/i.test(message)) {
        return new PriceManagementError(message, 404);
    }

    if (/required|invalid/i.test(message)) {
        return new PriceManagementError(message, 400);
    }

    return new PriceManagementError(message, 500);
}

async function withManagedOptionError<T>(operation: () => Promise<T>): Promise<T> {
    try {
        return await operation();
    } catch (error) {
        throw toManagedOptionError(error);
    }
}

// ─── Category Management CRUD ─────────────

export type { PriceManagerCategoryOption, PriceManagerProcedureNameOption };

export async function managedListCategories(): Promise<PriceManagerCategoryOption[]> {
    return withManagedOptionError(() => repoListCategories());
}

export async function managedCreateCategory(name: string): Promise<PriceManagerCategoryOption> {
    return withManagedOptionError(() => repoCreateCategory(name));
}

export async function managedUpdateCategory(
    id: number,
    name: string
): Promise<PriceManagerCategoryOption> {
    return withManagedOptionError(() => repoUpdateCategory(id, name));
}

export async function managedDeleteCategory(id: number): Promise<void> {
    return withManagedOptionError(() => repoDeleteCategory(id));
}

export async function managedReorderCategories(
    ids: number[]
): Promise<PriceManagerCategoryOption[]> {
    return withManagedOptionError(() => repoReorderCategories(ids));
}

// ─── Procedure Name Management CRUD ─────────────

export async function managedListProcedureNames(): Promise<PriceManagerProcedureNameOption[]> {
    return withManagedOptionError(() => repoListProcNames());
}

export async function managedCreateProcedureName(
    name: string,
    procedureId: number | null = null
): Promise<PriceManagerProcedureNameOption> {
    return withManagedOptionError(() => repoCreateProcName(name, procedureId));
}

export async function managedUpdateProcedureName(
    id: number,
    name: string
): Promise<PriceManagerProcedureNameOption> {
    return withManagedOptionError(() => repoUpdateProcName(id, name));
}

export async function managedDeleteProcedureName(id: number): Promise<void> {
    return withManagedOptionError(() => repoDeleteProcName(id));
}

// ─── Additional Cost Label Management CRUD ─────────────

export type { PriceManagerAdditionalCostLabelOption };

export async function managedListAdditionalCostLabels(): Promise<
    PriceManagerAdditionalCostLabelOption[]
> {
    return withManagedOptionError(() => repoListCostLabels());
}

export async function managedCreateAdditionalCostLabel(
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    return withManagedOptionError(() => repoCreateCostLabel(name));
}

export async function managedUpdateAdditionalCostLabel(
    id: number,
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    return withManagedOptionError(() => repoUpdateCostLabel(id, name));
}

export async function managedDeleteAdditionalCostLabel(id: number): Promise<void> {
    return withManagedOptionError(() => repoDeleteCostLabel(id));
}
