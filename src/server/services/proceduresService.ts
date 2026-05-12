import { listProcedureMediaAssets } from '@/server/repositories/procedureMedia.repository';
import {
    assignStaffToProcedure,
    clearStaffAssignments,
    compactProcedureStepsOrder,
    countProceduresInCategory,
    createProcedure,
    deleteCategoryRecord,
    deleteProcedure,
    deleteProcedureStep,
    deleteProceduresInCategory,
    deleteImage,
    findProcedureById,
    findProcedureBySlug,
    findProcedureStepById,
    findProcedureStepByIdForDelete,
    findProcedureBySlugOrId,
    getMaxProcedureStepOrder,
    insertProcedureStep,
    listAssignedStaffForProcedure,
    listPriceHistoryForProcedure,
    listProcedureFieldTranslations,
    listProcedureStepIds,
    listProcedureStepWithImageById,
    listProcedures,
    listProcedureTranslations,
    listPriceCatalogEntryTranslations,
    listStepsForProcedure,
    listStepTranslations,
    reorderProcedureStep,
    updateProcedureAtomic,
    updateProcedureStaffIds,
    updateProcedureStep,
    updateProcedureStepOrderAndContent,
    bulkDeleteProcedures,
    listFeaturedProcedures as repoListFeatured,
    listProcedureCategories as repoListCategories,
    updateProcedureOrder as repoUpdateOrder,
    updateProcedureIsFeatured as repoUpdateIsFeatured,
    listPriceList as repoListPriceList,
    upsertProcedureTreatment,
    getProcedureTreatmentByProcedureId,
    listProcedureTreatmentVersions,
    addProcedureTreatmentComment,
    listProcedureTreatmentComments,
    revertProcedureTreatmentVersion,
} from '@/server/repositories/procedures.repository';
import { JwtPayload } from '@/server/services/authService';
import { generateSeoSlug } from '@/lib/procedureSeo';
import { resolveProcedurePricingConfig } from '@/domains/procedures/services/pricing';
import { log } from '@/lib/logger';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { recordPriceAuditEntry, type PriceAuditActor } from '@/server/services/priceAuditService';
import {
    buildSuperadminAuditContext,
    recordSuperadminAuditEntry,
    SUPERADMIN_AUDIT_ACTIONS,
} from '@/server/services/superadminAuditService';
import { syncProcedurePricingFields } from '@/server/services/procedurePricingSyncService';
import { resolveCategoryId, syncProcedureToTriangle } from '@/server/services/triangleSyncService';
import {
    removePriceManagerProcedureNameOptionsByProcedureIds,
    upsertPriceManagerCategoryOption,
    upsertPriceManagerProcedureNameOption,
} from '@/server/repositories/priceCatalog.repository';
import { db } from '@/db/drizzle';
import {
    news,
    procedures as proceduresTable,
    services as servicesTable,
    staff as staffTable,
} from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import {
    buildSlugAlternatives,
    PROCEDURE_SEO_RULES,
    validateProcedureSeo,
} from '@/features/procedures/validation/seoValidation';
import {
    extractFaqsFromTreatment,
    mergeProcedureStructuredSectionsFromTreatment,
    normalizeStructuredSectionsForModal,
} from '@/features/procedures/utils/treatmentStructuredSections';
import { normalizeManagedTaxonomyLabels } from '@/lib/pricing/taxonomyTranslation';

export class ProceduresDomainError extends Error {
    statusCode: number;
    details?: unknown;

    constructor(message: string, statusCode: number, details?: unknown) {
        super(message);
        this.name = 'ProceduresDomainError';
        this.statusCode = statusCode;
        this.details = details;
    }
}

type SlugConflict = {
    source: 'procedures' | 'services' | 'staff' | 'news';
    id: number;
    label: string;
};

function isPriceCatalogSchemaNotReadyError(error: unknown): boolean {
    if (!(error instanceof Error)) {
        return false;
    }

    return error.message.toLowerCase().includes('price catalog schema is not ready');
}

function isTriangleSyncSchemaCompatibilityError(error: unknown): boolean {
    if (error instanceof Error) {
        const message = error.message.toLowerCase();
        return (
            message.includes('does not exist') ||
            message.includes('undefined column') ||
            message.includes('relation')
        );
    }

    return false;
}

async function syncProcedureTriangleBestEffort(procedureId: number, category: string | null) {
    try {
        const categoryId = await resolveCategoryId(category);
        if (categoryId != null) {
            const { db } = await import('@/db/drizzle');
            const { procedures: procTable } = await import('@/db/schema');
            const { eq } = await import('drizzle-orm');
            await db
                .update(procTable)
                .set({ categoryId, updatedAt: new Date() })
                .where(eq(procTable.id, procedureId));
        }

        await syncProcedureToTriangle(procedureId);
    } catch (error) {
        if (!isTriangleSyncSchemaCompatibilityError(error)) {
            log.warn('Skipping triangle sync after procedure mutation due to sync error', {
                route: 'procedures.service',
                procedureId,
            });
            return;
        }

        log.warn('Skipping triangle sync after procedure mutation due to schema compatibility', {
            route: 'procedures.service',
            procedureId,
        });
    }
}

async function syncPriceManagerProcedureOptions(input: {
    category: string | null | undefined;
    procedureName: string | null | undefined;
    procedureId: number;
}) {
    try {
        await Promise.all([
            upsertPriceManagerCategoryOption(input.category),
            upsertPriceManagerProcedureNameOption({
                name: input.procedureName,
                procedureId: input.procedureId,
            }),
        ]);
    } catch (error) {
        if (!isPriceCatalogSchemaNotReadyError(error)) {
            throw error;
        }

        log.warn('Skipping price-manager option sync due to schema not ready', {
            route: 'procedures.service',
            procedureId: input.procedureId,
        });
    }
}

export async function bulkDeleteProceduresInService(ids: number[]) {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new ProceduresDomainError('IDs array is required', 400);
    }
    await bulkDeleteProcedures(ids);
    await removePriceManagerProcedureNameOptionsByProcedureIds(ids);
}

export async function listFeaturedProceduresInService(limit?: number, lang?: string) {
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
    type PriceListServiceRow = Record<string, unknown> & {
        id: number;
        procedure_id?: number | null;
    };

    const rows = ((await repoListPriceList()) as PriceListServiceRow[]).map((row) => ({
        ...row,
        procedure_id: row.procedure_id,
        category_canonical: row.category,
        subcategory_canonical: row.subcategory,
        subcategory_labels: normalizeManagedTaxonomyLabels(
            (row.subcategory_labels as
                | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
                | null
                | undefined) ?? null
        ),
    }));

    const mapPricingConfig = (items: PriceListServiceRow[]) =>
        items.map((row) => ({
            ...row,
            pricing_config: resolveProcedurePricingConfig({
                price: row.price as number | null,
                price_text: row.price_text as string | null,
                pricing_config: row.pricing_config,
            }),
        }));

    if (lang && lang !== 'pl' && rows.length > 0) {
        const procedureIds = rows
            .map((row) => Number(row.procedure_id))
            .filter((id): id is number => Number.isInteger(id) && id > 0);

        const [procedureTranslations, priceEntryTranslations] = await Promise.all([
            procedureIds.length > 0
                ? listProcedureTranslations(lang, procedureIds)
                : Promise.resolve([]),
            listPriceCatalogEntryTranslations(
                lang,
                rows.map((row) => row.id)
            ),
        ]);

        const procedureTranslated =
            procedureTranslations.length > 0
                ? applyTranslations(rows, procedureTranslations)
                : rows;
        const merged =
            priceEntryTranslations.length > 0
                ? applyTranslations(procedureTranslated, priceEntryTranslations)
                : procedureTranslated;

        return mapPricingConfig(
            applyTranslatedSupplementaryFields(applyTranslatedAdditionalCostLabels(merged))
        );
    }
    return mapPricingConfig(rows);
}

export async function listCategoriesInService(activeOnly = false) {
    return repoListCategories(activeOnly);
}

