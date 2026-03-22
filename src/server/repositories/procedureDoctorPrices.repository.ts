import { db, query } from '@/db/drizzle';
import { staff, priceCatalogDoctorOverrides, priceCatalogEntries, procedures } from '@/db/schema';
import { eq, and, or, sql, asc } from 'drizzle-orm';

let procedureDoctorPricingSchemaReadyPromise: Promise<void> | null = null;
let procedureDoctorPricingSchemaSnapshotPromise: Promise<ProcedureDoctorPricingSchemaSnapshot> | null =
    null;

const PROCEDURE_DOCTOR_PRICING_REQUIRED_COLUMNS: Record<string, string[]> = {
    staff: [
        'id',
        'name',
        'title',
        'specialization',
        'image_url',
        'is_active',
        'is_doctor',
        'order_index',
        'created_at',
        'updated_at',
    ],
    procedures: ['id', 'name', 'slug', 'category'],
    price_catalog_entries: [
        'id',
        'procedure_id',
        'name',
        'slug',
        'category',
        'is_archived',
        'price',
        'price_text',
        'pricing_config',
    ],
    price_catalog_doctor_overrides: [
        'id',
        'price_catalog_entry_id',
        'procedure_id',
        'staff_id',
        'price',
        'price_text',
        'pricing_config',
    ],
};

const PROCEDURE_DOCTOR_PRICING_OPTIONAL_COMPAT_COLUMNS: Record<string, string[]> = {
    staff_procedures: ['staff_id', 'procedure_id'],
    price_catalog_entry_staff: ['price_catalog_entry_id', 'staff_id'],
};

type TableColumnsMap = Map<string, Set<string>>;

type ProcedureDoctorPricingSchemaSnapshot = {
    existingTables: Set<string>;
    columnsByTable: TableColumnsMap;
};

async function loadProcedureDoctorPricingSchemaSnapshot(tableNames: string[]) {
    const tablesResult = await query<{ table_name: string }>(
        `
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name = ANY($1::text[])
        `,
        [tableNames]
    );

    const existingTables = new Set(
        tablesResult.rows.map((row) => row.table_name).filter((name): name is string => !!name)
    );

    const columnsResult = await query<{ table_name: string; column_name: string }>(
        `
            SELECT table_name, column_name
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = ANY($1::text[])
        `,
        [tableNames]
    );

    const columnsByTable = new Map<string, Set<string>>();

    for (const row of columnsResult.rows) {
        if (!row.table_name || !row.column_name) {
            continue;
        }

        const tableColumns = columnsByTable.get(row.table_name) ?? new Set<string>();
        tableColumns.add(row.column_name);
        columnsByTable.set(row.table_name, tableColumns);
    }

    return { existingTables, columnsByTable };
}

async function getProcedureDoctorPricingSchemaSnapshot(): Promise<ProcedureDoctorPricingSchemaSnapshot> {
    if (!procedureDoctorPricingSchemaSnapshotPromise) {
        const schemaTables = Array.from(
            new Set([
                ...Object.keys(PROCEDURE_DOCTOR_PRICING_REQUIRED_COLUMNS),
                ...Object.keys(PROCEDURE_DOCTOR_PRICING_OPTIONAL_COMPAT_COLUMNS),
            ])
        );

        procedureDoctorPricingSchemaSnapshotPromise = loadProcedureDoctorPricingSchemaSnapshot(
            schemaTables
        ).catch((error) => {
            procedureDoctorPricingSchemaSnapshotPromise = null;
            throw error;
        });
    }

    return procedureDoctorPricingSchemaSnapshotPromise;
}

function findMissingColumns(
    columnsByTable: TableColumnsMap,
    tableName: string,
    expectedColumns: string[]
) {
    const existingColumns = columnsByTable.get(tableName) ?? new Set<string>();
    return expectedColumns.filter((columnName) => !existingColumns.has(columnName));
}

function hasCompatibleTable(
    snapshot: ProcedureDoctorPricingSchemaSnapshot,
    tableName: keyof typeof PROCEDURE_DOCTOR_PRICING_OPTIONAL_COMPAT_COLUMNS
) {
    if (!snapshot.existingTables.has(tableName)) {
        return false;
    }

    return (
        findMissingColumns(
            snapshot.columnsByTable,
            tableName,
            PROCEDURE_DOCTOR_PRICING_OPTIONAL_COMPAT_COLUMNS[tableName]
        ).length === 0
    );
}

