import { query } from '@/db/drizzle';

type ServiceQueryInput = {
    activeOnly: boolean;
    category?: string;
};

export async function listServices(input: ServiceQueryInput) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (input.activeOnly) {
        conditions.push('is_active = 1');
    }

    if (input.category) {
        params.push(input.category);
        conditions.push(`category = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
        `SELECT * FROM services ${whereClause} ORDER BY category NULLS LAST, name ASC`,
        params
    );

    return rows;
}

export async function findServiceBySlugOrId(slug: string, routeId: number) {
    const { rows } = await query('SELECT * FROM services WHERE slug = $1 OR id = $2', [
        slug,
        routeId,
    ]);
    return rows[0] ?? null;
}

export async function listServiceTranslations(lang: string, ids: number[]) {
    const { rows } = await query(
        `SELECT entity_id, field_name, value
         FROM content_translations
         WHERE entity_type = 'services' AND lang = $1 AND entity_id = ANY($2)`,
        [lang, ids]
    );
    return rows;
}

export async function listServiceFieldTranslations(lang: string, entityId: number) {
    const { rows } = await query<{ field_name: string; value: string }>(
        `SELECT field_name, value
         FROM content_translations
         WHERE entity_type = 'services' AND lang = $1 AND entity_id = $2`,
        [lang, entityId]
    );
    return rows;
}

export async function findServiceBySlug(slug: string) {
    const { rows } = await query<{ id: number }>('SELECT id FROM services WHERE slug = $1', [slug]);
    return rows[0] ?? null;
}

export async function createService(input: {
    name: string;
    slug: string;
    description: string | null;
    durationMinutes: number;
    price: number;
    category: string | null;
    imageUrl: string | null;
    requiresConsultation: boolean;
}) {
    const { rows } = await query(
        `INSERT INTO services
            (name, slug, description, duration_minutes, price, category, image_url, requires_consultation)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
            input.name,
            input.slug,
            input.description,
            input.durationMinutes,
            input.price,
            input.category,
            input.imageUrl,
            input.requiresConsultation ? 1 : 0,
        ]
    );

    return rows[0];
}

export async function updateService(input: {
    id: number;
    name: string;
    description: string | null;
    durationMinutes: number;
    price: number;
    category: string | null;
    imageUrl: string | null;
    isActive: boolean;
    requiresConsultation: boolean;
}) {
    await query(
        `UPDATE services
         SET name = $1,
             description = $2,
             duration_minutes = $3,
             price = $4,
             category = $5,
             image_url = $6,
             is_active = $7,
             requires_consultation = $8,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $9`,
        [
            input.name,
            input.description,
            input.durationMinutes,
            input.price,
            input.category,
            input.imageUrl,
            input.isActive ? 1 : 0,
            input.requiresConsultation ? 1 : 0,
            input.id,
        ]
    );

    const { rows } = await query('SELECT * FROM services WHERE id = $1', [input.id]);
    return rows[0] ?? null;
}

export async function deleteService(id: number) {
    await query('DELETE FROM services WHERE id = $1', [id]);
}

export async function listServiceCategories() {
    const { rows } = await query(
        `SELECT category, COUNT(*) as count
         FROM services
         WHERE is_active = 1 AND category IS NOT NULL
         GROUP BY category
         ORDER BY category`
    );

    return rows;
}
