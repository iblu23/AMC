import { db } from '@/db/drizzle';
import {
    priceCatalogAdditionalCosts,
    priceCatalogEntries,
    priceManagerAdditionalCostLabelOptions,
    priceManagerCategoryOptions,
    priceManagerProcedureNameOptions,
    priceManagerSubcategoryOptions,
    procedureCategories,
    procedures,
} from '@/db/schema';
import { log } from '@/lib/logger';
import {
    normalizeManagedTaxonomyLabels,
    type ManagedTaxonomyLocaleLabels,
} from '@/lib/pricing/taxonomyTranslation';
import { and, asc, eq, inArray, ne, or, sql } from 'drizzle-orm';

let schemaReadyPromise: Promise<void> | null = null;

const REQUIRED_SCHEMA_COLUMNS: Record<string, string[]> = {
    price_catalog_entries: [
        'id',
        'procedure_id',
        'name',
        'slug',
        'category',
        'is_active',
        'is_archived',
        'display_order',
    ],
    price_catalog_additional_fields: ['id', 'price_catalog_entry_id', 'field_key', 'field_value'],
    price_catalog_additional_costs: [
        'id',
        'price_catalog_entry_id',
        'label',
        'amount',
        'amount_mode',
    ],
    price_catalog_doctor_overrides: ['id', 'price_catalog_entry_id', 'staff_id', 'price'],
    price_manager_category_options: ['id', 'name', 'order_index'],
    price_manager_procedure_name_options: ['id', 'name', 'procedure_id'],
    price_manager_subcategory_options: ['id', 'name', 'slug', 'order_index', 'is_visible'],
};

const OPTIONAL_COMPAT_COLUMNS: Record<string, string[]> = {
    price_catalog_additional_costs: ['required', 'counts_toward_max'],
    price_catalog_doctor_overrides: ['price_mode', 'price_range_min', 'price_range_max'],
    price_manager_additional_cost_label_options: ['id', 'name', 'order_index'],
};

type TableColumnsMap = Map<string, Set<string>>;

async function loadSchemaSnapshot(tableNames: string[]): Promise<{
    existingTables: Set<string>;
    columnsByTable: TableColumnsMap;
}> {
    const tableNameList = sql.join(
        tableNames.map((name) => sql`${name}`),
        sql`, `
    );

    const tablesResult = await db
        .select({ table_name: sql<string>`table_name` })
        .from(sql`information_schema.tables`)
        .where(sql`table_schema = 'public' AND table_name IN (${tableNameList})`);

    const existingTables = new Set(
        tablesResult.map((row) => row.table_name).filter((name): name is string => !!name)
    );

    const columnsResult = await db
        .select({
            table_name: sql<string>`table_name`,
            column_name: sql<string>`column_name`,
        })
        .from(sql`information_schema.columns`)
        .where(sql`table_schema = 'public' AND table_name IN (${tableNameList})`);

    const columnsByTable: TableColumnsMap = new Map();
    for (const row of columnsResult) {
        if (!row.table_name || !row.column_name) {
            continue;
        }

        const tableColumns = columnsByTable.get(row.table_name) ?? new Set<string>();
        tableColumns.add(row.column_name);
        columnsByTable.set(row.table_name, tableColumns);
    }

    return { existingTables, columnsByTable };
}

function findMissingColumns(
    columnsByTable: TableColumnsMap,
    tableName: string,
    expectedColumns: string[]
): string[] {
    const existingColumns = columnsByTable.get(tableName) ?? new Set<string>();

    return expectedColumns.filter((columnName) => !existingColumns.has(columnName));
}

function isMissingTableOrColumnError(error: unknown, tableName?: string): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as { code?: unknown; message?: unknown };
    const code = typeof candidate.code === 'string' ? candidate.code : '';
    const message = typeof candidate.message === 'string' ? candidate.message.toLowerCase() : '';

    if (code === '42P01') {
        return tableName ? message.includes(tableName.toLowerCase()) : true;
    }

    if (code === '42703') {
        return true;
    }

    if (message.includes('does not exist')) {
        return tableName ? message.includes(tableName.toLowerCase()) : true;
    }

    return false;
}