export async function assertProcedureDoctorPricingSchemaReady() {
    if (!procedureDoctorPricingSchemaReadyPromise) {
        procedureDoctorPricingSchemaReadyPromise = (async () => {
            const requiredTables = Object.keys(PROCEDURE_DOCTOR_PRICING_REQUIRED_COLUMNS);
            const { existingTables, columnsByTable } =
                await getProcedureDoctorPricingSchemaSnapshot();

            const missingRequiredTables = requiredTables.filter(
                (tableName) => !existingTables.has(tableName)
            );

            const missingRequiredColumns = requiredTables.flatMap((tableName) =>
                findMissingColumns(
                    columnsByTable,
                    tableName,
                    PROCEDURE_DOCTOR_PRICING_REQUIRED_COLUMNS[tableName]
                ).map((columnName) => `${tableName}.${columnName}`)
            );

            if (missingRequiredTables.length > 0 || missingRequiredColumns.length > 0) {
                throw new Error(
                    [
                        'Procedure doctor pricing schema is not ready. Apply migrations before serving traffic.',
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
        })().catch((error) => {
            procedureDoctorPricingSchemaReadyPromise = null;
            throw error;
        });
    }

    await procedureDoctorPricingSchemaReadyPromise;
}

export interface ProcedureDoctorPriceRecord {
    id: number;
    price_catalog_entry_id: number;
    procedure_id: number;
    linked_procedure_id: number | null;
    staff_id: number;
    price: number;
    price_text: string | null;
    pricing_config: unknown;
    price_mode: 'exact' | 'range';
    price_range_min: number | null;
    price_range_max: number | null;
    created_at: string;
    updated_at: string;
    procedure_name: string;
    procedure_slug: string | null;
    procedure_category: string | null;
    default_price: number | null;
    default_price_text: string | null;
    default_pricing_config: unknown;
    staff_name: string;
    staff_title: string | null;
}

// Shared select fields for doctor override queries
const doctorOverrideSelect = {
    id: priceCatalogDoctorOverrides.id,
    price_catalog_entry_id: priceCatalogDoctorOverrides.priceCatalogEntryId,
    procedure_id:
        sql<number>`COALESCE(${priceCatalogDoctorOverrides.procedureId}, ${priceCatalogEntries.id})`.as(
            'procedure_id'
        ),
    linked_procedure_id: priceCatalogDoctorOverrides.procedureId,
    staff_id: priceCatalogDoctorOverrides.staffId,
    price: sql<number>`${priceCatalogDoctorOverrides.price}::float8`.as('price'),
    price_text: priceCatalogDoctorOverrides.priceText,
    pricing_config: priceCatalogDoctorOverrides.pricingConfig,
    price_mode: sql<string>`COALESCE(${priceCatalogDoctorOverrides.priceMode}, 'exact')`.as(
        'price_mode'
    ),
    price_range_min: sql<number | null>`${priceCatalogDoctorOverrides.priceRangeMin}::float8`.as(
        'price_range_min'
    ),
    price_range_max: sql<number | null>`${priceCatalogDoctorOverrides.priceRangeMax}::float8`.as(
        'price_range_max'
    ),
    created_at: priceCatalogDoctorOverrides.createdAt,
    updated_at: priceCatalogDoctorOverrides.updatedAt,
    procedure_name:
        sql<string>`COALESCE(${priceCatalogEntries.procedureName}, ${procedures.name}, ${priceCatalogEntries.name})`.as(
            'procedure_name'
        ),
    procedure_slug: sql<
        string | null
    >`COALESCE(${procedures.slug}, ${priceCatalogEntries.slug})`.as('procedure_slug'),
    procedure_category: sql<
        string | null
    >`COALESCE(${procedures.category}, ${priceCatalogEntries.category})`.as('procedure_category'),
    default_price: sql<number | null>`${priceCatalogEntries.price}::float8`.as('default_price'),
    default_price_text: priceCatalogEntries.priceText,
    default_pricing_config: priceCatalogEntries.pricingConfig,
    staff_name: staff.name,
    staff_title: staff.title,
};

function buildDoctorOverrideBaseQuery() {
    return db
        .select(doctorOverrideSelect)
        .from(priceCatalogDoctorOverrides)
        .leftJoin(procedures, eq(procedures.id, priceCatalogDoctorOverrides.procedureId))
        .innerJoin(
            priceCatalogEntries,
            eq(priceCatalogEntries.id, priceCatalogDoctorOverrides.priceCatalogEntryId)
        )
        .innerJoin(staff, eq(staff.id, priceCatalogDoctorOverrides.staffId));
}

export async function listPricingDoctors() {
    await assertProcedureDoctorPricingSchemaReady();

    const schemaSnapshot = await getProcedureDoctorPricingSchemaSnapshot();
    const supportsLegacyStaffProcedures = hasCompatibleTable(schemaSnapshot, 'staff_procedures');
    const supportsEntryStaffAssignments = hasCompatibleTable(
        schemaSnapshot,
        'price_catalog_entry_staff'
    );

    const rows = await db
        .select({
            id: staff.id,
            name: staff.name,
            title: staff.title,
            specialization: staff.specialization,
            image_url: staff.imageUrl,
            is_active: staff.isActive,
            order_index: staff.orderIndex,
            created_at: staff.createdAt,
            updated_at: staff.updatedAt,
        })
        .from(staff)
        .where(and(eq(staff.isActive, 1), eq(staff.isDoctor, 1)))
        .orderBy(asc(staff.orderIndex), asc(staff.name));

    if (rows.length === 0) {
        return [];
    }

    const staffIds = rows.map((row) => row.id);

    const overrideCountsResult = await query<{ staff_id: number; override_count: number }>(
        `
            SELECT pcdo.staff_id, COUNT(*)::int AS override_count
            FROM price_catalog_doctor_overrides pcdo
            INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
            WHERE pcdo.staff_id = ANY($1::int[])
              AND pce.is_archived = 0
            GROUP BY pcdo.staff_id
        `,
        [staffIds]
    );

    const procedureCountSources = [
        `
            SELECT pcdo.staff_id, COALESCE(pcdo.procedure_id, pce.procedure_id) AS procedure_id
            FROM price_catalog_doctor_overrides pcdo
            INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
            WHERE pcdo.staff_id = ANY($1::int[])
              AND pce.is_archived = 0
              AND COALESCE(pcdo.procedure_id, pce.procedure_id) IS NOT NULL
        `,
    ];

    if (supportsLegacyStaffProcedures) {
        procedureCountSources.push(`
            SELECT sp.staff_id, sp.procedure_id
            FROM staff_procedures sp
            INNER JOIN price_catalog_entries pce ON pce.procedure_id = sp.procedure_id
            WHERE sp.staff_id = ANY($1::int[])
              AND pce.is_archived = 0
        `);
    }

    if (supportsEntryStaffAssignments) {
        procedureCountSources.push(`
            SELECT pces.staff_id, pce.procedure_id
            FROM price_catalog_entry_staff pces
            INNER JOIN price_catalog_entries pce ON pce.id = pces.price_catalog_entry_id
            WHERE pces.staff_id = ANY($1::int[])
              AND pce.is_archived = 0
              AND pce.procedure_id IS NOT NULL
        `);
    }

    const procedureCountsResult = await query<{ staff_id: number; procedure_count: number }>(
        `
            SELECT visible.staff_id, COUNT(DISTINCT visible.procedure_id)::int AS procedure_count
            FROM (
                ${procedureCountSources.join('\nUNION\n')}
            ) visible
            GROUP BY visible.staff_id
        `,
        [staffIds]
    );

    const overrideCountsByStaffId = new Map<number, number>(
        overrideCountsResult.rows.map((row) => [row.staff_id, Number(row.override_count ?? 0)])
    );
    const procedureCountsByStaffId = new Map<number, number>(
        procedureCountsResult.rows.map((row) => [row.staff_id, Number(row.procedure_count ?? 0)])
    );

    return rows.map((row) => ({
        ...row,
        override_count: overrideCountsByStaffId.get(row.id) ?? 0,
        procedure_count: procedureCountsByStaffId.get(row.id) ?? 0,
    }));
}

async function resolvePriceCatalogEntryForProcedureOrEntryId(identifier: number) {
    await assertProcedureDoctorPricingSchemaReady();

    const rows = await db
        .select({
            id: priceCatalogEntries.id,
            procedure_id: priceCatalogEntries.procedureId,
        })
        .from(priceCatalogEntries)
        .where(
            or(
                eq(priceCatalogEntries.id, identifier),
                eq(priceCatalogEntries.procedureId, identifier)
            )
        )
        .orderBy(sql`CASE WHEN ${priceCatalogEntries.id} = ${identifier} THEN 0 ELSE 1 END`)
        .limit(1);

    return rows[0] ?? null;
}

export async function listProcedureDoctorPrices(filters?: {
    staffId?: number;
    procedureId?: number;
}) {
    await assertProcedureDoctorPricingSchemaReady();

    const conditions = [];

    if (typeof filters?.staffId === 'number') {
        conditions.push(eq(priceCatalogDoctorOverrides.staffId, filters.staffId));
    }

    if (typeof filters?.procedureId === 'number') {
        conditions.push(
            or(
                eq(priceCatalogDoctorOverrides.procedureId, filters.procedureId),
                eq(priceCatalogDoctorOverrides.priceCatalogEntryId, filters.procedureId)
            )!
        );
    }

    const q = buildDoctorOverrideBaseQuery();
    const orderClauses = [
        asc(staff.orderIndex),
        asc(staff.name),
        asc(procedures.category),
        asc(procedures.name),
    ];

    const rows =
        conditions.length > 0
            ? await q.where(and(...conditions)).orderBy(...orderClauses)
            : await q.orderBy(...orderClauses);

    return rows as unknown as ProcedureDoctorPriceRecord[];
}

export async function findProcedureDoctorPriceById(id: number) {
    await assertProcedureDoctorPricingSchemaReady();

    const rows = await buildDoctorOverrideBaseQuery()
        .where(eq(priceCatalogDoctorOverrides.id, id))
        .limit(1);

    return (rows[0] as unknown as ProcedureDoctorPriceRecord) ?? null;
}

export async function findProcedureDoctorPriceForStaffAndProcedure(
    staffId: number,
    procedureId: number
) {
    await assertProcedureDoctorPricingSchemaReady();

    const rows = await buildDoctorOverrideBaseQuery()
        .where(
            and(
                eq(priceCatalogDoctorOverrides.staffId, staffId),
                or(
                    eq(priceCatalogDoctorOverrides.procedureId, procedureId),
                    eq(priceCatalogDoctorOverrides.priceCatalogEntryId, procedureId)
                )
            )
        )
        .limit(1);

    return (rows[0] as unknown as ProcedureDoctorPriceRecord) ?? null;
}

export async function createProcedureDoctorPrice(input: {
    procedureId: number;
    staffId: number;
    price: number;
    priceText: string | null;
    pricingConfig: unknown;
    priceMode?: 'exact' | 'range';
    priceRangeMin?: number | null;
    priceRangeMax?: number | null;
}) {
    await assertProcedureDoctorPricingSchemaReady();

    const targetCatalogEntry = await resolvePriceCatalogEntryForProcedureOrEntryId(
        input.procedureId
    );
    if (!targetCatalogEntry) {
        throw new Error('Price catalog entry not found for procedure');
    }

    const [row] = await db
        .insert(priceCatalogDoctorOverrides)
        .values({
            priceCatalogEntryId: targetCatalogEntry.id,
            procedureId: targetCatalogEntry.procedure_id,
            staffId: input.staffId,
            price: String(input.price),
            priceText: input.priceText,
            pricingConfig: input.pricingConfig ?? null,
            priceMode: input.priceMode ?? 'exact',
            priceRangeMin: input.priceRangeMin != null ? String(input.priceRangeMin) : null,
            priceRangeMax: input.priceRangeMax != null ? String(input.priceRangeMax) : null,
        })
        .returning({ id: priceCatalogDoctorOverrides.id });

    return row?.id ?? null;
}

export async function updateProcedureDoctorPrice(
    id: number,
    input: {
        procedureId: number;
        staffId: number;
        price: number;
        priceText: string | null;
        pricingConfig: unknown;
        priceMode?: 'exact' | 'range';
        priceRangeMin?: number | null;
        priceRangeMax?: number | null;
    }
) {
    await assertProcedureDoctorPricingSchemaReady();

    const targetCatalogEntry = await resolvePriceCatalogEntryForProcedureOrEntryId(
        input.procedureId
    );
    if (!targetCatalogEntry) {
        throw new Error('Price catalog entry not found for procedure');
    }

    await db
        .update(priceCatalogDoctorOverrides)
        .set({
            priceCatalogEntryId: targetCatalogEntry.id,
            procedureId: targetCatalogEntry.procedure_id,
            staffId: input.staffId,
            price: String(input.price),
            priceText: input.priceText,
            pricingConfig: input.pricingConfig ?? null,
            priceMode: input.priceMode ?? 'exact',
            priceRangeMin: input.priceRangeMin != null ? String(input.priceRangeMin) : null,
            priceRangeMax: input.priceRangeMax != null ? String(input.priceRangeMax) : null,
            updatedAt: new Date(),
        })
        .where(eq(priceCatalogDoctorOverrides.id, id));
}

export async function deleteProcedureDoctorPrice(id: number) {
    await assertProcedureDoctorPricingSchemaReady();
    await db.delete(priceCatalogDoctorOverrides).where(eq(priceCatalogDoctorOverrides.id, id));
}
