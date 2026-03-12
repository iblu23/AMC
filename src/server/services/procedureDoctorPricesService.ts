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
import { findProcedureById } from '@/server/repositories/procedures.repository';
import { findStaffById } from '@/server/repositories/staff.repository';
import {
    resolveProcedurePricingConfig,
    syncBaseProcedurePricingConfig,
} from '@/domains/procedures/services/pricing';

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

export async function createProcedureDoctorPriceInService(input: {
    procedure_id: number;
    staff_id: number;
    price: number;
    price_text?: string | null;
    pricing_config?: unknown;
}) {
    const [procedureRecord, staffRecord, existing] = await Promise.all([
        findProcedureById(input.procedure_id),
        findStaffById(input.staff_id),
        findProcedureDoctorPriceForStaffAndProcedure(input.staff_id, input.procedure_id),
    ]);

    if (!procedureRecord) {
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
    const pricingConfig = buildProcedureDoctorPricingConfig({
        defaultPrice: normalizeNumber((procedureRecord as Record<string, unknown>).price),
        defaultPriceText: normalizeOptionalText(
            ((procedureRecord as Record<string, unknown>).price_text as
                | string
                | null
                | undefined) ?? null
        ),
        defaultPricingConfig: (procedureRecord as Record<string, unknown>).pricing_config,
        overridePrice: input.price,
        overridePriceText,
        overridePricingConfig: input.pricing_config,
    });

    const createdId = await createProcedureDoctorPrice({
        procedureId: input.procedure_id,
        staffId: input.staff_id,
        price: input.price,
        priceText: overridePriceText,
        pricingConfig,
    });

    if (!createdId) {
        throw new ProcedureDoctorPricesDomainError('Failed to create doctor price', 500);
    }

    const created = await findProcedureDoctorPriceById(createdId);
    if (!created) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found after creation', 500);
    }

    return {
        ...created,
        price_text: overridePriceText,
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
    }
) {
    const existing = await findProcedureDoctorPriceById(id);

    if (!existing) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found', 404);
    }

    const nextProcedureId = input.procedure_id ?? existing.procedure_id;
    const nextStaffId = input.staff_id ?? existing.staff_id;

    const [procedureRecord, staffRecord, duplicate] = await Promise.all([
        findProcedureById(nextProcedureId),
        findStaffById(nextStaffId),
        findProcedureDoctorPriceForStaffAndProcedure(nextStaffId, nextProcedureId),
    ]);

    if (!procedureRecord) {
        throw new ProcedureDoctorPricesDomainError('Procedure not found', 404);
    }

    assertActiveDoctor(staffRecord as Record<string, unknown> | null);

    if (duplicate && duplicate.id !== id) {
        throw new ProcedureDoctorPricesDomainError(
            'Doctor already has a custom price for this procedure',
            409
        );
    }

    const nextPrice = input.price ?? existing.price;
    const nextPriceText =
        input.price_text !== undefined
            ? normalizeOptionalText(input.price_text)
            : normalizeOptionalText(existing.price_text);

    const pricingConfig = buildProcedureDoctorPricingConfig({
        defaultPrice: normalizeNumber((procedureRecord as Record<string, unknown>).price),
        defaultPriceText: normalizeOptionalText(
            ((procedureRecord as Record<string, unknown>).price_text as
                | string
                | null
                | undefined) ?? null
        ),
        defaultPricingConfig: (procedureRecord as Record<string, unknown>).pricing_config,
        overridePrice: nextPrice,
        overridePriceText: nextPriceText,
        overridePricingConfig:
            input.pricing_config !== undefined ? input.pricing_config : existing.pricing_config,
    });

    await updateProcedureDoctorPrice(id, {
        procedureId: nextProcedureId,
        staffId: nextStaffId,
        price: nextPrice,
        priceText: nextPriceText,
        pricingConfig,
    });

    const updated = await findProcedureDoctorPriceById(id);
    if (!updated) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found after update', 500);
    }

    return {
        ...updated,
        price: nextPrice,
        price_text: nextPriceText,
        pricing_config: pricingConfig,
        default_pricing_config: resolveProcedurePricingConfig({
            price: updated.default_price,
            price_text: normalizeOptionalText(updated.default_price_text),
            pricing_config: updated.default_pricing_config,
        }),
    };
}

export async function deleteProcedureDoctorPriceInService(id: number) {
    const existing = await findProcedureDoctorPriceById(id);

    if (!existing) {
        throw new ProcedureDoctorPricesDomainError('Doctor price not found', 404);
    }

    await deleteProcedureDoctorPrice(id);
}
