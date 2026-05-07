import { db } from '@/db/drizzle';
import {
    priceCatalogEntries,
    priceCatalogAdditionalFields,
    priceCatalogAdditionalCosts,
    priceCatalogDoctorOverrides,
    priceAuditLog,
    procedureCategories,
    procedures,
    staffProcedures,
    staff,
} from '@/db/schema';
import { and, asc, desc, eq, gte, inArray, lte, ne, or, sql } from 'drizzle-orm';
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
import {
    resolveCategoryId,
    syncPriceCatalogToTriangle,
} from '@/server/services/triangleSyncService';
import type { JwtPayload } from '@/server/services/authService';
import { generateSeoSlug } from '@/lib/procedureSeo';
import {
    assertSchemaReady,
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
    listPriceManagerSubcategories as repoListSubcategories,
    createPriceManagerSubcategory as repoCreateSubcategory,
    updatePriceManagerSubcategory as repoUpdateSubcategory,
    deletePriceManagerSubcategory as repoDeleteSubcategory,
    reorderPriceManagerSubcategories as repoReorderSubcategories,
    upsertPriceManagerProcedureNameOption,
    removePriceManagerProcedureNameOptionsByProcedureIds,
    type PriceManagerCategoryOption,
    type DeletedPriceManagerProcedureNameOption,
    type PriceManagerProcedureNameOption,
    type PriceManagerAdditionalCostLabelOption,
    type PriceManagerSubcategoryOption,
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

const PRICE_INCLUDES_FIELD_KEYS = new Set(['price_includes', 'priceIncludes']);

function normalizeAdditionalFields(value: unknown): Record<string, string> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const result: Record<string, string> = {};

    for (const [key, fieldValue] of Object.entries(value as Record<string, unknown>)) {
        if (typeof fieldValue !== 'string') continue;
        const normalizedKey = key.trim();
        const normalizedValue = fieldValue.trim();
        if (!normalizedKey || !normalizedValue) continue;
        const canonicalKey = PRICE_INCLUDES_FIELD_KEYS.has(normalizedKey)
            ? 'price_includes'
            : normalizedKey;
        result[canonicalKey] = normalizedValue;
    }

    if (Object.keys(result).length === 0) {
        return null;
    }

    return result;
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

type LinkedProcedureRecord = {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    description: string | null;
    duration_minutes: number | null;
};

async function resolveLinkedProcedure(
    procedureId: number | null | undefined,
    excludeEntryId?: number
): Promise<LinkedProcedureRecord | null> {
    if (typeof procedureId !== 'number' || !Number.isInteger(procedureId) || procedureId <= 0) {
        return null;
    }

    const normalizedProcedureId = procedureId;

    const procedureRows = await db
        .select({
            id: procedures.id,
            name: procedures.name,
            slug: procedures.slug,
            category: procedures.category,
            subcategory: procedures.subcategory,
            description: procedures.description,
            duration_minutes: procedures.durationMinutes,
        })
        .from(procedures)
        .where(and(eq(procedures.id, normalizedProcedureId), eq(procedures.isArchived, 0)))
        .limit(1);

    const procedure = procedureRows[0] ?? null;
    if (!procedure) {
        throw new PriceManagementError('Linked procedure not found', 404);
    }

    const duplicateRows = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(
            excludeEntryId != null
                ? and(
                      eq(priceCatalogEntries.procedureId, normalizedProcedureId),
                      eq(priceCatalogEntries.isArchived, 0),
                      ne(priceCatalogEntries.id, excludeEntryId)
                  )
                : and(
                      eq(priceCatalogEntries.procedureId, normalizedProcedureId),
                      eq(priceCatalogEntries.isArchived, 0)
                  )
        )
        .limit(1);

    if (duplicateRows.length > 0) {
        throw new PriceManagementError(
            'Selected procedure is already linked to another price list entry',
            409
        );
    }

    return procedure;
}

async function replaceEntryAdditionalFields(
    entryId: number,
    fields: Record<string, string> | null
): Promise<void> {
    try {
        await db
            .delete(priceCatalogAdditionalFields)
            .where(eq(priceCatalogAdditionalFields.priceCatalogEntryId, entryId));

        if (!fields || Object.keys(fields).length === 0) {
            return;
        }

        const entries = Object.entries(fields);
        await db.insert(priceCatalogAdditionalFields).values(
            entries.map(([fieldKey, fieldValue], index) => ({
                priceCatalogEntryId: entryId,
                fieldKey,
                fieldValue,
                sortOrder: index,
            }))
        );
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
        await db
            .delete(priceCatalogAdditionalCosts)
            .where(eq(priceCatalogAdditionalCosts.priceCatalogEntryId, entryId));

        if (!costs || costs.length === 0) {
            return;
        }

        const values = [];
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
            values.push({
                priceCatalogEntryId: entryId,
                label: cost.label,
                amount: String(persistedAmount),
                amountMode: persistedAmountMode,
                amountMin:
                    cost.amountMode === 'range' && cost.amountMin != null
                        ? String(cost.amountMin)
                        : null,
                amountMax:
                    cost.amountMode === 'range' && cost.amountMax != null
                        ? String(cost.amountMax)
                        : null,
                sortOrder: index,
                required,
                countsTowardMax,
            });
        }

        await db.insert(priceCatalogAdditionalCosts).values(values);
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

type PriceCatalogBaseRow = {
    id: number;
    procedure_id: number | null;
    procedure_name: string | null;
    name: string;
    slug: string | null;
    category: string | null;
    subcategory: string | null;
    subcategory_id: number | null;
    short_description: string | null;
    description: string | null;
    additional_fields: unknown;
    additional_costs: unknown;
    exact_price: string | null;
    price_range_min: string | null;
    price_range_max: string | null;
    price: string | null;
    price_text: string | null;
    pricing_config: unknown;
    duration_minutes: number | null;
    image_url: string | null;
    is_active: number;
    is_price_list_only: number;
    display_order: number | null;
    created_at: Date;
    updated_at: Date;
};

function toComparableNumber(value: string | number | null | undefined) {
    if (typeof value === 'number') {
        return value;
    }

    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    return 0;
}

function compareNullableText(left: string | null, right: string | null) {
    return (left ?? '').localeCompare(right ?? '', 'pl', { sensitivity: 'base' });
}

function normalizeManagedOrderKey(value: string | null | undefined) {
    return value?.trim().toLocaleLowerCase('pl-PL') ?? '';
}

function compareManagedOrder(
    left: string | null | undefined,
    right: string | null | undefined,
    orderMap: ReadonlyMap<string, number>,
    options?: { emptyLast?: boolean }
) {
    const leftTrimmed = left?.trim() ?? '';
    const rightTrimmed = right?.trim() ?? '';

    const leftEmpty = leftTrimmed.length === 0;
    const rightEmpty = rightTrimmed.length === 0;
    if (options?.emptyLast && leftEmpty !== rightEmpty) {
        return leftEmpty ? 1 : -1;
    }

    const leftOrder = orderMap.get(normalizeManagedOrderKey(leftTrimmed));
    const rightOrder = orderMap.get(normalizeManagedOrderKey(rightTrimmed));

    if (leftOrder != null || rightOrder != null) {
        if (leftOrder == null) return 1;
        if (rightOrder == null) return -1;
        if (leftOrder !== rightOrder) {
            return leftOrder - rightOrder;
        }
    }

    return leftTrimmed.localeCompare(rightTrimmed, 'pl', { sensitivity: 'base' });
}

async function loadAdditionalFieldsMap(entryIds: number[]) {
    const fieldMap = new Map<number, Record<string, string>>();

    if (entryIds.length === 0) {
        return fieldMap;
    }

    try {
        const rows = await db
            .select({
                price_catalog_entry_id: priceCatalogAdditionalFields.priceCatalogEntryId,
                field_key: priceCatalogAdditionalFields.fieldKey,
                field_value: priceCatalogAdditionalFields.fieldValue,
            })
            .from(priceCatalogAdditionalFields)
            .where(inArray(priceCatalogAdditionalFields.priceCatalogEntryId, entryIds))
            .orderBy(
                asc(priceCatalogAdditionalFields.sortOrder),
                asc(priceCatalogAdditionalFields.id)
            );

        for (const row of rows) {
            const current = fieldMap.get(row.price_catalog_entry_id) ?? {};
            current[row.field_key] = row.field_value;
            fieldMap.set(row.price_catalog_entry_id, current);
        }
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_catalog_additional_fields')) {
            throw error;
        }
    }

    return fieldMap;
}

async function loadAdditionalCostsMap(entryIds: number[]) {
    const costMap = new Map<number, PriceAdditionalCostItem[]>();

    if (entryIds.length === 0) {
        return costMap;
    }

    try {
        const rows = await db
            .select({
                price_catalog_entry_id: priceCatalogAdditionalCosts.priceCatalogEntryId,
                label: priceCatalogAdditionalCosts.label,
                amount: priceCatalogAdditionalCosts.amount,
                amount_mode: priceCatalogAdditionalCosts.amountMode,
                amount_min: priceCatalogAdditionalCosts.amountMin,
                amount_max: priceCatalogAdditionalCosts.amountMax,
                required: priceCatalogAdditionalCosts.required,
                counts_toward_max: priceCatalogAdditionalCosts.countsTowardMax,
            })
            .from(priceCatalogAdditionalCosts)
            .where(inArray(priceCatalogAdditionalCosts.priceCatalogEntryId, entryIds))
            .orderBy(
                asc(priceCatalogAdditionalCosts.sortOrder),
                asc(priceCatalogAdditionalCosts.id)
            );

        for (const row of rows) {
            const current = costMap.get(row.price_catalog_entry_id) ?? [];
            current.push({
                label: row.label,
                amount: toComparableNumber(row.amount),
                amountMode: row.amount_mode === 'range' ? 'range' : 'exact',
                amountMin: row.amount_min != null ? toComparableNumber(row.amount_min) : undefined,
                amountMax: row.amount_max != null ? toComparableNumber(row.amount_max) : undefined,
                ...(row.required === 1 ? { required: true } : {}),
                ...(row.counts_toward_max === 1 ? { countsTowardMax: true } : {}),
            });
            costMap.set(row.price_catalog_entry_id, current);
        }
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_catalog_additional_costs')) {
            throw error;
        }
    }

    return costMap;
}