async function listOptionalAdditionalCostLabelOptionNames(): Promise<Array<{ name: string }>> {
    try {
        return await db
            .select({ name: priceManagerAdditionalCostLabelOptions.name })
            .from(priceManagerAdditionalCostLabelOptions)
            .orderBy(
                asc(priceManagerAdditionalCostLabelOptions.orderIndex),
                sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) ASC`
            );
    } catch (error) {
        if (!isMissingTableOrColumnError(error, 'price_manager_additional_cost_label_options')) {
            throw error;
        }

        log.warn('Additional cost label options table is unavailable; using catalog-only labels', {
            route: 'schema/price-catalog',
        });
        return [];
    }
}

const priceManagerCategoryOptionSelect = {
    id: priceManagerCategoryOptions.id,
    name: priceManagerCategoryOptions.name,
    order_index: priceManagerCategoryOptions.orderIndex,
    created_at: sql<string>`${priceManagerCategoryOptions.createdAt}::text`.as('created_at'),
    updated_at: sql<string>`${priceManagerCategoryOptions.updatedAt}::text`.as('updated_at'),
};

const priceManagerProcedureNameOptionSelect = {
    id: priceManagerProcedureNameOptions.id,
    name: priceManagerProcedureNameOptions.name,
    procedure_id: priceManagerProcedureNameOptions.procedureId,
    created_at: sql<string>`${priceManagerProcedureNameOptions.createdAt}::text`.as('created_at'),
    updated_at: sql<string>`${priceManagerProcedureNameOptions.updatedAt}::text`.as('updated_at'),
};

const priceManagerAdditionalCostLabelOptionSelect = {
    id: priceManagerAdditionalCostLabelOptions.id,
    name: priceManagerAdditionalCostLabelOptions.name,
    order_index: priceManagerAdditionalCostLabelOptions.orderIndex,
    created_at: sql<string>`${priceManagerAdditionalCostLabelOptions.createdAt}::text`.as(
        'created_at'
    ),
    updated_at: sql<string>`${priceManagerAdditionalCostLabelOptions.updatedAt}::text`.as(
        'updated_at'
    ),
};

const priceManagerSubcategoryOptionSelect = {
    id: priceManagerSubcategoryOptions.id,
    name: priceManagerSubcategoryOptions.name,
    slug: priceManagerSubcategoryOptions.slug,
    description: priceManagerSubcategoryOptions.description,
    localized_labels: priceManagerSubcategoryOptions.localizedLabels,
    order_index: priceManagerSubcategoryOptions.orderIndex,
    is_visible: priceManagerSubcategoryOptions.isVisible,
    is_deleted: priceManagerSubcategoryOptions.isDeleted,
    created_at: sql<string>`${priceManagerSubcategoryOptions.createdAt}::text`.as('created_at'),
    updated_at: sql<string>`${priceManagerSubcategoryOptions.updatedAt}::text`.as('updated_at'),
};

async function getNextCategoryOrderIndex() {
    const [row] = await db
        .select({
            next_order:
                sql<number>`COALESCE(MAX(${priceManagerCategoryOptions.orderIndex}), -1) + 1`.as(
                    'next_order'
                ),
        })
        .from(priceManagerCategoryOptions);

    return Number(row?.next_order ?? 0);
}

async function getNextAdditionalCostLabelOrderIndex() {
    const [row] = await db
        .select({
            next_order:
                sql<number>`COALESCE(MAX(${priceManagerAdditionalCostLabelOptions.orderIndex}), -1) + 1`.as(
                    'next_order'
                ),
        })
        .from(priceManagerAdditionalCostLabelOptions);

    return Number(row?.next_order ?? 0);
}

async function getNextSubcategoryOrderIndex() {
    const [row] = await db
        .select({
            next_order:
                sql<number>`COALESCE(MAX(${priceManagerSubcategoryOptions.orderIndex}), -1) + 1`.as(
                    'next_order'
                ),
        })
        .from(priceManagerSubcategoryOptions);

    return Number(row?.next_order ?? 0);
}

function slugifySubcategoryName(name: string): string {
    return name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 120);
}

export async function assertSchemaReady() {
    if (!schemaReadyPromise) {
        schemaReadyPromise = (async () => {
            const requiredTables = Object.keys(REQUIRED_SCHEMA_COLUMNS);
            const allSchemaTables = Array.from(
                new Set([...requiredTables, ...Object.keys(OPTIONAL_COMPAT_COLUMNS)])
            );
            const { existingTables, columnsByTable } = await loadSchemaSnapshot(allSchemaTables);

            const missingRequiredTables = requiredTables.filter(
                (tableName) => !existingTables.has(tableName)
            );

            const missingRequiredColumns = requiredTables.flatMap((tableName) =>
                findMissingColumns(
                    columnsByTable,
                    tableName,
                    REQUIRED_SCHEMA_COLUMNS[tableName]
                ).map((columnName) => `${tableName}.${columnName}`)
            );

            if (missingRequiredTables.length > 0 || missingRequiredColumns.length > 0) {
                throw new Error(
                    [
                        'Price catalog schema is not ready. Apply migrations before serving traffic.',
                        missingRequiredTables.length > 0
                            ? `Missing tables: ${missingRequiredTables.join(', ')}`
                            : null,
                        missingRequiredColumns.length > 0
                            ? `Missing required columns: ${missingRequiredColumns.join(', ')}`
                            : null,
                    ]
                        .filter((value): value is string => value != null)
                        .join(' ')
                );
            }

            const missingOptionalColumns = Object.entries(OPTIONAL_COMPAT_COLUMNS).flatMap(
                ([tableName, columns]) =>
                    findMissingColumns(columnsByTable, tableName, columns).map(
                        (columnName) => `${tableName}.${columnName}`
                    )
            );

            if (missingOptionalColumns.length > 0) {
                log.error(
                    'Price catalog schema compatibility mismatch detected; degraded mode active',
                    {
                        route: 'schema/price-catalog',
                        missingColumns: missingOptionalColumns,
                    }
                );
            }
        })().catch((error) => {
            schemaReadyPromise = null;
            throw error;
        });
    }

    await schemaReadyPromise;
}

export async function upsertPriceManagerCategoryOption(category: string | null | undefined) {
    await assertSchemaReady();

    const normalized = category?.trim();
    if (!normalized) return;

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${normalized})`)
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerCategoryOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerCategoryOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerCategoryOptions).values({
        name: normalized,
        orderIndex: await getNextCategoryOrderIndex(),
    });
}

