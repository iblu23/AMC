import { query } from '@/db/drizzle';

export interface ProcedureDoctorPriceRecord {
    id: number;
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
            COALESCE(COUNT(dpp.id), 0)::int AS override_count
         FROM staff s
         LEFT JOIN doctor_procedure_prices dpp ON dpp.staff_id = s.id
         WHERE s.is_active = 1
         GROUP BY s.id
         ORDER BY s.order_index ASC, s.name ASC`
    );

    return rows;
}

export async function listProcedureDoctorPrices(filters?: {
    staffId?: number;
    procedureId?: number;
}) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (typeof filters?.staffId === 'number') {
        params.push(filters.staffId);
        conditions.push(`dpp.staff_id = $${params.length}`);
    }

    if (typeof filters?.procedureId === 'number') {
        params.push(filters.procedureId);
        conditions.push(`dpp.procedure_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            dpp.id,
            dpp.procedure_id,
            dpp.staff_id,
            dpp.price::float8 AS price,
            dpp.price_text,
            dpp.pricing_config,
            dpp.created_at,
            dpp.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            p.price::float8 AS default_price,
            p.price_text AS default_price_text,
            p.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM doctor_procedure_prices dpp
         INNER JOIN procedures p ON p.id = dpp.procedure_id
         INNER JOIN staff s ON s.id = dpp.staff_id
         ${whereClause}
         ORDER BY s.order_index ASC, s.name ASC, p.category ASC NULLS LAST, p.name ASC`,
        params
    );

    return rows;
}

export async function findProcedureDoctorPriceById(id: number) {
    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            dpp.id,
            dpp.procedure_id,
            dpp.staff_id,
            dpp.price::float8 AS price,
            dpp.price_text,
            dpp.pricing_config,
            dpp.created_at,
            dpp.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            p.price::float8 AS default_price,
            p.price_text AS default_price_text,
            p.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM doctor_procedure_prices dpp
         INNER JOIN procedures p ON p.id = dpp.procedure_id
         INNER JOIN staff s ON s.id = dpp.staff_id
         WHERE dpp.id = $1
         LIMIT 1`,
        [id]
    );

    return rows[0] ?? null;
}

export async function findProcedureDoctorPriceForStaffAndProcedure(
    staffId: number,
    procedureId: number
) {
    const { rows } = await query<ProcedureDoctorPriceRecord>(
        `SELECT
            dpp.id,
            dpp.procedure_id,
            dpp.staff_id,
            dpp.price::float8 AS price,
            dpp.price_text,
            dpp.pricing_config,
            dpp.created_at,
            dpp.updated_at,
            p.name AS procedure_name,
            p.slug AS procedure_slug,
            p.category AS procedure_category,
            p.price::float8 AS default_price,
            p.price_text AS default_price_text,
            p.pricing_config AS default_pricing_config,
            s.name AS staff_name,
            s.title AS staff_title
         FROM doctor_procedure_prices dpp
         INNER JOIN procedures p ON p.id = dpp.procedure_id
         INNER JOIN staff s ON s.id = dpp.staff_id
         WHERE dpp.staff_id = $1 AND dpp.procedure_id = $2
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
    const { rows } = await query<{ id: number }>(
        `INSERT INTO doctor_procedure_prices (
            procedure_id,
            staff_id,
            price,
            price_text,
            pricing_config,
            created_at,
            updated_at
         )
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id`,
        [
            input.procedureId,
            input.staffId,
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
        ]
    );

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
    await query(
        `UPDATE doctor_procedure_prices
         SET procedure_id = $1,
             staff_id = $2,
             price = $3,
             price_text = $4,
             pricing_config = $5,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6`,
        [
            input.procedureId,
            input.staffId,
            input.price,
            input.priceText,
            input.pricingConfig ? JSON.stringify(input.pricingConfig) : null,
            id,
        ]
    );
}

export async function deleteProcedureDoctorPrice(id: number) {
    await query('DELETE FROM doctor_procedure_prices WHERE id = $1', [id]);
}