async function loadAssignedStaffIdsMap(procedureIds: number[]) {
    const staffMap = new Map<number, number[]>();

    if (procedureIds.length === 0) {
        return staffMap;
    }

    const rows = await db
        .select({
            procedure_id: staffProcedures.procedureId,
            staff_id: staffProcedures.staffId,
        })
        .from(staffProcedures)
        .where(inArray(staffProcedures.procedureId, procedureIds))
        .orderBy(asc(staffProcedures.staffId));

    for (const row of rows) {
        const current = staffMap.get(row.procedure_id) ?? [];
        current.push(row.staff_id);
        staffMap.set(row.procedure_id, current);
    }

    return staffMap;
}

async function loadDoctorOverrideCountMap(entryIds: number[]) {
    const countMap = new Map<number, number>();

    if (entryIds.length === 0) {
        return countMap;
    }

    const rows = await db
        .select({
            price_catalog_entry_id: priceCatalogDoctorOverrides.priceCatalogEntryId,
            count: sql<number>`COUNT(*)`.as('count'),
        })
        .from(priceCatalogDoctorOverrides)
        .where(inArray(priceCatalogDoctorOverrides.priceCatalogEntryId, entryIds))
        .groupBy(priceCatalogDoctorOverrides.priceCatalogEntryId);

    for (const row of rows) {
        countMap.set(row.price_catalog_entry_id, Number(row.count) || 0);
    }

    return countMap;
}

