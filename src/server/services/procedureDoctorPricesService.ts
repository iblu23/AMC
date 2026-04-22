import {
    createProcedureDoctorPrice,
    deleteProcedureDoctorPrice,
    findProcedureDoctorPriceById,
    findProcedureDoctorPriceForStaffAndProcedure,
    listPricingDoctors,
    listProcedureDoctorPrices,
    updateProcedureDoctorPrice,
    type ProcedureDoctorPriceRecord,
} from '@/server/repositories/procedureDoctorPrices.repository';
import { db } from '@/db/drizzle';
import { priceCatalogEntries, procedures, priceCatalogEntryStaff } from '@/db/schema';
import { and, eq, or, sql } from 'drizzle-orm';
import { findStaffById } from '@/server/repositories/staff.repository';
import {
    resolveProcedurePricingConfig,
    syncBaseProcedurePricingConfig,
} from '@/domains/procedures/services/pricing';
import { recordPriceAuditEntry, type PriceAuditActor } from '@/server/services/priceAuditService';
import { syncProcedurePricingFields } from '@/server/services/procedurePricingSyncService';
import { syncEntryStaffToProcedure } from '@/server/services/triangleSyncService';

export class ProcedureDoctorPricesDomainError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = 'ProcedureDoctorPricesDomainError';
        this.statusCode = statusCode;
    }
}

function normalizeOptionalText(value: string | null | undefined) {
    if (value == null) {
        return null;
    }

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
}

function normalizePriceDescriptionKey(value: string | null | undefined) {
    const normalized = value?.trim().toLocaleLowerCase() ?? '';
    return normalized.length > 0 ? normalized : '__default__';
}

type PriceCatalogBaseEntry = {
    price_catalog_entry_id: number;
    linked_procedure_id: number | null;
    price: number | null;
    price_text: string | null;
    pricing_config: unknown;
};

