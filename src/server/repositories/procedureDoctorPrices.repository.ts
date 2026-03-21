import { db } from '@/db/drizzle';
import { staff, priceCatalogDoctorOverrides, priceCatalogEntries, procedures } from '@/db/schema';
import { eq, and, or, sql, asc } from 'drizzle-orm';
import { ensurePriceCatalogReady } from '@/server/repositories/priceCatalog.repository';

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
    procedure_name: sql<string>`COALESCE(${procedures.name}, ${priceCatalogEntries.name})`.as(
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
    await ensurePriceCatalogReady();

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
            override_count: sql<number>`COALESCE((
                SELECT COUNT(*)::int
                FROM price_catalog_doctor_overrides pcdo
                INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
                WHERE pcdo.staff_id = ${staff.id}
                  AND pce.is_archived = 0
            ), 0)`.as('override_count'),
            procedure_count: sql<number>`COALESCE((
                SELECT COUNT(DISTINCT visible.procedure_id)::int
                FROM (
                    SELECT sp.procedure_id
                    FROM staff_procedures sp
                    INNER JOIN price_catalog_entries pce ON pce.procedure_id = sp.procedure_id
                    WHERE sp.staff_id = ${staff.id}
                      AND pce.is_archived = 0
                    UNION
                    SELECT pcdo2.procedure_id
                    FROM price_catalog_doctor_overrides pcdo2
                    INNER JOIN price_catalog_entries pce ON pce.id = pcdo2.price_catalog_entry_id
                    WHERE pcdo2.staff_id = ${staff.id}
                      AND pce.is_archived = 0
                ) visible
            ), 0)`.as('procedure_count'),
        })
        .from(staff)
        .where(
            and(
                eq(staff.isActive, 1),
                sql`(
                    ${staff.isDoctor} = 1
                    OR EXISTS (
                        SELECT 1 FROM staff_procedures sp_any
                        WHERE sp_any.staff_id = ${staff.id}
                    )
                    OR COALESCE((
                        SELECT COUNT(*)::int
                        FROM price_catalog_doctor_overrides pcdo3
                        INNER JOIN price_catalog_entries pce ON pce.id = pcdo3.price_catalog_entry_id
                        WHERE pcdo3.staff_id = ${staff.id}
                          AND pce.is_archived = 0
                    ), 0) > 0
                )`
            )
        )
        .orderBy(asc(staff.orderIndex), asc(staff.name));

    return rows;
}

async function resolvePriceCatalogEntryForProcedureOrEntryId(identifier: number) {
    await ensurePriceCatalogReady();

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
    await ensurePriceCatalogReady();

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
    await ensurePriceCatalogReady();

    const rows = await buildDoctorOverrideBaseQuery()
        .where(eq(priceCatalogDoctorOverrides.id, id))
        .limit(1);

    return (rows[0] as unknown as ProcedureDoctorPriceRecord) ?? null;
}

export async function findProcedureDoctorPriceForStaffAndProcedure(
    staffId: number,
    procedureId: number
) {
    await ensurePriceCatalogReady();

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
    await ensurePriceCatalogReady();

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
    await ensurePriceCatalogReady();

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
    await ensurePriceCatalogReady();
    await db.delete(priceCatalogDoctorOverrides).where(eq(priceCatalogDoctorOverrides.id, id));
}
