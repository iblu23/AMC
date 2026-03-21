import { db, query } from '@/db/drizzle';
import { contentTranslations, services } from '@/db/schema';
import { and, asc, eq, inArray, isNotNull, sql } from 'drizzle-orm';

type ServiceQueryInput = {
    activeOnly: boolean;
    category?: string;
};

export async function listServices(input: ServiceQueryInput) {
    const where =
        input.activeOnly && input.category
            ? and(eq(services.isActive, 1), eq(services.category, input.category))
            : input.activeOnly
              ? eq(services.isActive, 1)
              : input.category
                ? eq(services.category, input.category)
                : undefined;

    const rows = await db
        .select()
        .from(services)
        .where(where)
        .orderBy(sql`${services.category} NULLS LAST`, asc(services.name));

    return rows.map((row) => ({
        ...row,
        duration_minutes: row.durationMinutes,
        image_url: row.imageUrl,
        is_active: row.isActive,
        requires_consultation: row.requiresConsultation,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    }));
}

export async function findServiceBySlugOrId(slug: string, routeId: number) {
    const rows = await db
        .select()
        .from(services)
        .where(sql`${services.slug} = ${slug} OR ${services.id} = ${routeId}`)
        .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
        ...row,
        duration_minutes: row.durationMinutes,
        image_url: row.imageUrl,
        is_active: row.isActive,
        requires_consultation: row.requiresConsultation,
        created_at: row.createdAt,
        updated_at: row.updatedAt,
    };
}

export async function listServiceTranslations(lang: string, ids: number[]) {
    const rows = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'services'),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );
    return rows.map((row) => ({ ...row, value: row.value ?? '' }));
}

export async function listServiceFieldTranslations(lang: string, entityId: number) {
    const rows = await db
        .select({
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, 'services'),
                eq(contentTranslations.lang, lang),
                eq(contentTranslations.entityId, entityId)
            )
        );
    return rows.map((row) => ({ ...row, value: row.value ?? '' }));
}

export async function findServiceBySlug(slug: string) {
    const rows = await db
        .select({ id: services.id })
        .from(services)
        .where(eq(services.slug, slug))
        .limit(1);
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
    const rows = await db
        .select({
            category: services.category,
            count: sql<string>`count(*)::text`,
        })
        .from(services)
        .where(and(eq(services.isActive, 1), isNotNull(services.category)))
        .groupBy(services.category)
        .orderBy(asc(services.category));

    return rows;
}