async function findPriceCatalogBaseEntry(
    identifier: number
): Promise<PriceCatalogBaseEntry | null> {
    const rows = await db
        .select({
            price_catalog_entry_id: priceCatalogEntries.id,
            linked_procedure_id: priceCatalogEntries.procedureId,
            price: priceCatalogEntries.price,
            price_text: priceCatalogEntries.priceText,
            pricing_config: priceCatalogEntries.pricingConfig,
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

    return (rows[0] as PriceCatalogBaseEntry | undefined) ?? null;
}

async function syncBasePriceFromDoctorOverrides(procedureId: number) {
    if (!Number.isInteger(procedureId) || procedureId <= 0) {
        return;
    }

    const [baseEntryResult, overrides] = await Promise.all([
        db
            .select({
                price: priceCatalogEntries.price,
                price_text: priceCatalogEntries.priceText,
                pricing_config: priceCatalogEntries.pricingConfig,
            })
            .from(priceCatalogEntries)
            .where(eq(priceCatalogEntries.procedureId, procedureId))
            .limit(1),
        listProcedureDoctorPricesInService({ procedureId }),
    ]);

    const baseEntry = baseEntryResult[0];
    if (!baseEntry || overrides.length === 0) {
        return;
    }

    const deduplicated = new Map<
        string,
        {
            price: number;
            priceText: string | null;
            pricingConfig: unknown;
        }
    >();

    for (const override of overrides) {
        const priceText = normalizeOptionalText(override.price_text);
        const key = normalizePriceDescriptionKey(priceText);
        const previous = deduplicated.get(key);

        if (!previous || override.price < previous.price) {
            deduplicated.set(key, {
                price: override.price,
                priceText,
                pricingConfig: override.pricing_config,
            });
        }
    }

    const lowest = Array.from(deduplicated.values()).sort(
        (left, right) => left.price - right.price
    )[0];
    if (!lowest) {
        return;
    }

    const synced = syncProcedurePricingFields({
        existing: {
            price: baseEntry.price != null ? Number(baseEntry.price) || 0 : 0,
            priceText: normalizeOptionalText(baseEntry.price_text),
            pricingConfig: baseEntry.pricing_config,
        },
        updates: {
            price: lowest.price,
            priceText: lowest.priceText,
            pricingConfig: lowest.pricingConfig,
        },
        priceTextPolicy: 'preserve',
    });

    await db
        .update(priceCatalogEntries)
        .set({
            price: String(synced.price),
            priceText: synced.priceText,
            pricingConfig: synced.pricingConfig ?? null,
            updatedAt: new Date(),
        })
        .where(eq(priceCatalogEntries.procedureId, procedureId));

    await db
        .update(procedures)
        .set({
            price: String(synced.price),
            priceText: synced.priceText,
            pricingConfig: synced.pricingConfig ?? null,
            updatedAt: new Date(),
        })
        .where(eq(procedures.id, procedureId));
}

function normalizeNumber(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }

    return null;
}

function assertActiveDoctor(staffRecord: Record<string, unknown> | null) {
    if (!staffRecord) {
        throw new ProcedureDoctorPricesDomainError('Doctor not found', 404);
    }

    if (Number(staffRecord.is_active ?? 0) !== 1) {
        throw new ProcedureDoctorPricesDomainError('Doctor must be active', 400);
    }

    if (Number(staffRecord.is_doctor ?? 0) !== 1) {
        throw new ProcedureDoctorPricesDomainError(
            'Staff member must be classified as a doctor to have price overrides',
            400
        );
    }
}

export function buildProcedureDoctorPricingConfig(input: {
    defaultPrice: number | null;
    defaultPriceText: string | null;
    defaultPricingConfig: unknown;
    overridePrice: number;
    overridePriceText: string | null;
    overridePricingConfig?: unknown;
}) {
    const effectivePriceText = input.overridePriceText ?? input.defaultPriceText ?? null;

    if (input.overridePricingConfig != null) {
        return (
            resolveProcedurePricingConfig({
                price: input.overridePrice,
                price_text: effectivePriceText,
                pricing_config: input.overridePricingConfig,
            }) ?? input.overridePricingConfig
        );
    }

    const defaultConfig = resolveProcedurePricingConfig({
        price: input.defaultPrice,
        price_text: input.defaultPriceText,
        pricing_config: input.defaultPricingConfig,
    });

    if (defaultConfig) {
        return syncBaseProcedurePricingConfig(
            defaultConfig,
            input.overridePrice,
            effectivePriceText ?? ''
        );
    }

    return resolveProcedurePricingConfig({
        price: input.overridePrice,
        price_text: effectivePriceText,
        pricing_config: null,
    });
}

export function applyProcedureDoctorPriceOverride(
    procedure: Record<string, unknown>,
    override: ProcedureDoctorPriceRecord | null
) {
    if (!override) {
        return {
            procedure,
            meta: {
                priceSource: 'default' as const,
                staffId: null,
                staffName: null,
                doctorPriceId: null,
            },
        };
    }

    const effectivePriceText =
        normalizeOptionalText(override.price_text) ??
        normalizeOptionalText((procedure.price_text as string | null | undefined) ?? null);

    return {
        procedure: {
            ...procedure,
            price: override.price,
            price_text: effectivePriceText,
            pricing_config: buildProcedureDoctorPricingConfig({
                defaultPrice: normalizeNumber(procedure.price),
                defaultPriceText: normalizeOptionalText(
                    (procedure.price_text as string | null | undefined) ?? null
                ),
                defaultPricingConfig: procedure.pricing_config,
                overridePrice: override.price,
                overridePriceText: effectivePriceText,
                overridePricingConfig: override.pricing_config,
            }),
        },
        meta: {
            priceSource: 'doctor' as const,
            staffId: override.staff_id,
            staffName: override.staff_name,
            doctorPriceId: override.id,
        },
    };
}

export async function listPricingDoctorsInService() {
    return listPricingDoctors();
}

export async function listProcedureDoctorPricesInService(filters?: {
    staffId?: number;
    procedureId?: number;
    procedureIds?: number[];
    priceCatalogEntryIds?: number[];
}) {
    const rows = await listProcedureDoctorPrices(filters);

    return rows.map((row) => ({
        ...row,
        price_text: normalizeOptionalText(row.price_text),
        pricing_config: buildProcedureDoctorPricingConfig({
            defaultPrice: row.default_price,
            defaultPriceText: normalizeOptionalText(row.default_price_text),
            defaultPricingConfig: row.default_pricing_config,
            overridePrice: row.price,
            overridePriceText: normalizeOptionalText(row.price_text),
            overridePricingConfig: row.pricing_config,
        }),
        default_pricing_config: resolveProcedurePricingConfig({
            price: row.default_price,
            price_text: normalizeOptionalText(row.default_price_text),
            pricing_config: row.default_pricing_config,
        }),
    }));
}

export async function getProcedureDoctorPriceForStaffInService(
    procedureId: number,
    staffId: number
) {
    const row = await findProcedureDoctorPriceForStaffAndProcedure(staffId, procedureId);
    return row
        ? {
              ...row,
              price_text: normalizeOptionalText(row.price_text),
              pricing_config: buildProcedureDoctorPricingConfig({
                  defaultPrice: row.default_price,
                  defaultPriceText: normalizeOptionalText(row.default_price_text),
                  defaultPricingConfig: row.default_pricing_config,
                  overridePrice: row.price,
                  overridePriceText: normalizeOptionalText(row.price_text),
                  overridePricingConfig: row.pricing_config,
              }),
          }
        : null;
}

export async function createProcedureDoctorPriceInService(
    input: {
        procedure_id: number;
        staff_id: number;
        price: number;
        price_text?: string | null;
        pricing_config?: unknown;
        price_mode?: 'exact' | 'range';
        price_range_min?: number | null;
        price_range_max?: number | null;
    },
    auditContext?: PriceAuditActor
) {
    const [catalogBaseEntry, staffRecord, existing] = await Promise.all([
        findPriceCatalogBaseEntry(input.procedure_id),
        findStaffById(input.staff_id),
        findProcedureDoctorPriceForStaffAndProcedure(input.staff_id, input.procedure_id),
    ]);

    if (!catalogBaseEntry) {
        throw new ProcedureDoctorPricesDomainError('Procedure not found', 404);
    }

    assertActiveDoctor(staffRecord as Record<string, unknown> | null);

    if (existing) {
        throw new ProcedureDoctorPricesDomainError(
            'Doctor already has a custom price for this procedure',
            409
        );
    }

    const overridePriceText = normalizeOptionalText(input.price_text);
    const syncedPricing = syncProcedurePricingFields({
        existing: {
            price: normalizeNumber(catalogBaseEntry.price) ?? 0,
            priceText: normalizeOptionalText(catalogBaseEntry.price_text),
            pricingConfig: catalogBaseEntry.pricing_config,
        },
        updates: {
            price: input.price,
            priceText: overridePriceText,
            pricingConfig: input.pricing_config,
        },
        priceTextPolicy: 'preserve',
    });
    const pricingConfig = buildProcedureDoctorPricingConfig({
        defaultPrice: normalizeNumber(catalogBaseEntry.price),
        defaultPriceText: normalizeOptionalText(catalogBaseEntry.price_text),
        defaultPricingConfig: catalogBaseEntry.pricing_config,
        overridePrice: syncedPricing.price,
        overridePriceText: syncedPricing.priceText,
        overridePricingConfig: syncedPricing.pricingConfig,
    });

    const effectivePriceMode = input.price_mode ?? 'exact';
    const effectiveRangeMin =
        effectivePriceMode === 'range' ? (input.price_range_min ?? null) : null;
    const effectiveRangeMax =
        effectivePriceMode === 'range' ? (input.price_range_max ?? null) : null;

    const createdId = await createProcedureDoctorPrice({
        procedureId: input.procedure_id,
        staffId: input.staff_id,
        price: syncedPricing.price,
        priceText: syncedPricing.priceText,
        pricingConfig,
        priceMode: effectivePriceMode,
        priceRangeMin: effectiveRangeMin,
        priceRangeMax: effectiveRangeMax,
    });

    if (!createdId) {
        throw new ProcedureDoctorPricesDomainError('Failed to create doctor price', 500);
    }

    const created = await findProcedureDoctorPriceById(createdId);
    if (!created) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found after creation', 500);
    }

    await recordPriceAuditEntry({
        procedureId: catalogBaseEntry.linked_procedure_id,
        staffId: input.staff_id,
        changeType: 'doctor_override_create',
        oldPrice: null,
        newPrice: syncedPricing.price,
        oldPriceText: null,
        newPriceText: syncedPricing.priceText,
        oldPricingConfig: null,
        newPricingConfig: pricingConfig,
        changedBy: auditContext?.changedBy ?? null,
        changedByName: auditContext?.changedByName ?? null,
        ipAddress: auditContext?.ipAddress ?? null,
        userAgent: auditContext?.userAgent ?? null,
        metadata: {
            path: 'doctor-override.create',
        },
    });

    if (catalogBaseEntry.linked_procedure_id != null) {
        await syncBasePriceFromDoctorOverrides(catalogBaseEntry.linked_procedure_id);
    }

    // Triangle sync: ensure staff is linked to the price catalog entry
    await db
        .insert((await import('@/db/schema')).priceCatalogEntryStaff)
        .values({
            priceCatalogEntryId: catalogBaseEntry.price_catalog_entry_id,
            staffId: input.staff_id,
        })
        .onConflictDoNothing();
    void syncEntryStaffToProcedure(catalogBaseEntry.price_catalog_entry_id).catch(() => {});

    return {
        ...created,
        price_text: syncedPricing.priceText,
        pricing_config: pricingConfig,
        default_pricing_config: resolveProcedurePricingConfig({
            price: created.default_price,
            price_text: normalizeOptionalText(created.default_price_text),
            pricing_config: created.default_pricing_config,
        }),
    };
}