export async function upsertPriceManagerProcedureNameOption(input: {
    name: string | null | undefined;
    procedureId?: number | null;
}) {
    await assertSchemaReady();

    const normalizedName = input.name?.trim();
    if (!normalizedName) return;

    const normalizedProcedureId =
        typeof input.procedureId === 'number' && Number.isInteger(input.procedureId)
            ? input.procedureId
            : null;

    const existing = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${normalizedName})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${normalizedProcedureId ?? 0}`
            )
        )
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerProcedureNameOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerProcedureNameOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerProcedureNameOptions).values({
        name: normalizedName,
        procedureId: normalizedProcedureId,
    });
}

export async function removePriceManagerProcedureNameOptionsByProcedureIds(procedureIds: number[]) {
    await assertSchemaReady();

    const normalizedIds = procedureIds.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0) return;

    await db
        .delete(priceManagerProcedureNameOptions)
        .where(inArray(priceManagerProcedureNameOptions.procedureId, normalizedIds));
}

function mergeCategories(
    priceManagerCategories: { name: string }[],
    dbProcedureCategories: { name: string }[]
): string[] {
    const seen = new Set<string>();
    const merged: string[] = [];

    for (const row of priceManagerCategories) {
        const key = row.name.trim().toLowerCase();
        if (key && !seen.has(key)) {
            seen.add(key);
            merged.push(row.name);
        }
    }

    for (const row of dbProcedureCategories) {
        const key = row.name.trim().toLowerCase();
        if (key && !seen.has(key)) {
            seen.add(key);
            merged.push(row.name);
        }
    }

    return merged;
}

export async function listPriceManagerDropdownOptions(): Promise<{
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
    await assertSchemaReady();

    const [
        categoriesResult,
        procedureCategoriesResult,
        namesResult,
        procedureOptionsResult,
        priceCatalogNamesResult,
        costLabelsFromOptions,
        costLabelsFromCatalog,
        subcategoriesResult,
    ] = await Promise.all([
        db
            .select({ name: priceManagerCategoryOptions.name })
            .from(priceManagerCategoryOptions)
            .orderBy(
                asc(priceManagerCategoryOptions.orderIndex),
                sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
            ),
        db
            .select({ name: procedureCategories.name })
            .from(procedureCategories)
            .where(eq(procedureCategories.isActive, 1))
            .orderBy(
                asc(procedureCategories.orderIndex),
                sql`LOWER(${procedureCategories.name}) ASC`
            ),
        db
            .selectDistinct({
                name: sql<string>`LOWER(${priceManagerProcedureNameOptions.name})`.as('name'),
            })
            .from(priceManagerProcedureNameOptions)
            .orderBy(sql`LOWER(${priceManagerProcedureNameOptions.name}) ASC`),
        db
            .select({
                id: procedures.id,
                name: procedures.name,
                slug: procedures.slug,
                category: procedures.category,
                subcategory: procedures.subcategory,
                duration_minutes: procedures.durationMinutes,
                is_active: procedures.isActive,
            })
            .from(procedures)
            .where(eq(procedures.isArchived, 0))
            .orderBy(sql`LOWER(${procedures.name}) ASC`, asc(procedures.id)),
        db
            .select({
                procedure_name: priceCatalogEntries.procedureName,
                entry_name: priceCatalogEntries.name,
            })
            .from(priceCatalogEntries),
        listOptionalAdditionalCostLabelOptionNames(),
        Promise.all([
            db
                .select({ additional_costs: priceCatalogEntries.additionalCosts })
                .from(priceCatalogEntries),
            db
                .select({ label: priceCatalogAdditionalCosts.label })
                .from(priceCatalogAdditionalCosts),
        ]),
        db
            .select(priceManagerSubcategoryOptionSelect)
            .from(priceManagerSubcategoryOptions)
            .where(eq(priceManagerSubcategoryOptions.isDeleted, 0))
            .orderBy(
                asc(priceManagerSubcategoryOptions.orderIndex),
                sql`LOWER(${priceManagerSubcategoryOptions.name}) ASC`
            ),
    ]);

    const optionsSet = new Set(costLabelsFromOptions.map((r) => r.name.trim().toLowerCase()));
    const catalogLabelMap = new Map<string, string>();
    const [entryCostRows, normalizedCostRows] = costLabelsFromCatalog;

    for (const row of entryCostRows) {
        if (!Array.isArray(row.additional_costs)) {
            continue;
        }

        for (const item of row.additional_costs) {
            if (!item || typeof item !== 'object') {
                continue;
            }

            const labelValue = (item as { label?: unknown }).label;
            if (typeof labelValue !== 'string') {
                continue;
            }

            const trimmed = labelValue.trim();
            if (!trimmed) {
                continue;
            }

            const key = trimmed.toLowerCase();
            const existing = catalogLabelMap.get(key);
            if (!existing || trimmed.localeCompare(existing, 'pl', { sensitivity: 'base' }) < 0) {
                catalogLabelMap.set(key, trimmed);
            }
        }
    }

    for (const row of normalizedCostRows) {
        const trimmed = row.label?.trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        const existing = catalogLabelMap.get(key);
        if (!existing || trimmed.localeCompare(existing, 'pl', { sensitivity: 'base' }) < 0) {
            catalogLabelMap.set(key, trimmed);
        }
    }

    const fromCatalog = Array.from(catalogLabelMap.values()).filter(
        (n) => n && !optionsSet.has(n.toLowerCase())
    );
    const additionalCostLabels = [...costLabelsFromOptions.map((r) => r.name), ...fromCatalog];

    const procedureNameMap = new Map<string, string>();
    for (const row of namesResult) {
        const normalized = row.name.trim();
        if (!normalized) {
            continue;
        }

        procedureNameMap.set(normalized.toLowerCase(), normalized);
    }

    const managedProcedureNameKeys = new Set(procedureNameMap.keys());
    for (const row of priceCatalogNamesResult) {
        const candidates = [row.procedure_name, row.entry_name];
        for (const candidate of candidates) {
            const normalized = candidate?.trim();
            if (!normalized) continue;

            const key = normalized.toLowerCase();
            if (!managedProcedureNameKeys.has(key)) {
                continue;
            }

            const existing = procedureNameMap.get(key);
            if (
                !existing ||
                normalized.localeCompare(existing, 'pl', { sensitivity: 'base' }) < 0
            ) {
                procedureNameMap.set(key, normalized);
            }
        }
    }

    const procedureNameSet = new Set(procedureNameMap.values());

    return {
        categories: mergeCategories(categoriesResult, procedureCategoriesResult),
        procedureNames: [...procedureNameSet].sort((left, right) =>
            left.localeCompare(right, 'pl', { sensitivity: 'base' })
        ),
        procedureOptions: procedureOptionsResult.map((row) => ({
            id: row.id,
            name: row.name,
            slug: row.slug,
            category: row.category,
            subcategory: row.subcategory,
            duration_minutes: row.duration_minutes,
            is_active: row.is_active === 1,
        })),
        additionalCostLabels,
        subcategories: subcategoriesResult.map((row) => ({
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description ?? null,
            order_index: row.order_index,
            is_visible: row.is_visible === 1,
        })),
    };
}

// ─── Category CRUD ─────────────

export interface PriceManagerCategoryOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export async function listPriceManagerCategories(): Promise<PriceManagerCategoryOption[]> {
    await assertSchemaReady();

    return db
        .select(priceManagerCategoryOptionSelect)
        .from(priceManagerCategoryOptions)
        .orderBy(
            asc(priceManagerCategoryOptions.orderIndex),
            sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
        );
}

export async function createPriceManagerCategory(
    name: string
): Promise<PriceManagerCategoryOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Category name is required');
    }

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${trimmed})`)
        .limit(1);

    if (existing.length > 0) {
        throw new Error('Category with this name already exists');
    }

    const result = await db
        .insert(priceManagerCategoryOptions)
        .values({
            name: trimmed,
            orderIndex: await getNextCategoryOrderIndex(),
        })
        .returning(priceManagerCategoryOptionSelect);

    return result[0];
}

