import {
    createService,
    deleteService,
    findServiceBySlug,
    findServiceBySlugOrId,
    listServiceCategories,
    listServiceFieldTranslations,
    listServiceTranslations,
    listServices,
    updateService,
} from '@/server/repositories/services.repository';

const DEFAULT_DURATION_MINUTES = 60;

export class ServicesDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'ServicesDomainError';
        this.statusCode = statusCode;
    }
}

export function parseRouteId(slug: string): number {
    const parsed = Number.parseInt(slug, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

export function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

function generateSlug(name: string) {
    return name
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

function applyTranslations<T extends Record<string, unknown>>(
    rows: T[],
    translations: Array<{ entity_id: number; field_name: string; value: string }>
): T[] {
    const tMap = new Map<string, Map<string, string>>();
    for (const item of translations) {
        if (!tMap.has(String(item.entity_id))) tMap.set(String(item.entity_id), new Map());
        tMap.get(String(item.entity_id))!.set(item.field_name, item.value);
    }

    return rows.map((row) => {
        const fields = tMap.get(String(row.id));
        if (!fields) return row;

        const translated: Record<string, string> = {};
        for (const [field, value] of fields) {
            if (value) translated[field] = value;
        }

        return { ...row, ...translated };
    });
}

export async function listServicesInService(input: {
    activeOnly: boolean;
    category?: string;
    lang?: string;
}) {
    const rows = (await listServices({
        activeOnly: input.activeOnly,
        category: input.category,
    })) as Array<Record<string, unknown> & { id: number }>;

    if (input.lang && input.lang !== 'pl' && rows.length > 0) {
        const translations = (await listServiceTranslations(
            input.lang,
            rows.map((row) => row.id)
        )) as Array<{ entity_id: number; field_name: string; value: string }>;

        return applyTranslations(rows, translations);
    }

    return rows;
}

export async function getServiceInService(slug: string, lang?: string) {
    const existing = (await findServiceBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new ServicesDomainError('Service not found', 404);
    }

    if (lang && lang !== 'pl') {
        const translations = await listServiceFieldTranslations(lang, existing.id);
        if (translations.length > 0) {
            const translated: Record<string, string> = {};
            for (const item of translations) {
                if (item.value) translated[item.field_name] = item.value;
            }
            return { ...existing, ...translated };
        }
    }

    return existing;
}

export async function createServiceInService(input: {
    name: string;
    description?: string | null;
    duration_minutes?: number;
    price: number;
    category?: string | null;
    requires_consultation?: unknown;
    image_url?: string | null;
}) {
    let slug = generateSlug(input.name);
    const existingSlug = await findServiceBySlug(slug);
    if (existingSlug) {
        slug = `${slug}-${Date.now()}`;
    }

    return createService({
        name: input.name,
        slug,
        description: input.description ?? null,
        durationMinutes: input.duration_minutes ?? DEFAULT_DURATION_MINUTES,
        price: input.price,
        category: input.category ?? null,
        imageUrl: input.image_url ?? null,
        requiresConsultation: toBool(input.requires_consultation),
    });
}

export async function updateServiceInService(
    slug: string,
    input: {
        name?: string;
        description?: string | null;
        duration_minutes?: number;
        price?: number;
        category?: string | null;
        is_active?: unknown;
        requires_consultation?: unknown;
        image_url?: string | null;
    }
) {
    const existing = (await findServiceBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new ServicesDomainError('Service not found', 404);
    }

    return updateService({
        id: existing.id,
        name: input.name ?? String(existing.name),
        description:
            input.description !== undefined
                ? input.description
                : ((existing.description as string | null | undefined) ?? null),
        durationMinutes:
            input.duration_minutes ?? Number(existing.duration_minutes ?? DEFAULT_DURATION_MINUTES),
        price: input.price ?? Number(existing.price),
        category:
            input.category !== undefined
                ? input.category
                : ((existing.category as string | null | undefined) ?? null),
        imageUrl:
            input.image_url !== undefined
                ? input.image_url
                : ((existing.image_url as string | null | undefined) ?? null),
        isActive:
            input.is_active !== undefined
                ? toBool(input.is_active)
                : toBool(existing.is_active, true),
        requiresConsultation:
            input.requires_consultation !== undefined
                ? toBool(input.requires_consultation)
                : toBool(existing.requires_consultation),
    });
}

export async function deleteServiceInService(slug: string) {
    const existing = (await findServiceBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new ServicesDomainError('Service not found', 404);
    }

    await deleteService(existing.id);
}

export async function listServiceCategoriesInService() {
    return listServiceCategories();
}