export async function reorderProceduresInService(
    items: Array<{ id: number; order_index: number }>
) {
    if (!Array.isArray(items)) throw new ProceduresDomainError('Items array is required', 400);
    for (const item of items) {
        await repoUpdateOrder(item.id, item.order_index);
    }
}

export async function toggleProcedureFeaturedInService(id: number) {
    const procedure = await findProcedureById(id);
    if (!procedure) throw new ProceduresDomainError('Procedure not found', 404);
    const next = !procedure.is_featured;
    await repoUpdateIsFeatured(id, next);
    return { id, is_featured: next };
}

export async function removeProcedureCategoryInService(category: string, subcategory?: string) {
    const count = await countProceduresInCategory(category, subcategory);

    await deleteProceduresInCategory(category, subcategory);

    // Also remove the procedure_categories record when deleting a full category
    if (!subcategory) {
        await deleteCategoryRecord(category);
    }

    return count;
}

export async function listProcedurePriceHistoryInService(procedureId: number) {
    return listPriceHistoryForProcedure(procedureId);
}

export async function assignProcedureStaffInService(procedureId: number, staffIds: number[]) {
    const procedure = await findProcedureById(procedureId);
    if (!procedure) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    await clearStaffAssignments(procedureId);
    for (const staffId of staffIds) {
        await assignStaffToProcedure(staffId, procedureId);
    }

    await updateProcedureStaffIds(procedureId, JSON.stringify(staffIds));
}

export async function listProcedureStepsInService(procedureId: number) {
    return listStepsForProcedure(procedureId);
}

export async function createProcedureStepInService(input: {
    procedureId: number;
    title?: string | null;
    instructions?: string | null;
    orderIndex?: number;
    imageId?: number | null;
}) {
    const procedure = await findProcedureById(input.procedureId);
    if (!procedure) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const maxOrder = await getMaxProcedureStepOrder(input.procedureId);
    const resolvedOrder = input.orderIndex ?? (maxOrder ?? -1) + 1;

    const stepId = await insertProcedureStep({
        procedureId: input.procedureId,
        orderIndex: resolvedOrder,
        title: input.title ?? null,
        instructions: input.instructions ?? null,
        imageId: input.imageId ?? null,
    });

    if (stepId == null) {
        throw new ProceduresDomainError('Failed to create procedure step', 500);
    }

    return listProcedureStepWithImageById(stepId);
}

export async function updateProcedureStepInService(input: {
    procedureId: number;
    stepId: number;
    title?: string | null;
    instructions?: string | null;
    orderIndex?: number;
    removeImage?: boolean;
    imageId?: number | null;
}) {
    const existing = (await findProcedureStepById(input.stepId, input.procedureId)) as
        | (Record<string, unknown> & { image_id?: number | null })
        | null;
    if (!existing) {
        throw new ProceduresDomainError('Step not found', 404);
    }

    const nextTitle =
        input.title !== undefined ? input.title : ((existing.title as string | null) ?? null);
    const nextInstructions =
        input.instructions !== undefined
            ? input.instructions
            : ((existing.instructions as string | null) ?? null);
    const nextOrder =
        input.orderIndex !== undefined ? input.orderIndex : Number(existing.order_index);

    // Determine the next imageId:
    // - If imageId is explicitly provided (not undefined), use it
    // - If removeImage is true, set to null
    // - Otherwise keep the existing imageId
    let nextImageId: number | null;
    if (input.imageId !== undefined) {
        nextImageId = input.imageId;
    } else if (input.removeImage) {
        nextImageId = null;
    } else {
        nextImageId = existing.image_id ?? null;
    }

    await updateProcedureStep({
        stepId: input.stepId,
        title: nextTitle,
        instructions: nextInstructions,
        orderIndex: nextOrder,
        imageId: nextImageId,
    });

    return listProcedureStepWithImageById(input.stepId);
}

export async function deleteProcedureStepInService(input: {
    procedureId: number;
    stepId: number;
    keepInGallery: boolean;
}) {
    const existing = (await findProcedureStepByIdForDelete(input.stepId, input.procedureId)) as
        | (Record<string, unknown> & { image_id?: number | null })
        | null;
    if (!existing) {
        throw new ProceduresDomainError('Step not found', 404);
    }

    if (existing.image_id && !input.keepInGallery) {
        await deleteImage(Number(existing.image_id));
    }

    await deleteProcedureStep(input.stepId);
    await compactProcedureStepsOrder(input.procedureId);
}

export async function saveProcedureStepsBulkInService(input: {
    procedureId: number;
    steps: Array<{ id?: number; title?: string | null; instructions?: string | null }>;
}) {
    const procedure = await findProcedureById(input.procedureId);
    if (!procedure) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const existingSteps = await listProcedureStepIds(input.procedureId);
    const existingIds = new Set(existingSteps.map((step) => step.id));
    const incomingIds = new Set(
        input.steps.filter((step) => step.id != null).map((step) => step.id as number)
    );

    for (const step of existingSteps) {
        if (!incomingIds.has(step.id)) {
            await deleteProcedureStep(step.id);
        }
    }

    for (let index = 0; index < input.steps.length; index++) {
        const step = input.steps[index];
        if (step.id != null && existingIds.has(step.id)) {
            await updateProcedureStepOrderAndContent({
                stepId: step.id,
                orderIndex: index,
                title: step.title ?? null,
                instructions: step.instructions ?? null,
            });
        } else {
            await insertProcedureStep({
                procedureId: input.procedureId,
                orderIndex: index,
                title: step.title ?? null,
                instructions: step.instructions ?? null,
            });
        }
    }

    return listStepsForProcedure(input.procedureId);
}

export async function reorderProcedureStepsInService(procedureId: number, stepIds: number[]) {
    for (let index = 0; index < stepIds.length; index++) {
        await reorderProcedureStep(procedureId, stepIds[index], index);
    }

    return listStepsForProcedure(procedureId);
}