export async function updatePriceManagerCategory(
    id: number,
    name: string
): Promise<PriceManagerCategoryOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Category name is required');
    }

    const duplicate = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .where(
            and(
                sql`LOWER(${priceManagerCategoryOptions.name}) = LOWER(${trimmed})`,
                ne(priceManagerCategoryOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another category with this name already exists');
    }

    const oldRow = await db
        .select({ name: priceManagerCategoryOptions.name })
        .from(priceManagerCategoryOptions)
        .where(eq(priceManagerCategoryOptions.id, id))
        .limit(1);

    if (oldRow.length === 0) {
        throw new Error('Category not found');
    }

    const oldName = oldRow[0].name;

    const result = await db
        .update(priceManagerCategoryOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerCategoryOptions.id, id))
        .returning(priceManagerCategoryOptionSelect);

    if (result.length === 0) {
        throw new Error('Category not found');
    }

    await db
        .update(priceCatalogEntries)
        .set({ category: trimmed, updatedAt: new Date() })
        .where(sql`LOWER(${priceCatalogEntries.category}) = LOWER(${oldName})`);

    return result[0];
}

export async function reorderPriceManagerCategories(
    ids: number[]
): Promise<PriceManagerCategoryOption[]> {
    await assertSchemaReady();

    const normalizedIds = ids.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0 || normalizedIds.length !== ids.length) {
        throw new Error('Invalid category order payload');
    }

    const uniqueIds = new Set(normalizedIds);
    if (uniqueIds.size !== normalizedIds.length) {
        throw new Error('Category order contains duplicates');
    }

    const existing = await db
        .select({ id: priceManagerCategoryOptions.id })
        .from(priceManagerCategoryOptions)
        .orderBy(
            asc(priceManagerCategoryOptions.orderIndex),
            sql`LOWER(${priceManagerCategoryOptions.name}) ASC`
        );

    const existingIds = existing.map((row) => row.id);
    const existingSet = new Set(existingIds);
    const requestedKnownIds = normalizedIds.filter((id) => existingSet.has(id));
    if (requestedKnownIds.length === 0) {
        throw new Error('Category order contains unknown category id');
    }

    // Be resilient to stale UI payloads. If the client sends outdated category IDs,
    // apply order for known IDs and append the remaining server-known IDs in their
    // current relative order instead of failing the entire reorder request.
    const requestedKnownSet = new Set(requestedKnownIds);
    const finalOrderedIds = [
        ...requestedKnownIds,
        ...existingIds.filter((id) => !requestedKnownSet.has(id)),
    ];

    await db.transaction(async (trx) => {
        for (let index = 0; index < finalOrderedIds.length; index += 1) {
            await trx
                .update(priceManagerCategoryOptions)
                .set({ orderIndex: index, updatedAt: new Date() })
                .where(eq(priceManagerCategoryOptions.id, finalOrderedIds[index]));
        }
    });

    return listPriceManagerCategories();
}