export async function updateProcedureDoctorPriceInService(
    id: number,
    input: {
        procedure_id?: number;
        staff_id?: number;
        price?: number;
        price_text?: string | null;
        pricing_config?: unknown;
        price_mode?: 'exact' | 'range';
        price_range_min?: number | null;
        price_range_max?: number | null;
    },
    auditContext?: PriceAuditActor
) {
    const existing = await findProcedureDoctorPriceById(id);

    if (!existing) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found', 404);
    }

    const nextProcedureId = input.procedure_id ?? existing.procedure_id;
    const nextStaffId = input.staff_id ?? existing.staff_id;

    const [catalogBaseEntry, staffRecord, duplicate] = await Promise.all([
        findPriceCatalogBaseEntry(nextProcedureId),
        findStaffById(nextStaffId),
        findProcedureDoctorPriceForStaffAndProcedure(nextStaffId, nextProcedureId),
    ]);

    if (!catalogBaseEntry) {
        throw new ProcedureDoctorPricesDomainError('Procedure not found', 404);
    }

    assertActiveDoctor(staffRecord as Record<string, unknown> | null);

    if (duplicate && duplicate.id !== id) {
        throw new ProcedureDoctorPricesDomainError(
            'Doctor already has a custom price for this procedure',
            409
        );
    }

    const oldPrice = existing.price;
    const oldPriceText = normalizeOptionalText(existing.price_text);
    const oldPricingConfig = existing.pricing_config;

    const syncedPricing = syncProcedurePricingFields({
        existing: {
            price: oldPrice,
            priceText: oldPriceText,
            pricingConfig: oldPricingConfig,
        },
        updates: {
            price: input.price,
            priceText: input.price_text,
            pricingConfig: input.pricing_config,
        },
        priceTextPolicy: 'preserve',
    });

    const pricingConfig = buildProcedureDoctorPricingConfig({
        defaultPrice: normalizeNumber(catalogBaseEntry.price),
        defaultPriceText: normalizeOptionalText(catalogBaseEntry.price_text),
        defaultPricingConfig: catalogBaseEntry.pricing_config,
        overridePrice: syncedPricing.price,
        overridePriceText: syncedPricing.priceText,
        overridePricingConfig: syncedPricing.pricingConfig,
    });

    const nextPriceMode = input.price_mode ?? existing.price_mode ?? 'exact';
    const nextRangeMin =
        nextPriceMode === 'range'
            ? input.price_range_min !== undefined
                ? input.price_range_min
                : (existing.price_range_min ?? null)
            : null;
    const nextRangeMax =
        nextPriceMode === 'range'
            ? input.price_range_max !== undefined
                ? input.price_range_max
                : (existing.price_range_max ?? null)
            : null;

    await updateProcedureDoctorPrice(id, {
        procedureId: nextProcedureId,
        staffId: nextStaffId,
        price: syncedPricing.price,
        priceText: syncedPricing.priceText,
        pricingConfig,
        priceMode: nextPriceMode,
        priceRangeMin: nextRangeMin,
        priceRangeMax: nextRangeMax,
    });

    const updated = await findProcedureDoctorPriceById(id);
    if (!updated) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found after update', 500);
    }

    await recordPriceAuditEntry({
        procedureId: catalogBaseEntry.linked_procedure_id,
        staffId: nextStaffId,
        changeType: 'doctor_override_update',
        oldPrice,
        newPrice: syncedPricing.price,
        oldPriceText,
        newPriceText: syncedPricing.priceText,
        oldPricingConfig,
        newPricingConfig: pricingConfig,
        changedBy: auditContext?.changedBy ?? null,
        changedByName: auditContext?.changedByName ?? null,
        ipAddress: auditContext?.ipAddress ?? null,
        userAgent: auditContext?.userAgent ?? null,
        metadata: {
            path: 'doctor-override.update',
            overrideId: id,
        },
    });

    if (catalogBaseEntry.linked_procedure_id != null) {
        await syncBasePriceFromDoctorOverrides(catalogBaseEntry.linked_procedure_id);
    }

    return {
        ...updated,
        price: syncedPricing.price,
        price_text: syncedPricing.priceText,
        pricing_config: pricingConfig,
        default_pricing_config: resolveProcedurePricingConfig({
            price: updated.default_price,
            price_text: normalizeOptionalText(updated.default_price_text),
            pricing_config: updated.default_pricing_config,
        }),
    };
}