async function enrichPriceEntries(rows: PriceCatalogBaseRow[]): Promise<PriceEntry[]> {
    const entryIds = rows.map((row) => row.id);
    const procedureIds = rows
        .map((row) => row.procedure_id)
        .filter((value): value is number => typeof value === 'number');

    const [additionalFieldsMap, additionalCostsMap, assignedStaffIdsMap, doctorOverrideCountMap] =
        await Promise.all([
            loadAdditionalFieldsMap(entryIds),
            loadAdditionalCostsMap(entryIds),
            loadAssignedStaffIdsMap(procedureIds),
            loadDoctorOverrideCountMap(entryIds),
        ]);

    return rows.map((row) => ({
        id: row.id,
        procedure_id: row.procedure_id,
        procedure_name: row.procedure_name,
        name: row.name,
        slug: row.slug ?? generateSeoSlug(row.name),
        category: row.category,
        subcategory: row.subcategory,
        subcategory_id: row.subcategory_id,
        short_description: row.short_description,
        description: row.description,
        additional_fields:
            normalizeAdditionalFields(row.additional_fields) ??
            additionalFieldsMap.get(row.id) ??
            null,
        additional_costs:
            normalizeAdditionalCosts(row.additional_costs) ??
            additionalCostsMap.get(row.id) ??
            null,
        exact_price: row.exact_price != null ? toComparableNumber(row.exact_price) : null,
        price_range_min:
            row.price_range_min != null ? toComparableNumber(row.price_range_min) : null,
        price_range_max:
            row.price_range_max != null ? toComparableNumber(row.price_range_max) : null,
        price: toComparableNumber(row.price),
        price_text: row.price_text,
        pricing_config: row.pricing_config as PriceEntry['pricing_config'],
        duration_minutes: row.duration_minutes ?? 0,
        image_url: row.image_url,
        is_active: row.is_active === 1,
        is_price_list_only: row.is_price_list_only === 1,
        is_featured: false,
        service_id: null,
        service_name: null,
        display_order: row.display_order ?? 0,
        assigned_staff_count:
            row.procedure_id != null ? (assignedStaffIdsMap.get(row.procedure_id)?.length ?? 0) : 0,
        assigned_staff_ids:
            row.procedure_id != null ? (assignedStaffIdsMap.get(row.procedure_id) ?? []) : [],
        doctor_override_count: doctorOverrideCountMap.get(row.id) ?? 0,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));
}

// ─── Price Entries ─────────────

export async function listPriceEntries(
    filters: PriceEntryFiltersInput
): Promise<PaginatedResponse<PriceEntry>> {
    await assertSchemaReady();

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;
    const sortBy = filters.sortBy ?? 'display_order';
    const sortOrder = filters.sortOrder ?? 'asc';

    const conditions = [eq(priceCatalogEntries.isArchived, 0)];

    if (filters.search) {
        const pattern = `%${filters.search.toLowerCase()}%`;
        conditions.push(
            sql`(
                LOWER(${priceCatalogEntries.name}) LIKE ${pattern}
                OR LOWER(COALESCE(${priceCatalogEntries.description}, '')) LIKE ${pattern}
                OR LOWER(COALESCE(${priceCatalogEntries.category}, '')) LIKE ${pattern}
            )`
        );
    }

    if (filters.category) {
        conditions.push(eq(priceCatalogEntries.category, filters.category));
    }

    if (filters.status === 'active') {
        conditions.push(eq(priceCatalogEntries.isActive, 1));
    } else if (filters.status === 'inactive') {
        conditions.push(eq(priceCatalogEntries.isActive, 0));
    }

    if (filters.minPrice != null) {
        conditions.push(
            sql`COALESCE(${priceCatalogEntries.price}::numeric, 0) >= ${String(filters.minPrice)}::numeric`
        );
    }

    if (filters.maxPrice != null) {
        conditions.push(
            sql`COALESCE(${priceCatalogEntries.price}::numeric, 0) <= ${String(filters.maxPrice)}::numeric`
        );
    }

    const rows = await db
        .select({
            id: priceCatalogEntries.id,
            procedure_id: priceCatalogEntries.procedureId,
            procedure_name: priceCatalogEntries.procedureName,
            name: priceCatalogEntries.name,
            slug: priceCatalogEntries.slug,
            category: priceCatalogEntries.category,
            subcategory: priceCatalogEntries.subcategory,
            subcategory_id: priceCatalogEntries.subcategoryId,
            short_description: priceCatalogEntries.shortDescription,
            description: priceCatalogEntries.description,
            additional_fields: priceCatalogEntries.additionalFields,
            additional_costs: priceCatalogEntries.additionalCosts,
            exact_price: priceCatalogEntries.exactPrice,
            price_range_min: priceCatalogEntries.priceRangeMin,
            price_range_max: priceCatalogEntries.priceRangeMax,
            price: priceCatalogEntries.price,
            price_text: priceCatalogEntries.priceText,
            pricing_config: priceCatalogEntries.pricingConfig,
            duration_minutes: priceCatalogEntries.durationMinutes,
            image_url: priceCatalogEntries.imageUrl,
            is_active: priceCatalogEntries.isActive,
            is_price_list_only: priceCatalogEntries.isPriceListOnly,
            display_order: priceCatalogEntries.displayOrder,
            created_at: priceCatalogEntries.createdAt,
            updated_at: priceCatalogEntries.updatedAt,
        })
        .from(priceCatalogEntries)
        .where(and(...conditions));

    const [data, managedCategories, managedSubcategories] = await Promise.all([
        enrichPriceEntries(rows),
        repoListCategories(),
        repoListSubcategories(),
    ]);

    const categoryOrderMap = new Map(
        managedCategories.map((category) => [
            normalizeManagedOrderKey(category.name),
            category.order_index,
        ])
    );
    const subcategoryOrderMap = new Map(
        managedSubcategories.map((subcategory) => [
            normalizeManagedOrderKey(subcategory.name),
            subcategory.order_index,
        ])
    );

    data.sort((left, right) => {
        const direction = sortOrder === 'desc' ? -1 : 1;

        switch (sortBy) {
            case 'price':
                return (left.price - right.price) * direction;
            case 'category': {
                const categoryCompare = compareNullableText(left.category, right.category);
                if (categoryCompare !== 0) {
                    return categoryCompare * direction;
                }
                const subcategoryCompare = compareNullableText(left.subcategory, right.subcategory);
                if (subcategoryCompare !== 0) {
                    return subcategoryCompare * direction;
                }
                return (
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' }) * direction
                );
            }
            case 'updated_at':
                return (
                    (new Date(left.updated_at).getTime() - new Date(right.updated_at).getTime()) *
                    direction
                );
            case 'display_order': {
                const categoryCompare = compareManagedOrder(
                    left.category,
                    right.category,
                    categoryOrderMap,
                    { emptyLast: true }
                );
                if (categoryCompare !== 0) {
                    return categoryCompare;
                }

                const subcategoryCompare = compareManagedOrder(
                    left.subcategory,
                    right.subcategory,
                    subcategoryOrderMap,
                    { emptyLast: true }
                );
                if (subcategoryCompare !== 0) {
                    return subcategoryCompare;
                }

                const leftOrder = left.display_order ?? 0;
                const rightOrder = right.display_order ?? 0;
                if (leftOrder !== rightOrder) {
                    return (leftOrder - rightOrder) * direction;
                }

                return left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' });
            }
            case 'created_at':
                return (
                    (new Date(left.created_at).getTime() - new Date(right.created_at).getTime()) *
                    direction
                );
            case 'name':
            default:
                return (
                    left.name.localeCompare(right.name, 'pl', { sensitivity: 'base' }) * direction
                );
        }
    });

    const total = data.length;
    const offset = (page - 1) * limit;
    const pagedData = data.slice(offset, offset + limit);

    return {
        data: pagedData,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}

async function getNextDisplayOrderForCategory(
    category: string | null | undefined
): Promise<number> {
    const normalizedCategory = category?.trim();

    if (!normalizedCategory) {
        const [row] = await db
            .select({
                next_order:
                    sql<number>`COALESCE(MAX(${priceCatalogEntries.displayOrder}), -1) + 1`.as(
                        'next_order'
                    ),
            })
            .from(priceCatalogEntries)
            .where(eq(priceCatalogEntries.isArchived, 0));

        return Number(row?.next_order ?? 0);
    }

    const [row] = await db
        .select({
            next_order: sql<number>`COALESCE(MAX(${priceCatalogEntries.displayOrder}), -1) + 1`.as(
                'next_order'
            ),
        })
        .from(priceCatalogEntries)
        .where(
            and(
                eq(priceCatalogEntries.isArchived, 0),
                sql`LOWER(COALESCE(${priceCatalogEntries.category}, '')) = LOWER(${normalizedCategory})`
            )
        );

    return Number(row?.next_order ?? 0);
}

export async function managedReorderCategoryEntries(
    category: string,
    ids: number[],
    subcategory?: string | null
): Promise<void> {
    await assertSchemaReady();

    const normalizedCategory = category.trim();
    if (!normalizedCategory) {
        throw new PriceManagementError('Category is required', 400);
    }

    const normalizedIds = ids.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0 || normalizedIds.length !== ids.length) {
        throw new PriceManagementError('Invalid entry order payload', 400);
    }

    const uniqueIds = new Set(normalizedIds);
    if (uniqueIds.size !== normalizedIds.length) {
        throw new PriceManagementError('Entry order contains duplicates', 400);
    }

    const normalizedCategoryLower = normalizedCategory.toLocaleLowerCase('pl-PL');
    const isFallbackUncategorizedCategory = normalizedCategoryLower === 'inne';
    const normalizedSubcategory = subcategory?.trim() ?? null;
    const hasSubcategoryScope = subcategory !== undefined;

    const categoryRows = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(
            and(
                eq(priceCatalogEntries.isArchived, 0),
                isFallbackUncategorizedCategory
                    ? sql`TRIM(COALESCE(${priceCatalogEntries.category}, '')) = '' OR LOWER(TRIM(COALESCE(${priceCatalogEntries.category}, ''))) = 'inne'`
                    : sql`LOWER(TRIM(COALESCE(${priceCatalogEntries.category}, ''))) = LOWER(${normalizedCategory})`,
                hasSubcategoryScope
                    ? sql`LOWER(TRIM(COALESCE(${priceCatalogEntries.subcategory}, ''))) = LOWER(${normalizedSubcategory})`
                    : sql`TRIM(COALESCE(${priceCatalogEntries.subcategory}, '')) = ''`
            )
        );

    const categoryIds = categoryRows.map((row) => row.id);
    if (categoryIds.length !== normalizedIds.length) {
        throw new PriceManagementError('Entry order does not match category entries', 400);
    }

    const categorySet = new Set(categoryIds);
    if (!normalizedIds.every((id) => categorySet.has(id))) {
        throw new PriceManagementError('Entry order contains unknown ids', 400);
    }

    await db.transaction(async (trx) => {
        for (let index = 0; index < normalizedIds.length; index += 1) {
            await trx
                .update(priceCatalogEntries)
                .set({ displayOrder: index, updatedAt: new Date() })
                .where(eq(priceCatalogEntries.id, normalizedIds[index]));
        }
    });

    invalidateProceduresContent();
}

// ─── Dashboard Stats ─────────────

export async function getPriceManagerStats(): Promise<PriceManagerStats> {
    await assertSchemaReady();

    const [entries, overrideRows] = await Promise.all([
        db
            .select({
                category: priceCatalogEntries.category,
                price: priceCatalogEntries.price,
                is_active: priceCatalogEntries.isActive,
            })
            .from(priceCatalogEntries)
            .where(eq(priceCatalogEntries.isArchived, 0)),
        db.select({ count: sql<number>`COUNT(*)`.as('count') }).from(priceCatalogDoctorOverrides),
    ]);

    let recentChangesCount = 0;
    try {
        const [recentRow] = await db
            .select({ count: sql<number>`COUNT(*)`.as('count') })
            .from(priceAuditLog)
            .where(gte(priceAuditLog.createdAt, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
        recentChangesCount = Number(recentRow?.count) || 0;
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_audit_log')) {
            throw error;
        }
    }

    const activeEntries = entries.filter((entry) => entry.is_active === 1);
    const activePrices = activeEntries
        .map((entry) => toComparableNumber(entry.price))
        .filter((value) => value > 0);
    const categorySet = new Set(
        entries
            .map((entry) => entry.category?.trim())
            .filter((value): value is string => Boolean(value))
    );

    const averagePrice =
        activeEntries.length > 0
            ? activeEntries.reduce((sum, entry) => sum + toComparableNumber(entry.price), 0) /
              activeEntries.length
            : 0;

    return {
        total_entries: entries.length,
        active_entries: activeEntries.length,
        categories_count: categorySet.size,
        average_price: Math.round(averagePrice * 100) / 100,
        min_price: activePrices.length > 0 ? Math.min(...activePrices) : 0,
        max_price: activePrices.length > 0 ? Math.max(...activePrices) : 0,
        doctor_overrides_count: Number(overrideRows[0]?.count) || 0,
        recent_changes_count: recentChangesCount,
    };
}

// ─── Categories ─────────────

export async function listPriceCategories(): Promise<
    { category: string; count: number; avgPrice: number }[]
> {
    await assertSchemaReady();

    const [entries, managedCategories, dbProcedureCategories] = await Promise.all([
        db
            .select({ category: priceCatalogEntries.category, price: priceCatalogEntries.price })
            .from(priceCatalogEntries)
            .where(eq(priceCatalogEntries.isArchived, 0)),
        repoListCategories(),
        db
            .select({
                name: procedureCategories.name,
                order_index: procedureCategories.orderIndex,
            })
            .from(procedureCategories)
            .where(eq(procedureCategories.isActive, 1))
            .orderBy(asc(procedureCategories.orderIndex)),
    ]);

    const orderMap = new Map(
        managedCategories.map((category) => [
            category.name.trim().toLowerCase(),
            category.order_index,
        ])
    );
    for (const dbCat of dbProcedureCategories) {
        const key = dbCat.name.trim().toLowerCase();
        if (!orderMap.has(key)) {
            orderMap.set(key, dbCat.order_index);
        }
    }

    const grouped = new Map<string, { count: number; totalPrice: number }>();

    for (const entry of entries) {
        const key = entry.category?.trim() || 'Inne';
        const current = grouped.get(key) ?? { count: 0, totalPrice: 0 };
        current.count += 1;
        current.totalPrice += toComparableNumber(entry.price);
        grouped.set(key, current);
    }

    return [...grouped.entries()]
        .map(([category, value]) => ({
            category,
            count: value.count,
            avgPrice: Math.round((value.totalPrice / value.count) * 100) / 100,
            order: orderMap.get(category.trim().toLowerCase()) ?? Number.MAX_SAFE_INTEGER,
        }))
        .sort((left, right) => {
            if (left.order !== right.order) {
                return left.order - right.order;
            }
            return left.category.localeCompare(right.category, 'pl', { sensitivity: 'base' });
        })
        .map(({ order: _order, ...category }) => category);
}

export async function listPriceDropdownOptions(): Promise<{
    categories: string[];
    procedureNames: string[];
    procedureOptions: Array<{
        id: number;
        name: string;
        slug: string;
        category: string | null;
        subcategory: string | null;
        duration_minutes: number | null;
        is_active: boolean;
    }>;
    additionalCostLabels: string[];
    subcategories: Array<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        order_index: number;
        is_visible: boolean;
    }>;
}> {
    return listPriceManagerDropdownOptions();
}

// ─── Create standalone price-list entry ─────────────

export async function createPriceEntry(
    input: {
        name: string;
        procedure_id?: number | null;
        procedure_name?: string | null;
        slug?: string;
        category?: string | null;
        subcategory?: string | null;
        subcategory_id?: number | null;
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
    await assertSchemaReady();

    const linkedProcedure = await resolveLinkedProcedure(input.procedure_id);
    const resolvedName = input.name.trim() || linkedProcedure?.name || input.name;
    const resolvedProcedureName =
        linkedProcedure?.name ?? input.procedure_name?.trim() ?? resolvedName;
    const resolvedCategory = input.category ?? linkedProcedure?.category ?? null;
    const resolvedSubcategory = input.subcategory ?? linkedProcedure?.subcategory ?? null;
    const resolvedSubcategoryId = input.subcategory_id ?? null;
    const resolvedDescription = input.description ?? linkedProcedure?.description ?? null;
    const resolvedDurationMinutes =
        input.duration_minutes ?? linkedProcedure?.duration_minutes ?? 60;
    const slug = input.slug || linkedProcedure?.slug || generateSeoSlug(resolvedName);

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

    const [result] = await db
        .insert(priceCatalogEntries)
        .values({
            procedureId: linkedProcedure?.id ?? null,
            procedureName: resolvedProcedureName,
            name: resolvedName,
            slug,
            category: resolvedCategory,
            subcategory: resolvedSubcategory,
            subcategoryId: resolvedSubcategoryId,
            shortDescription: input.short_description ?? null,
            description: resolvedDescription,
            additionalFields: normalizedAdditionalFields,
            additionalCosts: normalizedAdditionalCosts,
            exactPrice: input.exact_price != null ? String(input.exact_price) : null,
            priceRangeMin: input.price_range_min != null ? String(input.price_range_min) : null,
            priceRangeMax: input.price_range_max != null ? String(input.price_range_max) : null,
            durationMinutes: resolvedDurationMinutes,
            price: String(syncedPricing.price),
            priceText: syncedPricing.priceText,
            pricingConfig: syncedPricing.pricingConfig ?? null,
            isActive: input.is_active === false ? 0 : 1,
            isArchived: 0,
            isPriceListOnly: 1,
            displayOrder: await getNextDisplayOrderForCategory(resolvedCategory),
        })
        .returning({ id: priceCatalogEntries.id });

    const newId = Number(result?.id);
    if (!Number.isInteger(newId)) {
        throw new PriceManagementError('Failed to create price entry', 500);
    }

    await syncEntryAdditionalData(newId, normalizedAdditionalFields, normalizedAdditionalCosts);
    await upsertPriceManagerProcedureNameOption({
        name: resolvedProcedureName,
        procedureId: linkedProcedure?.id ?? null,
    });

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

    // Triangle sync: resolve categoryId and propagate to linked procedure
    const categoryId = await resolveCategoryId(resolvedCategory);
    if (categoryId != null) {
        await db
            .update(priceCatalogEntries)
            .set({ categoryId, updatedAt: new Date() })
            .where(eq(priceCatalogEntries.id, newId));
    }
    void syncPriceCatalogToTriangle(newId).catch(() => {});

    return { id: newId };
}

// ─── Single Price Update ─────────────

export async function updatePriceEntry(
    /** price_catalog_entries.id (NOT procedure_id) */
    entryId: number,
    updates: {
        procedure_id?: number | null;
        procedure_name?: string | null;
        name?: string;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        is_active?: boolean;
        category?: string | null;
        subcategory?: string | null;
        subcategory_id?: number | null;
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
    await assertSchemaReady();

    const current = await db
        .select({
            id: priceCatalogEntries.id,
            procedure_id: priceCatalogEntries.procedureId,
            procedure_name: priceCatalogEntries.procedureName,
            name: priceCatalogEntries.name,
            price: priceCatalogEntries.price,
            price_text: priceCatalogEntries.priceText,
            pricing_config: priceCatalogEntries.pricingConfig,
            is_active: priceCatalogEntries.isActive,
            category: priceCatalogEntries.category,
            subcategory: priceCatalogEntries.subcategory,
            subcategory_id: priceCatalogEntries.subcategoryId,
            short_description: priceCatalogEntries.shortDescription,
            description: priceCatalogEntries.description,
            additional_fields: priceCatalogEntries.additionalFields,
            additional_costs: priceCatalogEntries.additionalCosts,
            exact_price: priceCatalogEntries.exactPrice,
            price_range_min: priceCatalogEntries.priceRangeMin,
            price_range_max: priceCatalogEntries.priceRangeMax,
        })
        .from(priceCatalogEntries)
        .where(and(eq(priceCatalogEntries.id, entryId), eq(priceCatalogEntries.isArchived, 0)))
        .limit(1);

    if (current.length === 0) {
        throw new PriceManagementError('Price entry not found', 404);
    }

    const oldName = current[0].name ?? '';
    const oldProcedureId =
        current[0].procedure_id != null ? Number(current[0].procedure_id) || null : null;
    const oldProcedureName = current[0].procedure_name ?? null;
    const oldPrice = current[0].price != null ? Number(current[0].price) || 0 : null;
    const oldPriceText = current[0].price_text ?? null;
    const oldPricingConfig = current[0].pricing_config;
    const oldIsActive = Number(current[0].is_active) === 1;
    const oldCategory = current[0].category ?? null;
    const oldSubcategory = current[0].subcategory ?? null;
    const oldSubcategoryId =
        current[0].subcategory_id != null ? Number(current[0].subcategory_id) || null : null;
    const oldShortDescription = current[0].short_description ?? null;
    const oldDescription = current[0].description ?? null;
    const oldAdditionalFields = normalizeAdditionalFields(current[0].additional_fields);
    const oldAdditionalCosts = normalizeAdditionalCosts(current[0].additional_costs);
    const oldExactPrice =
        current[0].exact_price != null ? Number(current[0].exact_price) || 0 : null;
    const oldPriceRangeMin =
        current[0].price_range_min != null ? Number(current[0].price_range_min) || 0 : null;
    const oldPriceRangeMax =
        current[0].price_range_max != null ? Number(current[0].price_range_max) || 0 : null;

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

    const requestedProcedureId =
        updates.procedure_id !== undefined ? (updates.procedure_id ?? null) : oldProcedureId;
    const linkedProcedure = await resolveLinkedProcedure(requestedProcedureId, entryId);

    const nextName =
        updates.name !== undefined ? updates.name.trim() : (linkedProcedure?.name ?? oldName);
    const nextProcedureName =
        updates.procedure_name !== undefined
            ? updates.procedure_name?.trim() || null
            : (linkedProcedure?.name ?? oldProcedureName);
    const nextIsActive = updates.is_active === undefined ? oldIsActive : updates.is_active;
    const nextCategory =
        updates.category !== undefined
            ? updates.category?.trim() || null
            : (linkedProcedure?.category ?? oldCategory);
    const nextSubcategory =
        updates.subcategory !== undefined
            ? updates.subcategory?.trim() || null
            : (linkedProcedure?.subcategory ?? oldSubcategory);
    const nextSubcategoryId =
        updates.subcategory_id !== undefined ? (updates.subcategory_id ?? null) : oldSubcategoryId;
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
    const procedureLinkChanged = requestedProcedureId !== oldProcedureId;
    const procedureNameChanged = nextProcedureName !== oldProcedureName;
    const pricingChanged =
        nextPricing.price !== (oldPrice ?? 0) ||
        nextPricing.priceText !== oldPriceText ||
        !areJsonValuesEqual(nextPricing.pricingConfig ?? null, oldPricingConfig ?? null);
    const visibilityChanged = nextIsActive !== oldIsActive;
    const categoryChanged = nextCategory !== oldCategory;
    const detailFieldsChanged =
        nextSubcategory !== oldSubcategory ||
        nextSubcategoryId !== oldSubcategoryId ||
        nextShortDescription !== oldShortDescription ||
        nextDescription !== oldDescription ||
        !areJsonValuesEqual(nextAdditionalFields ?? null, oldAdditionalFields ?? null) ||
        !areJsonValuesEqual(nextAdditionalCosts ?? null, oldAdditionalCosts ?? null) ||
        nextExactPrice !== oldExactPrice ||
        nextPriceRangeMin !== oldPriceRangeMin ||
        nextPriceRangeMax !== oldPriceRangeMax;

    if (
        !nameChanged &&
        !procedureLinkChanged &&
        !procedureNameChanged &&
        !pricingChanged &&
        !visibilityChanged &&
        !categoryChanged &&
        !detailFieldsChanged
    ) {
        return;
    }

    await db
        .update(priceCatalogEntries)
        .set({
            procedureId: linkedProcedure?.id ?? null,
            procedureName: nextProcedureName,
            name: nextName,
            price: String(nextPricing.price),
            priceText: nextPricing.priceText,
            pricingConfig: nextPricing.pricingConfig ?? null,
            isActive: nextIsActive ? 1 : 0,
            category: nextCategory,
            subcategory: nextSubcategory,
            subcategoryId: nextSubcategoryId,
            shortDescription: nextShortDescription,
            description: nextDescription,
            additionalFields: nextAdditionalFields ?? null,
            additionalCosts: nextAdditionalCosts ?? null,
            exactPrice: nextExactPrice != null ? String(nextExactPrice) : null,
            priceRangeMin: nextPriceRangeMin != null ? String(nextPriceRangeMin) : null,
            priceRangeMax: nextPriceRangeMax != null ? String(nextPriceRangeMax) : null,
            updatedAt: new Date(),
        })
        .where(eq(priceCatalogEntries.id, entryId));

    await syncEntryAdditionalData(entryId, nextAdditionalFields, nextAdditionalCosts);
    await upsertPriceManagerProcedureNameOption({
        name: nextProcedureName ?? nextName,
        procedureId: linkedProcedure?.id ?? null,
    });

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
            ...(procedureLinkChanged
                ? {
                      procedure_link_changed: true,
                      old_procedure_id: oldProcedureId,
                      new_procedure_id: linkedProcedure?.id ?? null,
                  }
                : {}),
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

    // Triangle sync: resolve categoryId and propagate to linked procedure
    if (categoryChanged || procedureLinkChanged) {
        const categoryId = await resolveCategoryId(nextCategory);
        if (categoryId != null) {
            await db
                .update(priceCatalogEntries)
                .set({ categoryId, updatedAt: new Date() })
                .where(eq(priceCatalogEntries.id, entryId));
        }
    }
    void syncPriceCatalogToTriangle(entryId).catch(() => {});
}

// ─── Bulk Price Update ─────────────

export async function bulkUpdatePriceEntries(
    updates: { id: number; price: number; price_text?: string | null }[],
    reason: string | undefined,
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ updated: number }> {
    await assertSchemaReady();

    const bulkUpdateId = crypto.randomUUID();

    for (const update of updates) {
        const current = await db
            .select({
                price: priceCatalogEntries.price,
                price_text: priceCatalogEntries.priceText,
                pricing_config: priceCatalogEntries.pricingConfig,
            })
            .from(priceCatalogEntries)
            .where(
                and(eq(priceCatalogEntries.id, update.id), eq(priceCatalogEntries.isArchived, 0))
            )
            .limit(1);

        if (current.length === 0) continue;

        const oldPrice = current[0].price != null ? Number(current[0].price) || 0 : null;
        const oldPriceText = current[0].price_text ?? null;
        const oldPricingConfig = current[0].pricing_config;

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

        await db
            .update(priceCatalogEntries)
            .set({
                price: String(nextPricing.price),
                priceText: nextPricing.priceText,
                pricingConfig: nextPricing.pricingConfig ?? null,
                updatedAt: new Date(),
            })
            .where(eq(priceCatalogEntries.id, update.id));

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
    await assertSchemaReady();

    const source = await db
        .select({
            procedure_name: priceCatalogEntries.procedureName,
            name: priceCatalogEntries.name,
            category: priceCatalogEntries.category,
            subcategory: priceCatalogEntries.subcategory,
            short_description: priceCatalogEntries.shortDescription,
            description: priceCatalogEntries.description,
            additional_fields: priceCatalogEntries.additionalFields,
            additional_costs: priceCatalogEntries.additionalCosts,
            exact_price: priceCatalogEntries.exactPrice,
            price_range_min: priceCatalogEntries.priceRangeMin,
            price_range_max: priceCatalogEntries.priceRangeMax,
            duration: priceCatalogEntries.duration,
            duration_minutes: priceCatalogEntries.durationMinutes,
            image_url: priceCatalogEntries.imageUrl,
            price: priceCatalogEntries.price,
            price_text: priceCatalogEntries.priceText,
            pricing_config: priceCatalogEntries.pricingConfig,
        })
        .from(priceCatalogEntries)
        .where(and(eq(priceCatalogEntries.id, sourceId), eq(priceCatalogEntries.isArchived, 0)))
        .limit(1);

    if (source.length === 0) {
        throw new PriceManagementError('Source price entry not found', 404);
    }

    const src = source[0];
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

    const [insertResult] = await db
        .insert(priceCatalogEntries)
        .values({
            procedureName: src.procedure_name ?? src.name,
            name,
            slug,
            category: src.category,
            subcategory: src.subcategory,
            shortDescription: src.short_description,
            description: src.description,
            additionalFields: normalizedSourceAdditionalFields,
            additionalCosts: normalizedSourceAdditionalCosts,
            exactPrice: src.exact_price,
            priceRangeMin: src.price_range_min,
            priceRangeMax: src.price_range_max,
            duration: src.duration,
            durationMinutes: src.duration_minutes,
            imageUrl: src.image_url,
            price: String(nextPricing.price),
            priceText: nextPricing.priceText,
            pricingConfig: nextPricing.pricingConfig ?? null,
            isActive: 1,
            isArchived: 0,
            isPriceListOnly: 1,
            displayOrder: await getNextDisplayOrderForCategory(src.category),
        })
        .returning({ id: priceCatalogEntries.id });

    const newId = insertResult.id;

    await syncEntryAdditionalData(
        newId,
        normalizedSourceAdditionalFields,
        normalizedSourceAdditionalCosts
    );
    await upsertPriceManagerProcedureNameOption({
        name: (src.procedure_name ?? src.name ?? name) as string,
        procedureId: null,
    });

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
    await assertSchemaReady();

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 50;

    const conditions = [];

    if (filters.procedure_id) {
        conditions.push(eq(priceAuditLog.procedureId, filters.procedure_id));
    }

    if (filters.staff_id) {
        conditions.push(eq(priceAuditLog.staffId, filters.staff_id));
    }

    if (filters.change_type) {
        conditions.push(eq(priceAuditLog.changeType, filters.change_type));
    }

    if (filters.changed_by) {
        conditions.push(eq(priceAuditLog.changedBy, filters.changed_by));
    }

    if (filters.from_date) {
        conditions.push(gte(priceAuditLog.createdAt, new Date(filters.from_date)));
    }

    if (filters.to_date) {
        conditions.push(lte(priceAuditLog.createdAt, new Date(filters.to_date)));
    }

    let dataRows: Array<{
        id: number;
        procedure_id: number | null;
        staff_id: number | null;
        change_type: PriceChangeType;
        old_price: string | null;
        new_price: string | null;
        old_price_text: string | null;
        new_price_text: string | null;
        old_pricing_config: unknown;
        new_pricing_config: unknown;
        metadata: PriceAuditMetadata | null;
        changed_by: number | null;
        changed_by_name: string | null;
        ip_address: string | null;
        created_at: Date;
    }> = [];

    try {
        const auditRows = await db
            .select({
                id: priceAuditLog.id,
                procedure_id: priceAuditLog.procedureId,
                staff_id: priceAuditLog.staffId,
                change_type: priceAuditLog.changeType,
                old_price: priceAuditLog.oldPrice,
                new_price: priceAuditLog.newPrice,
                old_price_text: priceAuditLog.oldPriceText,
                new_price_text: priceAuditLog.newPriceText,
                old_pricing_config: priceAuditLog.oldPricingConfig,
                new_pricing_config: priceAuditLog.newPricingConfig,
                metadata: priceAuditLog.metadata,
                changed_by: priceAuditLog.changedBy,
                changed_by_name: priceAuditLog.changedByName,
                ip_address: priceAuditLog.ipAddress,
                created_at: priceAuditLog.createdAt,
            })
            .from(priceAuditLog)
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .orderBy(desc(priceAuditLog.createdAt));

        dataRows = auditRows as typeof dataRows;
    } catch (error) {
        if (!isUndefinedTableError(error, 'price_audit_log')) {
            throw error;
        }
    }

    const procedureIds = dataRows
        .map((row) => row.procedure_id)
        .filter((value): value is number => typeof value === 'number');
    const staffIds = dataRows
        .map((row) => row.staff_id)
        .filter((value): value is number => typeof value === 'number');

    const [procedureRows, staffRows] = await Promise.all([
        procedureIds.length > 0
            ? db
                  .select({ id: procedures.id, name: procedures.name })
                  .from(procedures)
                  .where(inArray(procedures.id, procedureIds))
            : Promise.resolve([]),
        staffIds.length > 0
            ? db
                  .select({ id: staff.id, name: staff.name })
                  .from(staff)
                  .where(inArray(staff.id, staffIds))
            : Promise.resolve([]),
    ]);

    const procedureNameMap = new Map(procedureRows.map((row) => [row.id, row.name]));
    const staffNameMap = new Map(staffRows.map((row) => [row.id, row.name]));
    const total = dataRows.length;
    const offset = (page - 1) * limit;
    const pagedRows = dataRows.slice(offset, offset + limit);

    const data: PriceAuditEntry[] = pagedRows.map((row) => ({
        id: row.id,
        procedure_id: row.procedure_id,
        procedure_name:
            row.procedure_id != null ? procedureNameMap.get(row.procedure_id) : undefined,
        staff_id: row.staff_id,
        staff_name: row.staff_id != null ? staffNameMap.get(row.staff_id) : undefined,
        change_type: row.change_type,
        old_price: row.old_price != null ? Number(row.old_price) : null,
        new_price: row.new_price != null ? Number(row.new_price) : null,
        old_price_text: row.old_price_text,
        new_price_text: row.new_price_text,
        old_pricing_config:
            (row.old_pricing_config as PriceAuditEntry['old_pricing_config']) ?? null,
        new_pricing_config:
            (row.new_pricing_config as PriceAuditEntry['new_pricing_config']) ?? null,
        metadata: row.metadata,
        changed_by: row.changed_by,
        changed_by_name: row.changed_by_name,
        ip_address: row.ip_address,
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
    await assertSchemaReady();

    const conditions = [eq(priceCatalogEntries.isArchived, 0)];

    if (category) {
        conditions.push(eq(priceCatalogEntries.category, category));
    }

    if (status === 'active') {
        conditions.push(eq(priceCatalogEntries.isActive, 1));
    } else if (status === 'inactive') {
        conditions.push(eq(priceCatalogEntries.isActive, 0));
    }

    const result = await db
        .select({
            id: priceCatalogEntries.id,
            name: priceCatalogEntries.name,
            category: priceCatalogEntries.category,
            subcategory: priceCatalogEntries.subcategory,
            price: priceCatalogEntries.price,
            price_text: priceCatalogEntries.priceText,
            is_active: priceCatalogEntries.isActive,
            duration_minutes: priceCatalogEntries.durationMinutes,
            updated_at: priceCatalogEntries.updatedAt,
        })
        .from(priceCatalogEntries)
        .where(and(...conditions))
        .orderBy(asc(priceCatalogEntries.category), asc(priceCatalogEntries.name));

    const doctorOverrideCountMap = await loadDoctorOverrideCountMap(result.map((row) => row.id));

    let rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null = null;
    if (currency !== 'PLN') {
        try {
            rates = await getCurrentExchangeRates({ allowExternalRefresh: true });
        } catch {
            rates = null;
        }
    }

    return result.map((row) => {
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

        const isActive = row.is_active === 1;

        return {
            entry_id: row.id,
            name: row.name,
            category: row.category ?? 'Inne',
            subcategory: row.subcategory ?? '',
            price_pln: pricePln,
            price_eur: priceEur,
            price_usd: priceUsd,
            price_text: row.price_text || formatCurrencyValue(pricePln, 'PLN'),
            status: isActive ? ('active' as const) : ('inactive' as const),
            duration_minutes: row.duration_minutes || 0,
            doctor_overrides: doctorOverrideCountMap.get(row.id) ?? 0,
            last_changed: String(row.updated_at),
            last_changed_by: 'System',
        };
    });
}

// ─── Batch Delete ─────────────

export async function deletePriceEntries(
    ids: number[],
    userId: number | null,
    userName: string | null,
    ipAddress: string | null
): Promise<{ deleted: number }> {
    if (ids.length === 0) return { deleted: 0 };
    if (ids.length > 200) {
        throw new PriceManagementError('Cannot delete more than 200 entries at once', 400);
    }

    await assertSchemaReady();

    const existing = await db
        .select({
            id: priceCatalogEntries.id,
            name: priceCatalogEntries.name,
            procedure_id: priceCatalogEntries.procedureId,
        })
        .from(priceCatalogEntries)
        .where(inArray(priceCatalogEntries.id, ids));

    if (existing.length === 0) {
        throw new PriceManagementError('No matching price entries found', 404);
    }

    const validIds = existing.map((e) => e.id);
    const linkedProcedureIds = [
        ...new Set(
            existing
                .map((e) => e.procedure_id)
                .filter((pid): pid is number => typeof pid === 'number' && pid > 0)
        ),
    ];

    // Audit trail — one record per deleted entry (before row removal)
    for (const entry of existing) {
        await recordPriceAuditEntry({
            procedureId: null,
            staffId: null,
            changeType: 'delete',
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
            metadata: {
                price_catalog_entry_id: entry.id,
                deleted_name: entry.name,
                batch_delete: true,
                batch_size: validIds.length,
                hard_delete: true,
            },
        });
    }

    await db.delete(priceCatalogEntries).where(inArray(priceCatalogEntries.id, validIds));

    await removePriceManagerProcedureNameOptionsByProcedureIds(linkedProcedureIds);

    invalidateProceduresContent();

    return { deleted: validIds.length };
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
    const result = await withManagedOptionError(() => repoReorderCategories(ids));
    invalidateProceduresContent();
    return result;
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

function buildManagedProcedureNameEntryDeleteConditions(
    deletedOption: DeletedPriceManagerProcedureNameOption
) {
    const conditions = [];

    if (deletedOption.procedure_id != null && deletedOption.procedure_id > 0) {
        conditions.push(eq(priceCatalogEntries.procedureId, deletedOption.procedure_id));
    }

    const normalizedName = deletedOption.name.trim();
    if (normalizedName) {
        conditions.push(
            sql`LOWER(COALESCE(${priceCatalogEntries.name}, '')) = LOWER(${normalizedName})`
        );
        conditions.push(
            sql`LOWER(COALESCE(${priceCatalogEntries.procedureName}, '')) = LOWER(${normalizedName})`
        );
    }

    return conditions;
}

export async function managedDeleteProcedureName(
    id: number,
    user: JwtPayload | null = null,
    ipAddress: string | null = null
): Promise<void> {
    const deletedOption = await withManagedOptionError(() => repoDeleteProcName(id));
    const deleteConditions = buildManagedProcedureNameEntryDeleteConditions(deletedOption);

    if (deleteConditions.length === 0) {
        invalidateProceduresContent();
        return;
    }

    const linkedEntries = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(deleteConditions.length === 1 ? deleteConditions[0] : or(...deleteConditions));

    const linkedEntryIds = [...new Set(linkedEntries.map((entry) => entry.id))];

    if (linkedEntryIds.length === 0) {
        invalidateProceduresContent();
        return;
    }

    await deletePriceEntries(linkedEntryIds, user?.id ?? null, user?.email ?? null, ipAddress);
}

// ─── Additional Cost Label Management CRUD ─────────────

export type { PriceManagerAdditionalCostLabelOption };
export type { PriceManagerSubcategoryOption };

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

// ─── Subcategory Management CRUD ─────────────

export async function managedListSubcategories(): Promise<PriceManagerSubcategoryOption[]> {
    return withManagedOptionError(() => repoListSubcategories());
}

export async function managedCreateSubcategory(input: {
    name: string;
    description?: string | null;
    isVisible?: boolean;
    localizedLabels?:
        | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
        | null;
}): Promise<PriceManagerSubcategoryOption> {
    const result = await withManagedOptionError(() => repoCreateSubcategory(input));
    invalidateProceduresContent();
    return result;
}

export async function managedUpdateSubcategory(
    id: number,
    input: {
        name: string;
        description?: string | null;
        isVisible?: boolean;
        localizedLabels?:
            | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
            | null;
    }
): Promise<PriceManagerSubcategoryOption> {
    const result = await withManagedOptionError(() => repoUpdateSubcategory(id, input));
    invalidateProceduresContent();
    return result;
}

export async function managedDeleteSubcategory(
    id: number,
    replacementSubcategoryId?: number | null
): Promise<void> {
    await withManagedOptionError(() => repoDeleteSubcategory(id, replacementSubcategoryId));
    invalidateProceduresContent();
}

export async function managedReorderSubcategories(
    ids: number[]
): Promise<PriceManagerSubcategoryOption[]> {
    const result = await withManagedOptionError(() => repoReorderSubcategories(ids));
    invalidateProceduresContent();
    return result;
}