export async function deletePriceManagerCategory(id: number): Promise<void> {
    await assertSchemaReady();

    const [current] = await db
        .select({
            id: priceManagerCategoryOptions.id,
            name: priceManagerCategoryOptions.name,
        })
        .from(priceManagerCategoryOptions)
        .where(eq(priceManagerCategoryOptions.id, id))
        .limit(1);

    if (!current) {
        throw new Error('Category not found');
    }

    await db.delete(priceManagerCategoryOptions).where(eq(priceManagerCategoryOptions.id, id));

    await db
        .update(priceCatalogEntries)
        .set({
            category: null,
            updatedAt: new Date(),
        })
        .where(sql`LOWER(COALESCE(${priceCatalogEntries.category}, '')) = LOWER(${current.name})`);
}

// ─── Procedure Name CRUD ─────────────

export interface PriceManagerProcedureNameOption {
    id: number;
    name: string;
    procedure_id: number | null;
    created_at: string;
    updated_at: string;
}

export interface DeletedPriceManagerProcedureNameOption {
    id: number;
    name: string;
    procedure_id: number | null;
}

export async function listPriceManagerProcedureNames(): Promise<PriceManagerProcedureNameOption[]> {
    await assertSchemaReady();

    return db
        .select(priceManagerProcedureNameOptionSelect)
        .from(priceManagerProcedureNameOptions)
        .orderBy(sql`LOWER(${priceManagerProcedureNameOptions.name}) ASC`);
}