export async function deleteProcedureDoctorPriceInService(id: number, auditContext?: PriceAuditActor) {
    const existing = await findProcedureDoctorPriceById(id);
    if (!existing) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found', 404);
    }

    const linkedProcedureId = existing.linked_procedure_id ?? null;
    const oldPrice = existing.price;
    const oldPriceText = normalizeOptionalText(existing.price_text);
    const oldPricingConfig = existing.pricing_config;

    await deleteProcedureDoctorPrice(id);

    await recordPriceAuditEntry({
        procedureId: linkedProcedureId,
        staffId: existing.staff_id,
        changeType: 'doctor_override_delete',
        oldPrice,
        newPrice: null,
        oldPriceText,
        newPriceText: null,
        oldPricingConfig,
        newPricingConfig: null,
        changedBy: auditContext?.changedBy ?? null,
        changedByName: auditContext?.changedByName ?? null,
        ipAddress: auditContext?.ipAddress ?? null,
        userAgent: auditContext?.userAgent ?? null,
        metadata: {
            path: 'doctor-override.delete',
            overrideId: id,
        },
    });

    if (linkedProcedureId != null) {
        await syncBasePriceFromDoctorOverrides(linkedProcedureId);
    }

    await db
        .delete(priceCatalogEntryStaff)
        .where(
            and(
                eq(priceCatalogEntryStaff.priceCatalogEntryId, existing.price_catalog_entry_id),
                eq(priceCatalogEntryStaff.staffId, existing.staff_id)
            )
        );
    void syncEntryStaffToProcedure(existing.price_catalog_entry_id).catch(() => {});

    return { success: true };
}
