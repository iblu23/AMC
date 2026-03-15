import { query } from '@/db/drizzle';
import {
    deleteLegacyDoctorPriceOverride,
    ensurePriceCatalogReady,
    upsertLegacyDoctorPriceOverride,
} from '@/server/repositories/priceCatalog.repository';

export interface ProcedureDoctorPriceRecord {
    id: number;
    price_catalog_entry_id: number;
    procedure_id: number;
    staff_id: number;
    price: number;
    price_text: string | null;
    pricing_config: unknown;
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

export async function listPricingDoctors() {
    await ensurePriceCatalogReady();

    const { rows } = await query(
        `SELECT
            s.id,
            s.name,
            s.title,
            s.specialization,
            s.image_url,
            s.is_active,
            s.order_index,
            s.created_at,
            s.updated_at,
            COALESCE(override_counts.override_count, 0)::int AS override_count,
            COALESCE(visible_procedures.procedure_count, 0)::int AS procedure_count
         FROM staff s
            LEFT JOIN LATERAL (
                SELECT COUNT(*)::int AS override_count
                FROM price_catalog_doctor_overrides pcdo
                INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
                WHERE pcdo.staff_id = s.id
                  AND pce.is_archived = 0
            ) override_counts ON TRUE
            LEFT JOIN LATERAL (
                SELECT COUNT(DISTINCT visible.procedure_id)::int AS procedure_count
                FROM (
                    SELECT sp.procedure_id
                    FROM staff_procedures sp
                    INNER JOIN price_catalog_entries pce ON pce.procedure_id = sp.procedure_id
                    WHERE sp.staff_id = s.id
                      AND pce.is_archived = 0
                    UNION
                    SELECT pcdo.procedure_id
                    FROM price_catalog_doctor_overrides pcdo
                    INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
                    WHERE pcdo.staff_id = s.id
                      AND pce.is_archived = 0
                ) visible
            ) visible_procedures ON TRUE
         WHERE s.is_active = 1 AND s.is_doctor = 1
         ORDER BY s.order_index ASC, s.name ASC`
    );

    return rows;
}

async function resolvePriceCatalogEntryIdForProcedure(procedureId: number) {
    await ensurePriceCatalogReady();

    const { rows } = await query<{ id: number }>(
        `SELECT id
         FROM price_catalog_entries
         WHERE procedure_id = $1
         LIMIT 1`,
        [procedureId]
    );

    return rows[0]?.id ?? null;
}

export async function listProcedureDoctorPrices(filters?: {
    staffId?: number;
    procedureId?: number;
}) {
    await ensurePriceCatalogReady();

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (typeof filters?.staffId === 'number') {
        params.push(filters.staffId);
        conditions.push(`pcdo.staff_id = $${params.length}`);
    }

    if (typeof filters?.procedureId === 'number') {
        params.push(filters.procedureId);
        conditions.push(`pcdo.procedure_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            pcdo.id,
            pcdo.price_catalog_entry_id,
            pcdo.procedure_id,
            pcdo.staff_id,
            pcdo.price::float8 AS price,
            pcdo.price_text,
            pcdo.pricing_config,
            pcdo.created_at,
            pcdo.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            pce.price::float8 AS default_price,
            pce.price_text AS default_price_text,
            pce.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM price_catalog_doctor_overrides pcdo
         INNER JOIN procedures p ON p.id = pcdo.procedure_id
         INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
         INNER JOIN staff s ON s.id = pcdo.staff_id
         ${whereClause}
         ORDER BY s.order_index ASC, s.name ASC, p.category ASC NULLS LAST, p.name ASC`,
        params
    );

    return rows;
}

export async function findProcedureDoctorPriceById(id: number) {
    await ensurePriceCatalogReady();

    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            pcdo.id,
            pcdo.price_catalog_entry_id,
            pcdo.procedure_id,
            pcdo.staff_id,
            pcdo.price::float8 AS price,
            pcdo.price_text,
            pcdo.pricing_config,
            pcdo.created_at,
            pcdo.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            pce.price::float8 AS default_price,
            pce.price_text AS default_price_text,
            pce.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM price_catalog_doctor_overrides pcdo
         INNER JOIN procedures p ON p.id = pcdo.procedure_id
         INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
         INNER JOIN staff s ON s.id = pcdo.staff_id
         WHERE pcdo.id = $1
         LIMIT 1`,
        [id]
    );

    return rows[0] ?? null;
}

export async function findProcedureDoctorPriceForStaffAndProcedure(
    staffId: number,
    procedureId: number
) {
    await ensurePriceCatalogReady();

    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            pcdo.id,
            pcdo.price_catalog_entry_id,
            pcdo.procedure_id,
            pcdo.staff_id,
            pcdo.price::float8 AS price,
            pcdo.price_text,
            pcdo.pricing_config,
            pcdo.created_at,
            pcdo.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            pce.price::float8 AS default_price,
            pce.price_text AS default_price_text,
            pce.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM price_catalog_doctor_overrides pcdo
         INNER JOIN procedures p ON p.id = pcdo.procedure_id
         INNER JOIN price_catalog_entries pce ON pce.id = pcdo.price_catalog_entry_id
         INNER JOIN staff s ON s.id = pcdo.staff_id
         WHERE pcdo.staff_id = $1 AND pcdo.procedure_id = $2
         LIMIT 1`,
        [staffId, procedureId]
    );

    return rows[0] ?? null;
}

export async function createProcedureDoctorPrice(input: {
    procedureId: number;
    staffId: number;
    price: number;
    priceText: string | null;
    pricingConfig: unknown;
}) {
    await ensurePriceCatalogReady();

    const priceCatalogEntryId = await resolvePriceCatalogEntryIdForProcedure(input.procedureId);
    if (!priceCatalogEntryId) {
        throw new Error('Price catalog entry not found for procedure');
    }

    const { rows } = await query<{ id: number }>(
        `INSERT INTO price_catalog_doctor_overrides (
            price_catalog_entry_id,
            procedure_id,
            staff_id,
            price,
            price_text,
            pricing_config,
            created_at,
            updated_at
         )
            VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id`,
        [
            priceCatalogEntryId,
            input.procedureId,
            input.staffId,
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
        ]
    );

    await upsertLegacyDoctorPriceOverride(input);

    return rows[0]?.id ?? null;
}

export async function updateProcedureDoctorPrice(
    id: number,
    input: {
        procedureId: number;
        staffId: number;
        price: number;
        priceText: string | null;
        pricingConfig: unknown;
    }
) {
    await ensurePriceCatalogReady();

    const priceCatalogEntryId = await resolvePriceCatalogEntryIdForProcedure(input.procedureId);
    if (!priceCatalogEntryId) {
        throw new Error('Price catalog entry not found for procedure');
    }

    await query(
        `UPDATE price_catalog_doctor_overrides
         SET price_catalog_entry_id = $1,
             procedure_id = $2,
             staff_id = $3,
             price = $4,
             price_text = $5,
             pricing_config = $6,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $7`,
        [
            priceCatalogEntryId,
            input.procedureId,
            input.staffId,
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
            id,
        ]
    );

    await upsertLegacyDoctorPriceOverride(input);
}

export async function deleteProcedureDoctorPrice(id: number) {
    await ensurePriceCatalogReady();

    const existing = await findProcedureDoctorPriceById(id);

    await query('DELETE FROM price_catalog_doctor_overrides WHERE id = $1', [id]);

    if (existing) {
        await deleteLegacyDoctorPriceOverride({
            procedureId: existing.procedure_id,
            staffId: existing.staff_id,
        });
    }
}
