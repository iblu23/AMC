import {
    assignStaffToProcedure,
    clearStaffAssignments,
    deleteProcedure,
    findProcedureById,
    findProcedureBySlugOrId,
    listAssignedStaffForProcedure,
    listProcedureFieldTranslations,
    listProcedures,
    listProcedureTranslations,
    listStepsForProcedure,
    listStepTranslations,
    recordPriceChange,
    updateProcedure,
    bulkDeleteProcedures,
    listFeaturedProcedures as repoListFeatured,
    listProcedureCategories as repoListCategories,
    updateProcedureOrder as repoUpdateOrder,
    listPriceList as repoListPriceList,
} from '@/server/repositories/procedures.repository';
import { JwtPayload } from '@/server/services/authService';

export class ProceduresDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'ProceduresDomainError';
        this.statusCode = statusCode;
    }
}

export async function bulkDeleteProceduresInService(ids: number[]) {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new ProceduresDomainError('IDs array is required', 400);
    }
    await bulkDeleteProcedures(ids);
}

export async function listFeaturedProceduresInService(limit: number, lang?: string) {
    const rows = (await repoListFeatured(limit)) as Array<Record<string, unknown> & { id: number }>;

    if (lang && lang !== 'pl' && rows.length > 0) {
        const translations = await listProcedureTranslations(
            lang,
            rows.map((row) => row.id)
        );
        return applyTranslations(rows, translations);
    }

    return rows;
}

export async function listPriceListInService(lang?: string) {
    const rows = (await repoListPriceList()) as Array<Record<string, unknown> & { id: number }>;

    if (lang && lang !== 'pl' && rows.length > 0) {
        const translations = await listProcedureTranslations(
            lang,
            rows.map((row) => row.id)
        );
        return applyTranslations(rows, translations);
    }
    return rows;
}

export async function listCategoriesInService() {
    return repoListCategories();
}

export async function reorderProceduresInService(
    items: Array<{ id: number; order_index: number }>
) {
    if (!Array.isArray(items)) throw new ProceduresDomainError('Items array is required', 400);
    for (const item of items) {
        await repoUpdateOrder(item.id, item.order_index);
    }
}

function parseRouteId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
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

export async function listProceduresInService(lang?: string) {
    const rows = (await listProcedures()) as Array<Record<string, unknown> & { id: number }>;

    if (lang && lang !== 'pl' && rows.length > 0) {
        const translations = await listProcedureTranslations(
            lang,
            rows.map((row) => row.id)
        );
        return applyTranslations(rows, translations);
    }

    return rows;
}

export async function getProcedureInService(slugOrId: string, lang?: string) {
    const procedure = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!procedure) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const [assignedStaff, steps] = await Promise.all([
        listAssignedStaffForProcedure(procedure.id),
        listStepsForProcedure(procedure.id),
    ]);

    const staffIdsStr = procedure.assigned_staff_ids as string | null;
    const assignedStaffIds = staffIdsStr ? staffIdsStr.split(',').map(Number) : [];
    const staffIdsJson = procedure.staff_ids as string | null;
    const staffIds = staffIdsJson ? JSON.parse(staffIdsJson) : [];

    let result = {
        ...procedure,
        assigned_staff_ids: assignedStaffIds,
        staff_ids: staffIds,
        assigned_staff: assignedStaff,
        steps,
    };

    if (lang && lang !== 'pl') {
        const procTranslations = await listProcedureFieldTranslations(lang, procedure.id);
        if (procTranslations.length > 0) {
            const translated: Record<string, string> = {};
            for (const t of procTranslations) {
                if (t.value) translated[t.field_name] = t.value;
            }
            result = { ...result, ...translated };
        }

        if (steps.length > 0) {
            const stepIds = steps.map((s) => s.id as number);
            const stepTranslations = await listStepTranslations(lang, stepIds);
            result.steps = applyTranslations(steps, stepTranslations);
        }
    }

    return result;
}

export async function updateProcedureInService(
    slugOrId: string,
    input: {
        name?: string;
        category?: string | null;
        subcategory?: string | null;
        description?: string | null;
        requirements?: string | null;
        price?: number;
        price_text?: string | null;
        duration_minutes?: number;
        image_url?: string | null;
        service_id?: number | null;
        is_active?: unknown;
        is_featured?: unknown;
        staff_ids?: number[];
    },
    user: JwtPayload | null
) {
    const existing = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number; price: number })
        | null;

    if (!existing) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const newPrice = input.price ?? existing.price;
    if (input.price !== undefined && newPrice !== existing.price) {
        await recordPriceChange({
            procedureId: existing.id,
            oldPrice: existing.price,
            newPrice,
            changedBy: user?.id ?? null,
        });
    }

    const staffIdsJson =
        input.staff_ids !== undefined
            ? JSON.stringify(input.staff_ids)
            : (existing.staff_ids as string);

    await updateProcedure({
        id: existing.id,
        name: input.name ?? String(existing.name),
        category:
            input.category !== undefined ? input.category : (existing.category as string | null),
        subcategory:
            input.subcategory !== undefined
                ? input.subcategory
                : (existing.subcategory as string | null),
        description:
            input.description !== undefined
                ? input.description
                : (existing.description as string | null),
        requirements:
            input.requirements !== undefined
                ? input.requirements
                : (existing.requirements as string | null),
        price: newPrice,
        priceText:
            input.price_text !== undefined
                ? input.price_text
                : (existing.price_text as string | null),
        durationMinutes: input.duration_minutes ?? (existing.duration_minutes as number),
        imageUrl:
            input.image_url !== undefined ? input.image_url : (existing.image_url as string | null),
        isActive: toBool(input.is_active, toBool(existing.is_active)),
        isFeatured: toBool(input.is_featured, toBool(existing.is_featured)),
        staffIdsJson,
        serviceId:
            input.service_id !== undefined
                ? input.service_id
                : (existing.service_id as number | null),
    });

    if (input.staff_ids !== undefined) {
        await clearStaffAssignments(existing.id);
        for (const sid of input.staff_ids) {
            await assignStaffToProcedure(sid, existing.id);
        }
    }

    return findProcedureById(existing.id);
}

export async function deleteProcedureInService(slugOrId: string) {
    const existing = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    await deleteProcedure(existing.id);
}
