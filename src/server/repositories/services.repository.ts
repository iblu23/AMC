import { db } from '@/db/drizzle';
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
    const rows = await db
        .insert(services)
        .values({
            name: input.name,
            slug: input.slug,
            description: input.description,
            durationMinutes: input.durationMinutes,
            price: String(input.price),
            category: input.category,
            imageUrl: input.imageUrl,
            requiresConsultation: input.requiresConsultation ? 1 : 0,
        })
        .returning();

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
    await db
        .update(services)
        .set({
            name: input.name,
            description: input.description,
            durationMinutes: input.durationMinutes,
            price: String(input.price),
            category: input.category,
            imageUrl: input.imageUrl,
            isActive: input.isActive ? 1 : 0,
            requiresConsultation: input.requiresConsultation ? 1 : 0,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(services.id, input.id));

    const rows = await db.select().from(services).where(eq(services.id, input.id)).limit(1);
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

export async function deleteService(id: number) {
    await db.delete(services).where(eq(services.id, id));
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