function parseRouteId(input: string): number {
    const parsed = Number.parseInt(input, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function parseStaffIds(input: string | null): number[] {
    if (!input) return [];

    try {
        const parsed = JSON.parse(input);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((item): item is number => Number.isInteger(item));
    } catch {
        return [];
    }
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

function normalizeSlug(value?: string | null): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function buildProcedureCanonicalUrl(slug: string): string {
    return `/zabiegi/${slug}`;
}

function normalizeImageUrl(value?: string | null): string | null {
    const normalized = resolveMediaUrl(value ?? '');
    return normalized || null;
}

async function ensureUniqueProcedureSlug(
    baseSlug: string,
    excludeProcedureId?: number
): Promise<string> {
    let candidate = baseSlug;
    let suffix = 2;

    for (;;) {
        const conflicts = await findGlobalSlugConflicts(candidate, excludeProcedureId);
        if (conflicts.length === 0) {
            return candidate;
        }

        candidate = `${baseSlug}-${suffix}`;
        suffix += 1;
    }
}

async function findGlobalSlugConflicts(
    slug: string,
    excludeProcedureId?: number
): Promise<SlugConflict[]> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) {
        return [];
    }

    let procedureRows: Array<{ id: number; label: string }> = [];
    let serviceRows: Array<{ id: number; label: string }> = [];
    let staffRows: Array<{ id: number; label: string }> = [];
    let newsRows: Array<{ id: number; label: string }> = [];

    try {
        [procedureRows, serviceRows, staffRows, newsRows] = await Promise.all([
            db
                .select({ id: proceduresTable.id, label: proceduresTable.name })
                .from(proceduresTable)
                .where(
                    excludeProcedureId != null
                        ? and(
                              eq(proceduresTable.slug, normalized),
                              ne(proceduresTable.id, excludeProcedureId)
                          )
                        : eq(proceduresTable.slug, normalized)
                ),
            db
                .select({ id: servicesTable.id, label: servicesTable.name })
                .from(servicesTable)
                .where(eq(servicesTable.slug, normalized)),
            db
                .select({ id: staffTable.id, label: staffTable.name })
                .from(staffTable)
                .where(eq(staffTable.slug, normalized)),
            db
                .select({ id: news.id, label: news.title })
                .from(news)
                .where(eq(news.slug, normalized)),
        ]);
    } catch {
        const fallbackProcedure = (await findProcedureBySlug(normalized)) as Record<
            string,
            unknown
        > | null;

        if (
            fallbackProcedure &&
            (excludeProcedureId == null || Number(fallbackProcedure.id) !== excludeProcedureId)
        ) {
            procedureRows = [
                {
                    id: Number(fallbackProcedure.id),
                    label: String(fallbackProcedure.name ?? fallbackProcedure.slug ?? normalized),
                },
            ];
        }
    }

    return [
        ...procedureRows.map((row) => ({
            source: 'procedures' as const,
            id: row.id,
            label: row.label,
        })),
        ...serviceRows.map((row) => ({
            source: 'services' as const,
            id: row.id,
            label: row.label,
        })),
        ...staffRows.map((row) => ({ source: 'staff' as const, id: row.id, label: row.label })),
        ...newsRows.map((row) => ({ source: 'news' as const, id: row.id, label: row.label })),
    ];
}

async function detectProcedureMetaDuplicates(input: {
    procedureId?: number;
    seoTitle?: string | null;
    seoDescription?: string | null;
}) {
    const rows = (await listProcedures(false, undefined)) as Array<Record<string, unknown>>;
    const normalizedTitle = input.seoTitle?.trim().toLowerCase();
    const normalizedDescription = input.seoDescription?.trim().toLowerCase();

    const relevantRows = rows.filter((row) => {
        if (input.procedureId == null) {
            return true;
        }
        return Number(row.id) !== input.procedureId;
    });

    const duplicateMetaTitle =
        !!normalizedTitle &&
        relevantRows.some(
            (row) =>
                String(row.seo_title ?? '')
                    .trim()
                    .toLowerCase() === normalizedTitle
        );

    const duplicateMetaDescription =
        !!normalizedDescription &&
        relevantRows.some(
            (row) =>
                String(row.seo_description ?? '')
                    .trim()
                    .toLowerCase() === normalizedDescription
        );

    return {
        duplicateMetaTitle,
        duplicateMetaDescription,
    };
}

function isManualSlugOverride(inputSlug: string, generatedSlug: string): boolean {
    return inputSlug.trim().length > 0 && inputSlug !== generatedSlug;
}

function resolveTreatmentRuntimeFieldValues(input: {
    runtimeFieldValues?: Record<string, unknown> | null;
    structuredSections?: unknown;
    h1?: string;
}): Record<string, unknown> | null {
    const merged: Record<string, unknown> = {
        ...(input.runtimeFieldValues ?? {}),
    };

    if (Array.isArray(input.structuredSections) && input.structuredSections.length > 0) {
        merged.structured_sections = input.structuredSections;
    }

    if (input.h1 && input.h1.trim().length > 0) {
        merged.h1 = input.h1.trim();
    }

    return Object.keys(merged).length > 0 ? merged : null;
}

function sectionTranslationSlug(
    sections: Array<{ key?: unknown; id?: unknown; order?: unknown }>,
    section: { key?: unknown; id?: unknown }
): string | null {
    const sorted = [...sections].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    const keyFreq = new Map<string, number>();
    for (const s of sorted) {
        const k = String(s.key || '').trim();
        if (k) keyFreq.set(k, (keyFreq.get(k) ?? 0) + 1);
    }
    const id = String(section.id || '').trim();
    const key = String(section.key || '').trim();
    if (keyFreq.get(key) === 1) return key;
    if (key && id) return `${key}__${id}`;
    return id || key || null;
}

function applyStructuredSectionTranslations(
    sections: Array<Record<string, unknown>>,
    translations: Record<string, string>
): Array<Record<string, unknown>> {
    return sections.map((section) => {
        const slug = sectionTranslationSlug(sections, section);
        if (!slug) return section;

        const patch: Record<string, unknown> = {};

        const title = translations[`sec__${slug}__title`];
        if (title) patch.title = title;

        const body = translations[`sec__${slug}__body`];
        if (body) patch.body = body;

        const summary = translations[`sec__${slug}__summary`];
        if (summary) patch.summary = summary;

        const bulletsRaw = translations[`sec__${slug}__bullets`];
        if (bulletsRaw) {
            patch.bullets = bulletsRaw
                .split('\n')
                .map((b) => b.trim())
                .filter(Boolean);
        }

        if (section.type === 'faq') {
            const faqModule = section.faqModule as {
                items?: Array<Record<string, unknown>>;
            } | null;
            if (Array.isArray(faqModule?.items) && faqModule.items.length > 0) {
                const translatedItems = faqModule.items.map((item, index) => {
                    const q = translations[`sec__${slug}__faq_${index}__q`];
                    const a = translations[`sec__${slug}__faq_${index}__a`];
                    if (!q && !a) return item;
                    return { ...item, ...(q ? { question: q } : {}), ...(a ? { answer: a } : {}) };
                });
                patch.faqModule = { ...faqModule, items: translatedItems };
            }
        }

        return Object.keys(patch).length === 0 ? section : { ...section, ...patch };
    });
}

function applyTranslations<T extends Record<string, unknown>>(
    rows: T[],
    translations: Array<{ entity_id: number; field_name: string; value: string }>,
    skipFields: string[] = []
): T[] {
    const tMap = new Map<string, Map<string, string>>();
    const skip = new Set(skipFields);
    for (const item of translations) {
        if (skip.has(item.field_name)) continue;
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

function applyTranslatedAdditionalCostLabels<T extends Record<string, unknown>>(rows: T[]): T[] {
    return rows.map((row) => {
        const additionalCostsRaw = row.additional_costs;
        if (!Array.isArray(additionalCostsRaw) || additionalCostsRaw.length === 0) {
            return row;
        }

        const indexedLabels = additionalCostsRaw.map((_, index) => {
            const key = `additional_cost_label_${index + 1}`;
            const value = row[key];
            return typeof value === 'string' ? value.trim() : '';
        });
        const hasIndexedLabels = indexedLabels.some((label) => label.length > 0);
        const fallbackLabels =
            typeof row.additional_cost_labels === 'string'
                ? row.additional_cost_labels
                      .split(/\r?\n|[|;,]+/g)
                      .map((item) => item.trim())
                      .filter(Boolean)
                : [];

        if (!hasIndexedLabels && fallbackLabels.length === 0) {
            return row;
        }

        const normalizedAdditionalCosts = additionalCostsRaw.map((item, index) => {
            if (!item || typeof item !== 'object') return item;
            const source = item as Record<string, unknown>;
            const translatedLabel = hasIndexedLabels ? indexedLabels[index] : fallbackLabels[index];
            if (!translatedLabel) return item;
            return { ...source, label: translatedLabel };
        });

        return {
            ...row,
            additional_costs: normalizedAdditionalCosts,
        };
    });
}

function applyTranslatedSupplementaryFields<T extends Record<string, unknown>>(rows: T[]): T[] {
    return rows.map((row) => {
        const additionalFieldsSource =
            row.additional_fields && typeof row.additional_fields === 'object'
                ? (row.additional_fields as Record<string, unknown>)
                : null;
        const additionalFields: Record<string, string> = additionalFieldsSource
            ? Object.fromEntries(
                  Object.entries(additionalFieldsSource).map(([key, value]) => [
                      key,
                      typeof value === 'string' ? value : String(value ?? ''),
                  ])
              )
            : {};

        let changed = false;

        const translatedPriceIncludes =
            typeof row.price_includes === 'string' ? row.price_includes.trim() : '';
        if (translatedPriceIncludes.length > 0) {
            additionalFields.price_includes = translatedPriceIncludes;
            changed = true;
        }

        const translatedAdditionalCostNote =
            typeof row.additional_cost_note === 'string' ? row.additional_cost_note.trim() : '';
        if (translatedAdditionalCostNote.length > 0) {
            additionalFields.additional_cost_note = translatedAdditionalCostNote;
            changed = true;
        }

        if (!changed) return row;

        return {
            ...row,
            additional_fields: additionalFields,
        };
    });
}

export async function listProceduresInService(
    lang?: string,
    activeOnly?: boolean,
    search?: string
) {
    const rows = (
        (await listProcedures(activeOnly, search)) as Array<
            Record<string, unknown> & { id: number }
        >
    ).map((row) => ({
        ...row,
        category_canonical:
            typeof row.category === 'string' && row.category.trim().length > 0
                ? row.category
                : null,
        subcategory_canonical:
            typeof row.subcategory === 'string' && row.subcategory.trim().length > 0
                ? row.subcategory
                : null,
        subcategory_labels: normalizeManagedTaxonomyLabels(
            (row.subcategory_labels as
                | import('@/lib/pricing/taxonomyTranslation').ManagedTaxonomyLocaleLabels
                | null
                | undefined) ?? null
        ),
    }));

    if (lang && lang !== 'pl' && rows.length > 0) {
        const translations = await listProcedureTranslations(
            lang,
            rows.map((row) => row.id)
        );
        return applyTranslations(rows, translations);
    }

    return rows;
}

export async function createProcedureInService(
    input: {
        name: string;
        slug?: string | null;
        h1?: string | null;
        slug_override_confirmed?: boolean;
        slug_override_reason?: string | null;
        seo_override_justification?: string | null;
        category?: string | null;
        subcategory?: string | null;
        description?: string | null;
        detailed_description?: string | null;
        requirements?: string | null;
        preparations?: string | null;
        contraindications?: string | null;
        adverse_events?: string | null;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        duration_minutes?: number;
        image_url?: string | null;
        service_id?: number | null;
        is_active?: unknown;
        is_featured?: unknown;
        staff_ids?: number[];
        seo_title?: string | null;
        seo_description?: string | null;
        seo_keywords?: string | null;
        canonical_url?: string | null;
        og_title?: string | null;
        og_description?: string | null;
        og_image_url?: string | null;
        og_image_alt?: string | null;
        image_alt?: string | null;
        seo_score?: number;
        /** JSON-LD string (orchestration / manual); persisted on `procedures.schema_markup`. */
        schema_markup?: string | null;
        treatment?: {
            locale?: 'pl' | 'en' | 'de';
            duration?: string | null;
            objective?: string | null;
            scope?: string | null;
            about_procedure?: string | null;
            indications?: string | null;
            effects?: string | null;
            procedure_course?: string | null;
            consultation_and_qualification?: string | null;
            preparation_for_procedure?: string | null;
            convalescence?: string | null;
            contraindications?: string | null;
            possible_complications?: string | null;
            prerequisites?: string[];
            workflow_inputs?: unknown;
            workflow_outputs?: unknown;
            workflow_steps?: unknown;
            workflow_roles?: unknown;
            workflow_responsibilities?: unknown;
            workflow_approvals?: unknown;
            workflow_dependencies?: unknown;
            workflow_attachments?: unknown;
            custom_field_definitions?: unknown;
            runtime_field_schema?: Record<string, unknown> | null;
            runtime_field_values?: Record<string, unknown> | null;
            structured_sections?: unknown;
            workflow_version?: number;
            rich_content_blocks?: unknown;
            editorial_status?:
                | 'draft'
                | 'in_review'
                | 'approved'
                | 'scheduled'
                | 'published'
                | 'archived';
            editorial_notes?: string | null;
            content_tags?: string[];
            content_categories?: string[];
            related_treatments?: number[];
            scheduled_publish_at?: string | null;
            published_at?: string | null;
            unpublished_at?: string | null;
            change_summary?: string | null;
        };
    },
    user: JwtPayload | null,
    auditContext?: Omit<PriceAuditActor, 'changedBy' | 'changedByName'>,
    options?: {
        allowPricingUpdates?: boolean;
    }
) {
    const allowPricingUpdates = options?.allowPricingUpdates === true;
    const staffIdsJson = input.staff_ids ? JSON.stringify(input.staff_ids) : '[]';

    const requestedSlug = normalizeSlug(input.slug);
    const generatedSlug = generateSeoSlug(input.name);
    const slugSeed = requestedSlug ?? generatedSlug;

    if (!slugSeed) {
        throw new ProceduresDomainError('Invalid slug generated for procedure', 400);
    }

    const manualSlugOverride = requestedSlug
        ? isManualSlugOverride(requestedSlug, generatedSlug)
        : false;
    if (manualSlugOverride && input.slug_override_confirmed !== true) {
        throw new ProceduresDomainError(
            'Manual slug override requires explicit confirmation',
            400,
            {
                suggestions: buildSlugAlternatives(generatedSlug),
            }
        );
    }

    const resolvedSlug = await ensureUniqueProcedureSlug(slugSeed);

    if (
        manualSlugOverride &&
        requestedSlug &&
        (requestedSlug.length < PROCEDURE_SEO_RULES.slug.min ||
            requestedSlug.length > PROCEDURE_SEO_RULES.slug.max)
    ) {
        throw new ProceduresDomainError(
            `Slug must be ${PROCEDURE_SEO_RULES.slug.min}-${PROCEDURE_SEO_RULES.slug.max} characters`,
            400
        );
    }

    const duplicates = await detectProcedureMetaDuplicates({
        seoTitle: input.seo_title ?? null,
        seoDescription: input.seo_description ?? null,
    });

    const targetStatus = input.treatment?.editorial_status ?? 'draft';
    const publishValidationReport = validateProcedureSeo({
        name: input.name,
        slug: resolvedSlug,
        seoTitle: input.seo_title ?? null,
        seoDescription: input.seo_description ?? null,
        seoKeywords: input.seo_keywords ?? null,
        description: input.description ?? null,
        canonicalUrl: input.canonical_url ?? null,
        ogTitle: input.og_title ?? null,
        ogDescription: input.og_description ?? null,
        imageAlt: input.image_alt ?? null,
        hasImage: Boolean(input.image_url),
        duplicateMetaTitle: duplicates.duplicateMetaTitle,
        duplicateMetaDescription: duplicates.duplicateMetaDescription,
        targetStatus,
        treatment: {
            ...input.treatment,
            runtime_field_values: resolveTreatmentRuntimeFieldValues({
                runtimeFieldValues: input.treatment?.runtime_field_values,
                structuredSections: input.treatment?.structured_sections,
                h1: input.h1 ?? undefined,
            }),
            structured_sections: Array.isArray(input.treatment?.structured_sections)
                ? (input.treatment?.structured_sections as never[])
                : [],
        },
    });

    if (
        publishValidationReport.criticalBlockers.length > 0 &&
        publishValidationReport.canPublish === false
    ) {
        throw new ProceduresDomainError('Publish blocked by critical SEO requirements', 400, {
            report: publishValidationReport,
        });
    }

    if (
        (targetStatus === 'published' || targetStatus === 'scheduled') &&
        publishValidationReport.score < PROCEDURE_SEO_RULES.publishMinScore &&
        !input.seo_override_justification?.trim()
    ) {
        throw new ProceduresDomainError(
            'SEO score below publish threshold. Add override justification to proceed.',
            400,
            {
                report: publishValidationReport,
            }
        );
    }

    const canonicalUrl = input.canonical_url?.trim()
        ? input.canonical_url
        : buildProcedureCanonicalUrl(resolvedSlug);

    const syncedPricing = allowPricingUpdates
        ? syncProcedurePricingFields({
              existing: {
                  price: null,
                  priceText: null,
                  pricingConfig: null,
              },
              updates: {
                  price: input.price ?? 0,
                  priceText: input.price_text,
                  pricingConfig: input.pricing_config,
              },
              priceTextPolicy: 'preserve',
          })
        : {
              price: null,
              priceText: null,
              pricingConfig: null,
          };

    const procedureId = await createProcedure({
        name: input.name,
        slug: resolvedSlug,
        category: input.category ?? null,
        subcategory: input.subcategory ?? null,
        description: input.description ?? null,
        detailedDescription: input.detailed_description ?? null,
        requirements: input.requirements ?? null,
        preparations: input.preparations ?? null,
        contraindications: input.contraindications ?? null,
        adverseEvents: input.adverse_events ?? null,
        price: syncedPricing.price,
        priceText: syncedPricing.priceText,
        pricingConfig: syncedPricing.pricingConfig,
        durationMinutes: input.duration_minutes ?? 60,
        imageUrl: normalizeImageUrl(input.image_url),
        isActive: toBool(input.is_active, true),
        isFeatured: toBool(input.is_featured, false),
        staffIdsJson,
        serviceId: input.service_id ?? null,
        seoTitle: input.seo_title ?? null,
        seoDescription: input.seo_description ?? null,
        seoKeywords: input.seo_keywords ?? null,
        canonicalUrl,
        ogTitle: input.og_title ?? null,
        ogDescription: input.og_description ?? null,
        ogImageUrl: input.og_image_url ?? null,
        ogImageAlt: input.og_image_alt ?? null,
        imageAlt: input.image_alt ?? null,
        seoScore: input.seo_score ?? 0,
        schemaMarkup: input.schema_markup !== undefined ? input.schema_markup : undefined,
    });

    if (!procedureId) {
        throw new ProceduresDomainError('Failed to create procedure', 500);
    }

    await syncPriceManagerProcedureOptions({
        category: input.category ?? null,
        procedureName: input.name,
        procedureId,
    });

    if (input.staff_ids && input.staff_ids.length > 0) {
        for (const sid of input.staff_ids) {
            await assignStaffToProcedure(sid, procedureId);
        }
    }

    if (input.treatment) {
        await upsertProcedureTreatment({
            procedureId,
            locale: input.treatment.locale ?? 'pl',
            duration: input.treatment.duration ?? null,
            objective: input.treatment.objective ?? null,
            scope: input.treatment.scope ?? null,
            aboutProcedure: input.treatment.about_procedure ?? null,
            indications: input.treatment.indications ?? null,
            effects: input.treatment.effects ?? null,
            procedureCourse: input.treatment.procedure_course ?? null,
            consultationAndQualification: input.treatment.consultation_and_qualification ?? null,
            preparationForProcedure: input.treatment.preparation_for_procedure ?? null,
            convalescence: input.treatment.convalescence ?? null,
            contraindications: input.treatment.contraindications ?? null,
            possibleComplications: input.treatment.possible_complications ?? null,
            prerequisites: input.treatment.prerequisites ?? [],
            workflowInputs: input.treatment.workflow_inputs ?? [],
            workflowOutputs: input.treatment.workflow_outputs ?? [],
            workflowSteps: input.treatment.workflow_steps ?? [],
            workflowRoles: input.treatment.workflow_roles ?? [],
            workflowResponsibilities: input.treatment.workflow_responsibilities ?? [],
            workflowApprovals: input.treatment.workflow_approvals ?? [],
            workflowDependencies: input.treatment.workflow_dependencies ?? [],
            workflowAttachments: input.treatment.workflow_attachments ?? [],
            customFieldDefinitions: input.treatment.custom_field_definitions ?? [],
            runtimeFieldSchema: input.treatment.runtime_field_schema ?? null,
            runtimeFieldValues: resolveTreatmentRuntimeFieldValues({
                runtimeFieldValues: input.treatment.runtime_field_values,
                structuredSections: input.treatment.structured_sections,
                h1: input.h1 ?? undefined,
            }),
            workflowVersion: input.treatment.workflow_version ?? 1,
            richContentBlocks: input.treatment.rich_content_blocks ?? [],
            editorialStatus: input.treatment.editorial_status ?? 'draft',
            editorialNotes: input.treatment.editorial_notes ?? null,
            contentTags: input.treatment.content_tags ?? [],
            contentCategories: input.treatment.content_categories ?? [],
            relatedTreatments: input.treatment.related_treatments ?? [],
            scheduledPublishAt: input.treatment.scheduled_publish_at
                ? new Date(input.treatment.scheduled_publish_at)
                : null,
            publishedAt: input.treatment.published_at
                ? new Date(input.treatment.published_at)
                : null,
            unpublishedAt: input.treatment.unpublished_at
                ? new Date(input.treatment.unpublished_at)
                : null,
            approvedBy:
                input.treatment.editorial_status === 'approved' ||
                input.treatment.editorial_status === 'published'
                    ? (user?.id ?? null)
                    : null,
            approvedAt:
                input.treatment.editorial_status === 'approved' ||
                input.treatment.editorial_status === 'published'
                    ? new Date()
                    : null,
            actorId: user?.id ?? null,
            changeSummary: input.treatment.change_summary ?? 'Initial treatment content',
        });
    }

    if (allowPricingUpdates) {
        await recordPriceAuditEntry({
            procedureId,
            staffId: null,
            changeType: 'create',
            oldPrice: null,
            newPrice: syncedPricing.price,
            oldPriceText: null,
            newPriceText: syncedPricing.priceText,
            oldPricingConfig: null,
            newPricingConfig: syncedPricing.pricingConfig,
            changedBy: user?.id ?? null,
            changedByName: user?.email ?? null,
            ipAddress: auditContext?.ipAddress ?? null,
            userAgent: auditContext?.userAgent ?? null,
            metadata: {
                path: 'procedures.create',
            },
        });
    }

    await syncProcedureTriangleBestEffort(procedureId, input.category ?? null);

    if (manualSlugOverride) {
        log.info('Procedure slug manually overridden', {
            route: 'procedures.service',
            procedureId,
            previousSlug: generatedSlug,
            requestedSlug,
            resolvedSlug,
            actorId: user?.id ?? null,
            reason: input.slug_override_reason ?? null,
        });
    }

    return findProcedureById(procedureId);
}

export async function getProcedureInService(
    slugOrId: string,
    lang?: string,
    options?: { includeMedia?: boolean }
) {
    const procedure = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!procedure) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const [assignedStaff, steps, rawTreatment, rawMediaAssets] = await Promise.all([
        listAssignedStaffForProcedure(procedure.id),
        listStepsForProcedure(procedure.id),
        getProcedureTreatmentByProcedureId(procedure.id, lang ?? 'pl'),
        options?.includeMedia
            ? listProcedureMediaAssets({ procedureId: procedure.id })
            : Promise.resolve(undefined),
    ]);

    const staffIdsStr = procedure.assigned_staff_ids as string | null;
    const assignedStaffIds = staffIdsStr ? staffIdsStr.split(',').map(Number) : [];
    const staffIdsJson = procedure.staff_ids as string | null;
    const staffIds = parseStaffIds(staffIdsJson);

    let result: Record<string, unknown> & {
        id: number;
        steps: Record<string, unknown>[];
        treatment?: Record<string, unknown>;
    } = {
        ...procedure,
        pricing_config: resolveProcedurePricingConfig({
            price: procedure.price as number | null,
            price_text: procedure.price_text as string | null,
            pricing_config: procedure.pricing_config,
        }),
        assigned_staff_ids: assignedStaffIds,
        staff_ids: staffIds,
        assigned_staff: assignedStaff,
        steps,
        ...(rawMediaAssets !== undefined ? { mediaAssets: rawMediaAssets } : {}),
    };

    let treatment = rawTreatment;

    // Editorial procedure_treatments rows are normally only authored in PL. For EN/DE
    // requests, fall back to the PL row's structured_sections skeleton when the
    // localized row is missing or empty — content_translations `sec__*` patches below
    // localise titles/bodies/bullets/FAQs onto that skeleton. Without this fallback,
    // EN/DE clients receive an empty `structured_sections` array and the modal degrades
    // to the legacy description view (PL-only modern rendering bug).
    if (lang && lang !== 'pl') {
        const localizedRuntime = (treatment?.runtimeFieldValues ?? null) as {
            structured_sections?: unknown;
        } | null;
        const localizedSections = Array.isArray(localizedRuntime?.structured_sections)
            ? (localizedRuntime!.structured_sections as unknown[])
            : [];
        if (localizedSections.length === 0) {
            const fallback = await getProcedureTreatmentByProcedureId(procedure.id, 'pl');
            const fallbackRuntime = (fallback?.runtimeFieldValues ?? null) as {
                structured_sections?: unknown;
            } | null;
            const fallbackSections = Array.isArray(fallbackRuntime?.structured_sections)
                ? (fallbackRuntime!.structured_sections as unknown[])
                : [];
            if (fallback && fallbackSections.length > 0) {
                if (!treatment) {
                    treatment = { ...fallback, locale: lang };
                } else {
                    treatment = {
                        ...treatment,
                        runtimeFieldValues: {
                            ...((treatment.runtimeFieldValues as Record<string, unknown> | null) ??
                                {}),
                            structured_sections: fallbackSections,
                        },
                    };
                }
            }
        }
    }

    if (treatment) {
        const runtimeFieldValues = treatment.runtimeFieldValues as Record<string, unknown> | null;
        const structuredSectionsFromRuntime = Array.isArray(runtimeFieldValues?.structured_sections)
            ? runtimeFieldValues.structured_sections
            : [];

        result = {
            ...result,
            treatment: {
                locale: treatment.locale,
                duration: treatment.duration,
                objective: treatment.objective,
                scope: treatment.scope,
                about_procedure: treatment.aboutProcedure,
                indications: treatment.indications,
                effects: treatment.effects,
                procedure_course: treatment.procedureCourse,
                consultation_and_qualification: treatment.consultationAndQualification,
                preparation_for_procedure: treatment.preparationForProcedure,
                convalescence: treatment.convalescence,
                contraindications: treatment.contraindications,
                possible_complications: treatment.possibleComplications,
                prerequisites: treatment.prerequisites,
                workflow_inputs: treatment.workflowInputs,
                workflow_outputs: treatment.workflowOutputs,
                workflow_steps: treatment.workflowSteps,
                workflow_roles: treatment.workflowRoles,
                workflow_responsibilities: treatment.workflowResponsibilities,
                workflow_approvals: treatment.workflowApprovals,
                workflow_dependencies: treatment.workflowDependencies,
                workflow_attachments: treatment.workflowAttachments,
                custom_field_definitions: treatment.customFieldDefinitions,
                runtime_field_schema: treatment.runtimeFieldSchema,
                runtime_field_values: treatment.runtimeFieldValues,
                structured_sections: structuredSectionsFromRuntime,
                workflow_version: treatment.workflowVersion,
                rich_content_blocks: treatment.richContentBlocks,
                editorial_status: treatment.editorialStatus,
                editorial_notes: treatment.editorialNotes,
                content_tags: treatment.contentTags,
                content_categories: treatment.contentCategories,
                related_treatments: treatment.relatedTreatments,
                scheduled_publish_at: treatment.scheduledPublishAt,
                published_at: treatment.publishedAt,
                unpublished_at: treatment.unpublishedAt,
            },
        };
    }

    if (lang && lang !== 'pl') {
        const procTranslations = await listProcedureFieldTranslations(lang, procedure.id);
        if (procTranslations.length > 0) {
            const topLevel: Record<string, string> = {};
            const secTranslations: Record<string, string> = {};

            for (const t of procTranslations) {
                if (t.field_name === 'category' || t.field_name === 'subcategory') continue;
                if (!t.value) continue;
                if (t.field_name.startsWith('sec__')) {
                    secTranslations[t.field_name] = t.value;
                } else {
                    topLevel[t.field_name] = t.value;
                }
            }

            result = { ...result, ...topLevel };

            if (Object.keys(secTranslations).length > 0) {
                const rawSections = (result as Record<string, unknown>).treatment as
                    | { structured_sections?: unknown }
                    | undefined;
                const sections = Array.isArray(rawSections?.structured_sections)
                    ? (rawSections.structured_sections as Array<Record<string, unknown>>)
                    : [];

                if (sections.length > 0) {
                    const patched = applyStructuredSectionTranslations(sections, secTranslations);
                    (result as Record<string, unknown>).treatment = {
                        ...(rawSections as Record<string, unknown>),
                        structured_sections: patched,
                    };
                }
            }
        }

        if (steps.length > 0) {
            const stepIds = steps.map((s) => s.id as number);
            const stepTranslations = await listStepTranslations(lang, stepIds);
            result.steps = applyTranslations(steps, stepTranslations);
        }
    }

    const treatmentForNorm = result.treatment as
        | { structured_sections?: unknown; runtime_field_values?: Record<string, unknown> | null }
        | undefined;

    const normalizedFaqs = extractFaqsFromTreatment(
        treatmentForNorm?.structured_sections as Parameters<typeof extractFaqsFromTreatment>[0],
        treatmentForNorm?.runtime_field_values
    );
    const normalizedStructuredSections = normalizeStructuredSectionsForModal(
        mergeProcedureStructuredSectionsFromTreatment(treatmentForNorm)
    );

    return { ...result, normalizedFaqs, normalizedStructuredSections };
}

export async function updateProcedureInService(
    slugOrId: string,
    input: {
        name?: string;
        slug?: string | null;
        h1?: string | null;
        slug_override_confirmed?: boolean;
        slug_override_reason?: string | null;
        seo_override_justification?: string | null;
        category?: string | null;
        subcategory?: string | null;
        description?: string | null;
        detailed_description?: string | null;
        requirements?: string | null;
        preparations?: string | null;
        contraindications?: string | null;
        adverse_events?: string | null;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        duration_minutes?: number;
        image_url?: string | null;
        service_id?: number | null;
        is_active?: unknown;
        is_featured?: unknown;
        staff_ids?: number[];
        seo_title?: string | null;
        seo_description?: string | null;
        seo_keywords?: string | null;
        canonical_url?: string | null;
        og_title?: string | null;
        og_description?: string | null;
        og_image_url?: string | null;
        og_image_alt?: string | null;
        image_alt?: string | null;
        seo_score?: number;
        schema_markup?: string | null;
        treatment?: {
            locale?: 'pl' | 'en' | 'de';
            duration?: string | null;
            objective?: string | null;
            scope?: string | null;
            about_procedure?: string | null;
            indications?: string | null;
            effects?: string | null;
            procedure_course?: string | null;
            consultation_and_qualification?: string | null;
            preparation_for_procedure?: string | null;
            convalescence?: string | null;
            contraindications?: string | null;
            possible_complications?: string | null;
            prerequisites?: string[];
            workflow_inputs?: unknown;
            workflow_outputs?: unknown;
            workflow_steps?: unknown;
            workflow_roles?: unknown;
            workflow_responsibilities?: unknown;
            workflow_approvals?: unknown;
            workflow_dependencies?: unknown;
            workflow_attachments?: unknown;
            custom_field_definitions?: unknown;
            runtime_field_schema?: Record<string, unknown> | null;
            runtime_field_values?: Record<string, unknown> | null;
            structured_sections?: unknown;
            workflow_version?: number;
            rich_content_blocks?: unknown;
            editorial_status?:
                | 'draft'
                | 'in_review'
                | 'approved'
                | 'scheduled'
                | 'published'
                | 'archived';
            editorial_notes?: string | null;
            content_tags?: string[];
            content_categories?: string[];
            related_treatments?: number[];
            scheduled_publish_at?: string | null;
            published_at?: string | null;
            unpublished_at?: string | null;
            change_summary?: string | null;
        };
    },
    user: JwtPayload | null,
    auditContext?: {
        requestId?: string | null;
        ipAddress?: string | null;
        userAgent?: string | null;
    },
    options?: {
        allowPricingUpdates?: boolean;
    }
) {
    const allowPricingUpdates = options?.allowPricingUpdates === true;
    const existing = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number; price: number | null })
        | null;

    if (!existing) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const syncedPricing = allowPricingUpdates
        ? syncProcedurePricingFields({
              existing: {
                  price: Number(existing.price ?? 0),
                  priceText: (existing.price_text as string | null) ?? null,
                  pricingConfig: (existing.pricing_config as unknown) ?? null,
              },
              updates: {
                  price: input.price,
                  priceText: input.price_text,
                  pricingConfig: input.pricing_config,
              },
              priceTextPolicy: 'preserve',
          })
        : {
              price: (existing.price as number | null) ?? null,
              priceText: (existing.price_text as string | null) ?? null,
              pricingConfig: (existing.pricing_config as unknown) ?? null,
          };

    const staffIdsJson =
        input.staff_ids !== undefined
            ? JSON.stringify(input.staff_ids)
            : (existing.staff_ids as string);

    const resolvedName = input.name ?? String(existing.name);
    const generatedSlug = generateSeoSlug(resolvedName);
    const requestedSlug =
        input.slug !== undefined
            ? normalizeSlug(input.slug)
            : normalizeSlug((existing.slug as string | null | undefined) ?? null);
    const slugSeed = requestedSlug ?? generatedSlug;
    if (!slugSeed) {
        throw new ProceduresDomainError('Invalid slug generated for procedure', 400);
    }

    const manualSlugOverride = requestedSlug
        ? isManualSlugOverride(requestedSlug, generatedSlug)
        : false;
    if (manualSlugOverride && input.slug_override_confirmed !== true) {
        throw new ProceduresDomainError(
            'Manual slug override requires explicit confirmation',
            400,
            {
                suggestions: buildSlugAlternatives(generatedSlug),
            }
        );
    }

    const finalSlug = await ensureUniqueProcedureSlug(slugSeed, existing.id);

    if (
        manualSlugOverride &&
        requestedSlug &&
        (requestedSlug.length < PROCEDURE_SEO_RULES.slug.min ||
            requestedSlug.length > PROCEDURE_SEO_RULES.slug.max)
    ) {
        throw new ProceduresDomainError(
            `Slug must be ${PROCEDURE_SEO_RULES.slug.min}-${PROCEDURE_SEO_RULES.slug.max} characters`,
            400
        );
    }

    const duplicates = await detectProcedureMetaDuplicates({
        procedureId: existing.id,
        seoTitle:
            input.seo_title !== undefined
                ? input.seo_title
                : ((existing.seo_title as string | null) ?? null),
        seoDescription:
            input.seo_description !== undefined
                ? input.seo_description
                : ((existing.seo_description as string | null) ?? null),
    });

    const targetStatus = input.treatment?.editorial_status ?? 'draft';
    const publishValidationReport = validateProcedureSeo({
        name: resolvedName,
        slug: finalSlug,
        seoTitle:
            input.seo_title !== undefined
                ? input.seo_title
                : ((existing.seo_title as string | null) ?? null),
        seoDescription:
            input.seo_description !== undefined
                ? input.seo_description
                : ((existing.seo_description as string | null) ?? null),
        seoKeywords:
            input.seo_keywords !== undefined
                ? input.seo_keywords
                : ((existing.seo_keywords as string | null) ?? null),
        description:
            input.description !== undefined
                ? input.description
                : ((existing.description as string | null) ?? null),
        canonicalUrl:
            input.canonical_url !== undefined
                ? input.canonical_url
                : ((existing.canonical_url as string | null) ?? null),
        ogTitle:
            input.og_title !== undefined
                ? input.og_title
                : ((existing.og_title as string | null) ?? null),
        ogDescription:
            input.og_description !== undefined
                ? input.og_description
                : ((existing.og_description as string | null) ?? null),
        imageAlt:
            input.image_alt !== undefined
                ? input.image_alt
                : ((existing.image_alt as string | null) ?? null),
        hasImage: Boolean(
            input.image_url !== undefined
                ? input.image_url
                : ((existing.image_url as string | null) ?? null)
        ),
        duplicateMetaTitle: duplicates.duplicateMetaTitle,
        duplicateMetaDescription: duplicates.duplicateMetaDescription,
        targetStatus,
        treatment: {
            ...input.treatment,
            runtime_field_values: resolveTreatmentRuntimeFieldValues({
                runtimeFieldValues: input.treatment?.runtime_field_values,
                structuredSections: input.treatment?.structured_sections,
                h1: input.h1 ?? undefined,
            }),
            structured_sections: Array.isArray(input.treatment?.structured_sections)
                ? (input.treatment?.structured_sections as never[])
                : [],
        },
    });

    if (
        publishValidationReport.criticalBlockers.length > 0 &&
        publishValidationReport.canPublish === false
    ) {
        throw new ProceduresDomainError('Publish blocked by critical SEO requirements', 400, {
            report: publishValidationReport,
        });
    }

    if (
        (targetStatus === 'published' || targetStatus === 'scheduled') &&
        publishValidationReport.score < PROCEDURE_SEO_RULES.publishMinScore &&
        !input.seo_override_justification?.trim()
    ) {
        throw new ProceduresDomainError(
            'SEO score below publish threshold. Add override justification to proceed.',
            400,
            {
                report: publishValidationReport,
            }
        );
    }

    const canonicalUrl =
        input.canonical_url !== undefined
            ? input.canonical_url?.trim()
                ? input.canonical_url
                : buildProcedureCanonicalUrl(finalSlug)
            : ((existing.canonical_url as string | null | undefined) ??
              buildProcedureCanonicalUrl(finalSlug));

    const txResult = await updateProcedureAtomic({
        id: existing.id,
        previousSlug: (existing.slug as string | null | undefined) ?? null,
        slug: finalSlug,
        name: resolvedName,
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
        detailedDescription:
            input.detailed_description !== undefined
                ? input.detailed_description
                : (existing.detailed_description as string | null),
        requirements:
            input.requirements !== undefined
                ? input.requirements
                : (existing.requirements as string | null),
        preparations:
            input.preparations !== undefined
                ? input.preparations
                : (existing.preparations as string | null),
        contraindications:
            input.contraindications !== undefined
                ? input.contraindications
                : (existing.contraindications as string | null),
        adverseEvents:
            input.adverse_events !== undefined
                ? input.adverse_events
                : (existing.adverse_events as string | null),
        price: syncedPricing.price,
        priceText: syncedPricing.priceText,
        pricingConfig: syncedPricing.pricingConfig,
        durationMinutes: input.duration_minutes ?? (existing.duration_minutes as number),
        imageUrl: normalizeImageUrl(
            input.image_url !== undefined ? input.image_url : (existing.image_url as string | null)
        ),
        isActive: toBool(input.is_active, toBool(existing.is_active)),
        isFeatured: toBool(input.is_featured, toBool(existing.is_featured)),
        staffIdsJson,
        serviceId:
            input.service_id !== undefined
                ? input.service_id
                : (existing.service_id as number | null),
        seoTitle:
            input.seo_title !== undefined ? input.seo_title : (existing.seo_title as string | null),
        seoDescription:
            input.seo_description !== undefined
                ? input.seo_description
                : (existing.seo_description as string | null),
        seoKeywords:
            input.seo_keywords !== undefined
                ? input.seo_keywords
                : (existing.seo_keywords as string | null),
        canonicalUrl,
        ogTitle:
            input.og_title !== undefined ? input.og_title : (existing.og_title as string | null),
        ogDescription:
            input.og_description !== undefined
                ? input.og_description
                : (existing.og_description as string | null),
        ogImageUrl:
            input.og_image_url !== undefined
                ? input.og_image_url
                : (existing.og_image_url as string | null),
        ogImageAlt:
            input.og_image_alt !== undefined
                ? input.og_image_alt
                : (existing.og_image_alt as string | null),
        imageAlt:
            input.image_alt !== undefined ? input.image_alt : (existing.image_alt as string | null),
        seoScore: input.seo_score ?? (existing.seo_score as number) ?? 0,
        seoData: (existing.seo_data as unknown) ?? null,
        /** Omit when undefined so we do not overwrite; `null`/empty clears JSON-LD when sent. */
        schemaMarkup: input.schema_markup !== undefined ? input.schema_markup : undefined,
        staffIds: input.staff_ids,
        priceChange:
            allowPricingUpdates &&
            syncedPricing.price != null &&
            syncedPricing.price !== Number(existing.price)
                ? {
                      oldPrice: Number(existing.price),
                      newPrice: syncedPricing.price,
                      changedBy: user?.id ?? null,
                  }
                : undefined,
    });

    const updated = (txResult.procedure ?? (await findProcedureById(existing.id))) as
        | (Record<string, unknown> & { _previous_slug?: string; _current_slug?: string })
        | null;

    if (!updated) {
        throw new ProceduresDomainError('Failed to update procedure', 500);
    }

    // Normalise assigned_staff_ids from the STRING_AGG comma-string returned by
    // findProcedureById into a number[] so the PUT response matches the shape
    // that GET /api/procedures/:id returns after normalisation in getProcedureInService.
    const rawAssignedIds = (updated as Record<string, unknown>).assigned_staff_ids;
    if (typeof rawAssignedIds === 'string') {
        (updated as Record<string, unknown>).assigned_staff_ids = rawAssignedIds.trim()
            ? rawAssignedIds.split(',').map(Number).filter(Number.isFinite)
            : [];
    } else if (rawAssignedIds == null) {
        (updated as Record<string, unknown>).assigned_staff_ids = [];
    }

    await syncPriceManagerProcedureOptions({
        category: (updated.category as string | null | undefined) ?? null,
        procedureName: (updated.name as string | null | undefined) ?? null,
        procedureId: existing.id,
    });

    updated._previous_slug = txResult.previousSlug ?? undefined;
    updated._current_slug = txResult.currentSlug;

    const nextCategory = (updated.category as string | null | undefined) ?? null;
    await syncProcedureTriangleBestEffort(existing.id, nextCategory);

    if (input.treatment) {
        await upsertProcedureTreatment({
            procedureId: existing.id,
            locale: input.treatment.locale ?? 'pl',
            duration: input.treatment.duration ?? null,
            objective: input.treatment.objective ?? null,
            scope: input.treatment.scope ?? null,
            aboutProcedure: input.treatment.about_procedure ?? null,
            indications: input.treatment.indications ?? null,
            effects: input.treatment.effects ?? null,
            procedureCourse: input.treatment.procedure_course ?? null,
            consultationAndQualification: input.treatment.consultation_and_qualification ?? null,
            preparationForProcedure: input.treatment.preparation_for_procedure ?? null,
            convalescence: input.treatment.convalescence ?? null,
            contraindications: input.treatment.contraindications ?? null,
            possibleComplications: input.treatment.possible_complications ?? null,
            prerequisites: input.treatment.prerequisites ?? [],
            workflowInputs: input.treatment.workflow_inputs ?? [],
            workflowOutputs: input.treatment.workflow_outputs ?? [],
            workflowSteps: input.treatment.workflow_steps ?? [],
            workflowRoles: input.treatment.workflow_roles ?? [],
            workflowResponsibilities: input.treatment.workflow_responsibilities ?? [],
            workflowApprovals: input.treatment.workflow_approvals ?? [],
            workflowDependencies: input.treatment.workflow_dependencies ?? [],
            workflowAttachments: input.treatment.workflow_attachments ?? [],
            customFieldDefinitions: input.treatment.custom_field_definitions ?? [],
            runtimeFieldSchema: input.treatment.runtime_field_schema ?? null,
            runtimeFieldValues: resolveTreatmentRuntimeFieldValues({
                runtimeFieldValues: input.treatment.runtime_field_values,
                structuredSections: input.treatment.structured_sections,
                h1: input.h1 ?? undefined,
            }),
            workflowVersion: input.treatment.workflow_version ?? 1,
            richContentBlocks: input.treatment.rich_content_blocks ?? [],
            editorialStatus: input.treatment.editorial_status ?? 'draft',
            editorialNotes: input.treatment.editorial_notes ?? null,
            contentTags: input.treatment.content_tags ?? [],
            contentCategories: input.treatment.content_categories ?? [],
            relatedTreatments: input.treatment.related_treatments ?? [],
            scheduledPublishAt: input.treatment.scheduled_publish_at
                ? new Date(input.treatment.scheduled_publish_at)
                : null,
            publishedAt: input.treatment.published_at
                ? new Date(input.treatment.published_at)
                : null,
            unpublishedAt: input.treatment.unpublished_at
                ? new Date(input.treatment.unpublished_at)
                : null,
            approvedBy:
                input.treatment.editorial_status === 'approved' ||
                input.treatment.editorial_status === 'published'
                    ? (user?.id ?? null)
                    : null,
            approvedAt:
                input.treatment.editorial_status === 'approved' ||
                input.treatment.editorial_status === 'published'
                    ? new Date()
                    : null,
            actorId: user?.id ?? null,
            changeSummary: input.treatment.change_summary ?? 'Procedure treatment update',
        });
    }

    if (manualSlugOverride) {
        log.info('Procedure slug manually overridden', {
            route: 'procedures.service',
            procedureId: existing.id,
            previousSlug: existing.slug,
            requestedSlug,
            resolvedSlug: finalSlug,
            actorId: user?.id ?? null,
            reason: input.slug_override_reason ?? null,
        });
    }

    if (user?.role === 'superadmin') {
        await recordSuperadminAuditEntry({
            userId: user.id,
            action: SUPERADMIN_AUDIT_ACTIONS.UPDATE_PROCEDURE,
            resourceType: 'procedure',
            resourceId: existing.id,
            beforeState: {
                id: existing.id,
                name: existing.name,
                slug: existing.slug,
                category: existing.category,
                subcategory: existing.subcategory,
                description: existing.description,
                price: existing.price,
                priceText: existing.price_text,
                isActive: existing.is_active,
                isFeatured: existing.is_featured,
            },
            afterState: {
                id: updated.id,
                name: updated.name,
                slug: updated.slug,
                category: updated.category,
                subcategory: updated.subcategory,
                description: updated.description,
                price: updated.price,
                priceText: updated.price_text,
                isActive: updated.is_active,
                isFeatured: updated.is_featured,
            },
            metadata: {
                treatmentUpdated: Boolean(input.treatment),
                manualSlugOverride,
            },
            ...buildSuperadminAuditContext(auditContext ?? {}),
        });
    }

    return updated;
}