export async function createPriceManagerProcedureName(
    name: string,
    procedureId: number | null = null
): Promise<PriceManagerProcedureNameOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Procedure name is required');
    }

    const normalizedProcedureId =
        typeof procedureId === 'number' && Number.isInteger(procedureId) ? procedureId : null;

    const existing = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${trimmed})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${normalizedProcedureId ?? 0}`
            )
        )
        .limit(1);

    if (existing.length > 0) {
        throw new Error('Procedure name already exists');
    }

    const result = await db
        .insert(priceManagerProcedureNameOptions)
        .values({ name: trimmed, procedureId: normalizedProcedureId })
        .returning(priceManagerProcedureNameOptionSelect);

    return result[0];
}

export async function updatePriceManagerProcedureName(
    id: number,
    name: string
): Promise<PriceManagerProcedureNameOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Procedure name is required');
    }

    const oldRow = await db
        .select({
            name: priceManagerProcedureNameOptions.name,
            procedure_id: priceManagerProcedureNameOptions.procedureId,
        })
        .from(priceManagerProcedureNameOptions)
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .limit(1);

    if (oldRow.length === 0) {
        throw new Error('Procedure name option not found');
    }

    const procedureId = oldRow[0].procedure_id;
    const oldName = oldRow[0].name;

    const duplicate = await db
        .select({ id: priceManagerProcedureNameOptions.id })
        .from(priceManagerProcedureNameOptions)
        .where(
            and(
                sql`LOWER(${priceManagerProcedureNameOptions.name}) = LOWER(${trimmed})`,
                sql`COALESCE(${priceManagerProcedureNameOptions.procedureId}, 0) = ${procedureId ?? 0}`,
                ne(priceManagerProcedureNameOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another procedure name with this value already exists');
    }

    const result = await db
        .update(priceManagerProcedureNameOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .returning(priceManagerProcedureNameOptionSelect);

    await db
        .update(priceCatalogEntries)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(sql`LOWER(${priceCatalogEntries.name}) = LOWER(${oldName})`);

    return result[0];
}

export async function deletePriceManagerProcedureName(
    id: number
): Promise<DeletedPriceManagerProcedureNameOption> {
    await assertSchemaReady();

    const [current] = await db
        .select({
            id: priceManagerProcedureNameOptions.id,
            name: priceManagerProcedureNameOptions.name,
            procedure_id: priceManagerProcedureNameOptions.procedureId,
        })
        .from(priceManagerProcedureNameOptions)
        .where(eq(priceManagerProcedureNameOptions.id, id))
        .limit(1);

    if (!current) {
        throw new Error('Procedure name option not found');
    }

    await db
        .delete(priceManagerProcedureNameOptions)
        .where(eq(priceManagerProcedureNameOptions.id, id));

    return current;
}

// ─── Additional Cost Label CRUD ─────────────

export interface PriceManagerAdditionalCostLabelOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export interface PriceManagerSubcategoryOption {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    localized_labels: ManagedTaxonomyLocaleLabels | null;
    order_index: number;
    is_visible: number;
    is_deleted: number;
    created_at: string;
    updated_at: string;
}

export async function listPriceManagerAdditionalCostLabels(): Promise<
    PriceManagerAdditionalCostLabelOption[]
> {
    await assertSchemaReady();

    try {
        return await db
            .select(priceManagerAdditionalCostLabelOptionSelect)
            .from(priceManagerAdditionalCostLabelOptions)
            .orderBy(
                asc(priceManagerAdditionalCostLabelOptions.orderIndex),
                sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) ASC`
            );
    } catch (error) {
        if (!isMissingTableOrColumnError(error, 'price_manager_additional_cost_label_options')) {
            throw error;
        }

        log.warn(
            'Additional cost label options table is unavailable; returning empty option list',
            {
                route: 'schema/price-catalog',
            }
        );
        return [];
    }
}

export async function createPriceManagerAdditionalCostLabel(
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Additional cost label is required');
    }

    // Get-or-create: return existing if label already exists (backwards compat with existing entries)
    const existing = await db
        .select(priceManagerAdditionalCostLabelOptionSelect)
        .from(priceManagerAdditionalCostLabelOptions)
        .where(sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${trimmed})`)
        .limit(1);

    if (existing.length > 0) {
        return existing[0];
    }

    const result = await db
        .insert(priceManagerAdditionalCostLabelOptions)
        .values({
            name: trimmed,
            orderIndex: await getNextAdditionalCostLabelOrderIndex(),
        })
        .returning(priceManagerAdditionalCostLabelOptionSelect);

    return result[0];
}

export async function updatePriceManagerAdditionalCostLabel(
    id: number,
    name: string
): Promise<PriceManagerAdditionalCostLabelOption> {
    await assertSchemaReady();

    const trimmed = name.trim();
    if (!trimmed) {
        throw new Error('Additional cost label is required');
    }

    const duplicate = await db
        .select({ id: priceManagerAdditionalCostLabelOptions.id })
        .from(priceManagerAdditionalCostLabelOptions)
        .where(
            and(
                sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${trimmed})`,
                ne(priceManagerAdditionalCostLabelOptions.id, id)
            )
        )
        .limit(1);

    if (duplicate.length > 0) {
        throw new Error('Another additional cost label with this name already exists');
    }

    const result = await db
        .update(priceManagerAdditionalCostLabelOptions)
        .set({ name: trimmed, updatedAt: new Date() })
        .where(eq(priceManagerAdditionalCostLabelOptions.id, id))
        .returning(priceManagerAdditionalCostLabelOptionSelect);

    if (result.length === 0) {
        throw new Error('Additional cost label not found');
    }

    return result[0];
}

export async function upsertPriceManagerAdditionalCostLabelOption(
    name: string | null | undefined
): Promise<void> {
    await assertSchemaReady();

    const normalized = name?.trim();
    if (!normalized) return;

    const existing = await db
        .select({ id: priceManagerAdditionalCostLabelOptions.id })
        .from(priceManagerAdditionalCostLabelOptions)
        .where(sql`LOWER(${priceManagerAdditionalCostLabelOptions.name}) = LOWER(${normalized})`)
        .limit(1);

    if (existing[0]) {
        await db
            .update(priceManagerAdditionalCostLabelOptions)
            .set({ updatedAt: new Date() })
            .where(eq(priceManagerAdditionalCostLabelOptions.id, existing[0].id));
        return;
    }

    await db.insert(priceManagerAdditionalCostLabelOptions).values({
        name: normalized,
        orderIndex: await getNextAdditionalCostLabelOrderIndex(),
    });
}

