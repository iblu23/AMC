import { query } from '@/lib/db';

type TranslationRow = {
    entity_id: number;
    field_name: string;
    value: string;
};

type ProcedureFieldTranslationRow = {
    field_name: string;
    value: string;
};

export async function listProcedures() {
    const { rows } = await query(`
        SELECT p.*, s.name as service_name
        FROM procedures p
        LEFT JOIN services s ON p.service_id = s.id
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

export async function findProcedureBySlugOrId(slugOrId: string, routeId: number) {
    const { rows } = await query(
        `SELECT p.*,
            STRING_AGG(DISTINCT sp.staff_id::text, ',') as assigned_staff_ids
         FROM procedures p
         LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
         WHERE p.slug = $1 OR p.id = $2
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
    requirements: string | null;
    price: number;
    priceText: string | null;
    durationMinutes: number;
    imageUrl: string | null;
    isActive: boolean;
    isFeatured: boolean;
    staffIdsJson: string;
    serviceId: number | null;
}) {
    await query(
        `UPDATE procedures SET
            name = $1, category = $2, subcategory = $3, description = $4, requirements = $5,
            price = $6, price_text = $7, duration_minutes = $8, image_url = $9, is_active = $10,
            is_featured = $11, staff_ids = $12, service_id = $13, updated_at = CURRENT_TIMESTAMP
         WHERE id = $14`,
        [
            input.name,
            input.category,
            input.subcategory,
            input.description,
            input.requirements,
            input.price,
            input.priceText,
            input.durationMinutes,
            input.imageUrl,
            input.isActive,
            input.isFeatured,
            input.staffIdsJson,
            input.serviceId,
            input.id,
        ]
    );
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

export async function findProcedureById(id: number) {
    const { rows } = await query('SELECT * FROM procedures WHERE id = $1', [id]);
    return rows[0] ?? null;
}

export async function deleteProcedure(id: number) {
    await query('DELETE FROM procedures WHERE id = $1', [id]);
}

export async function bulkDeleteProcedures(ids: number[]) {
    await query('DELETE FROM procedures WHERE id = ANY($1::int[])', [ids]);
}

export async function listFeaturedProcedures(limit: number) {
    const { rows } = await query(
        `SELECT p.*, s.name as service_name
         FROM procedures p
         LEFT JOIN services s ON p.service_id = s.id
         WHERE p.is_featured = 1
         ORDER BY p.order_index ASC, p.name ASC
         LIMIT $1`,
        [limit]
    );
    return rows;
}

export async function listProcedureCategories() {
    const { rows } = await query(`
        SELECT category, subcategory, COUNT(*) as count
        FROM procedures
        WHERE is_active = 1 AND category IS NOT NULL
        GROUP BY category, subcategory
        ORDER BY category, subcategory
    `);
    return rows;
}

export async function updateProcedureOrder(id: number, orderIndex: number) {
    await query('UPDATE procedures SET order_index = $1 WHERE id = $2', [orderIndex, id]);
}

export async function listPriceList() {
    const { rows } = await query(`
        SELECT p.*, s.name as service_name, s.slug as service_slug
        FROM procedures p
        LEFT JOIN services s ON p.service_id = s.id
        WHERE p.is_active = 1
        ORDER BY s.name ASC, p.category ASC, p.name ASC
    `);
    return rows;
}

export async function updateProcedureFeaturedStatus(id: number, isFeatured: boolean) {
    await query('UPDATE procedures SET is_featured = $1 WHERE id = $2', [isFeatured ? 1 : 0, id]);
}