export async function listProcedureTreatmentVersionsInService(procedureId: number, locale: string) {
    return listProcedureTreatmentVersions(procedureId, locale);
}

export async function listProcedureTreatmentCommentsInService(procedureId: number, locale: string) {
    return listProcedureTreatmentComments(procedureId, locale);
}

export async function addProcedureTreatmentCommentInService(input: {
    procedureId: number;
    locale: 'pl' | 'en' | 'de';
    comment: string;
    actorId?: number | null;
}) {
    const treatment = await getProcedureTreatmentByProcedureId(input.procedureId, input.locale);
    if (!treatment) {
        throw new ProceduresDomainError('Procedure treatment not found for locale', 404);
    }

    return addProcedureTreatmentComment({
        procedureId: input.procedureId,
        treatmentId: treatment.id,
        locale: input.locale,
        comment: input.comment,
        actorId: input.actorId ?? null,
    });
}

export async function revertProcedureTreatmentVersionInService(input: {
    procedureId: number;
    locale: 'pl' | 'en' | 'de';
    versionId: number;
    actorId?: number | null;
}) {
    const reverted = await revertProcedureTreatmentVersion({
        procedureId: input.procedureId,
        locale: input.locale,
        versionId: input.versionId,
        actorId: input.actorId ?? null,
    });

    if (!reverted) {
        throw new ProceduresDomainError('Procedure treatment version not found', 404);
    }

    return reverted;
}

export async function deleteProcedureInService(
    slugOrId: string,
    user?: JwtPayload | null,
    auditContext?: {
        requestId?: string | null;
        ipAddress?: string | null;
        userAgent?: string | null;
    }
) {
    const existing = (await findProcedureBySlugOrId(slugOrId, parseRouteId(slugOrId))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new ProceduresDomainError('Procedure not found', 404);
    }

    const beforeState = {
        id: existing.id,
        name: existing.name,
        slug: existing.slug,
        category: existing.category,
        subcategory: existing.subcategory,
        description: existing.description,
        price: existing.price,
        priceText: existing.price_text,
    };

    await deleteProcedure(existing.id);
    await removePriceManagerProcedureNameOptionsByProcedureIds([existing.id]);

    if (user?.role === 'superadmin') {
        await recordSuperadminAuditEntry({
            userId: user.id,
            action: SUPERADMIN_AUDIT_ACTIONS.DELETE_PROCEDURE,
            resourceType: 'procedure',
            resourceId: existing.id,
            beforeState,
            afterState: null,
            metadata: {
                deletedSlug: existing.slug,
            },
            ...buildSuperadminAuditContext(auditContext ?? {}),
        });
    }
}