export async function listPriceManagerSubcategories(): Promise<PriceManagerSubcategoryOption[]> {
    await assertSchemaReady();

    return db
        .select(priceManagerSubcategoryOptionSelect)
        .from(priceManagerSubcategoryOptions)
        .where(eq(priceManagerSubcategoryOptions.isDeleted, 0))
        .orderBy(
            asc(priceManagerSubcategoryOptions.orderIndex),
            sql`LOWER(${priceManagerSubcategoryOptions.name}) ASC`
        );
}

export async function createPriceManagerSubcategory(input: {
    name: string;
    description?: string | null;
    isVisible?: boolean;
    localizedLabels?: ManagedTaxonomyLocaleLabels | null;
}): Promise<PriceManagerSubcategoryOption> {
    await assertSchemaReady();

    const trimmedName = input.name.trim();
    if (!trimmedName) {
        throw new Error('Subcategory name is required');
    }

    const duplicate = await db
        .select({ id: priceManagerSubcategoryOptions.id })
        .from(priceManagerSubcategoryOptions)
        .where(
            and(
                sql`LOWER(${priceManagerSubcategoryOptions.name}) = LOWER(${trimmedName})`,
                eq(priceManagerSubcategoryOptions.isDeleted, 0)
            )
        )
        .limit(1);
    if (duplicate.length > 0) {
        throw new Error('Subcategory with this name already exists');
    }

    const baseSlug = slugifySubcategoryName(trimmedName) || `subcategory-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existingSlug = await db
            .select({ id: priceManagerSubcategoryOptions.id })
            .from(priceManagerSubcategoryOptions)
            .where(eq(priceManagerSubcategoryOptions.slug, slug))
            .limit(1);
        if (existingSlug.length === 0) break;
        suffix += 1;
        slug = `${baseSlug}-${suffix}`;
    }

    const [result] = await db
        .insert(priceManagerSubcategoryOptions)
        .values({
            name: trimmedName,
            slug,
            description: input.description?.trim() || null,
            localizedLabels: normalizeManagedTaxonomyLabels(input.localizedLabels),
            isVisible: input.isVisible === false ? 0 : 1,
            orderIndex: await getNextSubcategoryOrderIndex(),
        })
        .returning(priceManagerSubcategoryOptionSelect);

    return result;
}

export async function updatePriceManagerSubcategory(
    id: number,
    input: {
        name: string;
        description?: string | null;
        isVisible?: boolean;
        localizedLabels?: ManagedTaxonomyLocaleLabels | null;
    }
): Promise<PriceManagerSubcategoryOption> {
    await assertSchemaReady();

    const trimmedName = input.name.trim();
    if (!trimmedName) {
        throw new Error('Subcategory name is required');
    }

    const duplicate = await db
        .select({ id: priceManagerSubcategoryOptions.id })
        .from(priceManagerSubcategoryOptions)
        .where(
            and(
                sql`LOWER(${priceManagerSubcategoryOptions.name}) = LOWER(${trimmedName})`,
                ne(priceManagerSubcategoryOptions.id, id),
                eq(priceManagerSubcategoryOptions.isDeleted, 0)
            )
        )
        .limit(1);
    if (duplicate.length > 0) {
        throw new Error('Another subcategory with this name already exists');
    }

    const [current] = await db
        .select({
            id: priceManagerSubcategoryOptions.id,
            oldName: priceManagerSubcategoryOptions.name,
            slug: priceManagerSubcategoryOptions.slug,
        })
        .from(priceManagerSubcategoryOptions)
        .where(eq(priceManagerSubcategoryOptions.id, id))
        .limit(1);
    if (!current) {
        throw new Error('Subcategory not found');
    }

    const baseSlug = slugifySubcategoryName(trimmedName) || current.slug;
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existingSlug = await db
            .select({ id: priceManagerSubcategoryOptions.id })
            .from(priceManagerSubcategoryOptions)
            .where(
                and(
                    eq(priceManagerSubcategoryOptions.slug, slug),
                    ne(priceManagerSubcategoryOptions.id, id)
                )
            )
            .limit(1);
        if (existingSlug.length === 0) break;
        suffix += 1;
        slug = `${baseSlug}-${suffix}`;
    }

    const [result] = await db
        .update(priceManagerSubcategoryOptions)
        .set({
            name: trimmedName,
            slug,
            description: input.description?.trim() || null,
            localizedLabels: normalizeManagedTaxonomyLabels(input.localizedLabels),
            isVisible: input.isVisible === false ? 0 : 1,
            updatedAt: new Date(),
        })
        .where(eq(priceManagerSubcategoryOptions.id, id))
        .returning(priceManagerSubcategoryOptionSelect);

    await db
        .update(priceCatalogEntries)
        .set({
            subcategory: trimmedName,
            updatedAt: new Date(),
        })
        .where(eq(priceCatalogEntries.subcategoryId, id));

    await db
        .update(procedures)
        .set({
            subcategory: trimmedName,
            updatedAt: new Date(),
        })
        .where(sql`LOWER(${procedures.subcategory}) = LOWER(${current.oldName})`);

    return result;
}

export async function deletePriceManagerSubcategory(
    id: number,
    replacementSubcategoryId?: number | null
): Promise<void> {
    await assertSchemaReady();

    const [current] = await db
        .select({
            id: priceManagerSubcategoryOptions.id,
            name: priceManagerSubcategoryOptions.name,
        })
        .from(priceManagerSubcategoryOptions)
        .where(
            and(
                eq(priceManagerSubcategoryOptions.id, id),
                eq(priceManagerSubcategoryOptions.isDeleted, 0)
            )
        )
        .limit(1);

    if (!current) {
        throw new Error('Subcategory not found');
    }

    if (replacementSubcategoryId != null && replacementSubcategoryId === id) {
        throw new Error('Replacement subcategory must be different from the deleted one');
    }

    let replacement: {
        id: number;
        name: string;
    } | null = null;

    if (replacementSubcategoryId != null) {
        const [replacementRow] = await db
            .select({
                id: priceManagerSubcategoryOptions.id,
                name: priceManagerSubcategoryOptions.name,
            })
            .from(priceManagerSubcategoryOptions)
            .where(
                and(
                    eq(priceManagerSubcategoryOptions.id, replacementSubcategoryId),
                    eq(priceManagerSubcategoryOptions.isDeleted, 0)
                )
            )
            .limit(1);

        if (!replacementRow) {
            throw new Error('Replacement subcategory not found');
        }

        replacement = replacementRow;
    }

    await db
        .update(priceCatalogEntries)
        .set({
            subcategory: replacement?.name ?? null,
            subcategoryId: replacement?.id ?? null,
            updatedAt: new Date(),
        })
        .where(
            or(
                eq(priceCatalogEntries.subcategoryId, id),
                sql`LOWER(COALESCE(${priceCatalogEntries.subcategory}, '')) = LOWER(${current.name})`
            )
        );

    await db
        .update(procedures)
        .set({
            subcategory: replacement?.name ?? null,
            updatedAt: new Date(),
        })
        .where(sql`LOWER(COALESCE(${procedures.subcategory}, '')) = LOWER(${current.name})`);

    await db
        .update(priceManagerSubcategoryOptions)
        .set({
            isDeleted: 1,
            updatedAt: new Date(),
        })
        .where(eq(priceManagerSubcategoryOptions.id, id));
}

export async function reorderPriceManagerSubcategories(
    ids: number[]
): Promise<PriceManagerSubcategoryOption[]> {
    await assertSchemaReady();

    const normalizedIds = ids.filter((id) => Number.isInteger(id) && id > 0);
    if (normalizedIds.length === 0 || normalizedIds.length !== ids.length) {
        throw new Error('Invalid subcategory order payload');
    }

    const uniqueIds = new Set(normalizedIds);
    if (uniqueIds.size !== normalizedIds.length) {
        throw new Error('Subcategory order contains duplicates');
    }

    const existing = await db
        .select({ id: priceManagerSubcategoryOptions.id })
        .from(priceManagerSubcategoryOptions)
        .where(eq(priceManagerSubcategoryOptions.isDeleted, 0))
        .orderBy(
            asc(priceManagerSubcategoryOptions.orderIndex),
            sql`LOWER(${priceManagerSubcategoryOptions.name}) ASC`
        );

    const existingIds = existing.map((row) => row.id);
    const existingSet = new Set(existingIds);
    const requestedKnownIds = normalizedIds.filter((id) => existingSet.has(id));
    if (requestedKnownIds.length === 0) {
        throw new Error('Subcategory order contains unknown subcategory id');
    }

    // Resilient to stale UI payloads: apply order for known IDs and append any
    // remaining server-known IDs in their current relative order (mirrors the
    // categories reorder behaviour which handles partial/outdated client state).
    const requestedKnownSet = new Set(requestedKnownIds);
    const finalOrderedIds = [
        ...requestedKnownIds,
        ...existingIds.filter((id) => !requestedKnownSet.has(id)),
    ];

    await db.transaction(async (trx) => {
        for (let index = 0; index < finalOrderedIds.length; index += 1) {
            await trx
                .update(priceManagerSubcategoryOptions)
                .set({ orderIndex: index, updatedAt: new Date() })
                .where(eq(priceManagerSubcategoryOptions.id, finalOrderedIds[index]));
        }
    });

    return listPriceManagerSubcategories();
}
