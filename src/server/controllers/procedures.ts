import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { trace } from '@opentelemetry/api';
import { ZodError } from 'zod';
import { requireServicesManage } from '@/app/api/procedures/auth';
import { verifyTokenFromRequest } from '@/server/services/authService';
import { processUploadedImage } from '@/server/services/imageUploadProcessing';
import { db } from '@/db/drizzle';
import { images } from '@/db/schema';
import {
    addProcedureTreatmentCommentInService,
    assignProcedureStaffInService,
    bulkDeleteProceduresInService,
    createProcedureInService,
    createProcedureStepInService,
    deleteProcedureStepInService,
    listCategoriesInService,
    listFeaturedProceduresInService,
    listProcedurePriceHistoryInService,
    listProcedureStepsInService,
    listPriceListInService,
    removeProcedureCategoryInService,
    reorderProcedureStepsInService,
    revertProcedureTreatmentVersionInService,
    saveProcedureStepsBulkInService,
    deleteProcedureInService,
    getProcedureInService,
    listProcedureTreatmentCommentsInService,
    listProcedureTreatmentVersionsInService,
    listProceduresInService,
    ProceduresDomainError,
    updateProcedureStepInService,
    updateProcedureInService,
} from '@/server/services/proceduresService';
import {
    assignStaffSchema,
    procedureBulkDeleteSchema,
    procedureBulkPriceUpdateSchema,
    procedureCreateSchema,
    procedureStepSchema,
    procedureStepsBulkSchema,
    procedureStepUpdateSchema,
    procedureTreatmentCommentSchema,
    procedureTreatmentRevertSchema,
    procedureUpdateSchema,
    reorderStepsSchema,
} from '@/server/validators/procedures';
import { invalidateProceduresContent } from '@/lib/cache/invalidation';
import { buildCacheKey, cacheFetch, CACHE_PREFIX, CACHE_TTL } from '@/lib/cache/distributed';
import { formatCurrencyValue, type DisplayCurrency } from '@/lib/currency';
import { convertFromPln, getCurrentExchangeRates } from '@/server/services/exchangeRatesService';
import {
    calculateProcedurePricing,
    getLocalizedPricingText,
    resolveProcedurePricingConfig,
} from '@/domains/procedures/services/pricing';
import { procedurePricingRequestSchema } from '@/domains/procedures/validation/pricing';
import { getClientIp } from '@/server/utils/rateLimit';

function buildRequestAuditContext(request: Request) {
    return {
        requestId: request.headers.get('x-request-id') ?? 'unknown',
        ipAddress: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? 'unknown',
    };
}
import {
    applyProcedureDoctorPriceOverride,
    getProcedureDoctorPriceForStaffInService,
    listProcedureDoctorPricesInService,
} from '@/server/services/procedureDoctorPricesService';
import { resolveRequestedCurrency } from '@/server/services/requestCurrencyResolver';

const tracer = trace.getTracer('amc.procedures.controller');

function getPgCode(error: unknown): string | undefined {
    if (typeof error === 'object' && error !== null && 'code' in error) {
        const code = (error as { code?: unknown }).code;
        if (typeof code === 'string') return code;
    }
    // Unwrap Drizzle-wrapped errors (DrizzleQueryError stores pg error in cause)
    if (typeof error === 'object' && error !== null && 'cause' in error) {
        return getPgCode((error as { cause?: unknown }).cause);
    }
    return undefined;
}

function getPgConstraint(error: unknown): string | undefined {
    if (typeof error === 'object' && error !== null && 'constraint' in error) {
        const constraint = (error as { constraint?: unknown }).constraint;
        if (typeof constraint === 'string') return constraint;
    }
    if (typeof error === 'object' && error !== null && 'cause' in error) {
        return getPgConstraint((error as { cause?: unknown }).cause);
    }
    return undefined;
}

function getPgMessage(error: unknown): string | undefined {
    if (typeof error === 'object' && error !== null && 'message' in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === 'string') return message;
    }
    if (typeof error === 'object' && error !== null && 'cause' in error) {
        return getPgMessage((error as { cause?: unknown }).cause);
    }
    return undefined;
}

function isLegacyProcedureSchemaMismatchError(error: unknown): boolean {
    const pgCode = getPgCode(error);
    if (pgCode === '42703' || pgCode === '22P02') {
        return true;
    }

    if (pgCode === '23502') {
        const message = getPgMessage(error)?.toLowerCase() ?? '';
        return message.includes('column "price"') && message.includes('not-null');
    }

    return false;
}

function parseFormValue(value: FormDataEntryValue | null): string | undefined {
    if (value === null) return undefined;
    return String(value);
}

function parseOptionalJsonObject(value: string | null | undefined): unknown {
    if (!value || value.trim().length === 0) {
        return undefined;
    }

    try {
        return JSON.parse(value);
    } catch {
        throw new ProceduresDomainError('Invalid JSON payload in treatment field', 400);
    }
}

function parseOptionalNullableFormValue(form: FormData, key: string): string | null | undefined {
    if (!form.has(key)) return undefined;
    const value = form.get(key);
    if (value === null) return undefined;
    const normalized = String(value).trim();
    return normalized.length > 0 ? normalized : null;
}

function parseNumericId(value: string): number | null {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

async function uploadStepImage(uploadedFile: File): Promise<number> {
    const processed = await processUploadedImage(uploadedFile);
    const category = 'procedure-step';

    // Try with extended metadata first, fallback to legacy schema
    let rows: Array<{ id: number }> = [];
    try {
        rows = await db
            .insert(images)
            .values({
                filename: processed.filename,
                url: processed.webpUrl,
                altText: null,
                category,
                size: processed.size,
                mimeType: processed.mimeType,
                width: processed.width,
                height: processed.height,
                originalName: uploadedFile.name,
                originalUrl: processed.originalUrl,
                webpUrl: processed.webpUrl,
                avifUrl: processed.avifUrl,
                storageFolder: processed.storageFolder,
            })
            .returning({ id: images.id });
    } catch {
        // Fallback for legacy schema
        rows = await db
            .insert(images)
            .values({
                filename: processed.filename,
                url: processed.webpUrl,
                altText: null,
                category,
                size: processed.size,
                mimeType: processed.mimeType,
                width: processed.width,
                height: processed.height,
            })
            .returning({ id: images.id });
    }

    if (!rows[0]?.id) {
        throw new ProceduresDomainError('Failed to save step image', 500);
    }

    return rows[0].id as number;
}

function parseJsonNumberArray(input: string): number[] {
    const trimmed = input.trim();
    if (!trimmed) return [];

    try {
        const parsed = JSON.parse(trimmed);
        if (!Array.isArray(parsed) || !parsed.every((item) => Number.isInteger(item))) {
            throw new ProceduresDomainError('Invalid staff_ids format', 400);
        }
        return parsed as number[];
    } catch {
        throw new ProceduresDomainError('Invalid staff_ids format', 400);
    }
}

type PriceListCurrency = DisplayCurrency;

function toPriceListCurrency(currency: DisplayCurrency): PriceListCurrency {
    return currency;
}

async function getRequestedExchangeRates(currency: PriceListCurrency) {
    if (currency === 'PLN') {
        return null;
    }

    try {
        return await getCurrentExchangeRates({ allowExternalRefresh: true });
    } catch {
        return null;
    }
}

function convertPriceValue(
    amountPln: number,
    currency: PriceListCurrency,
    rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null
) {
    if (currency === 'PLN' || !rates) {
        return amountPln;
    }

    return convertFromPln(amountPln, currency, rates);
}

/**
 * Matches PLN amounts in free-text strings (e.g. "2500 zł", "2 500 PLN", "od 1500zł")
 * and replaces them with the converted + formatted target currency value.
 * Non-price text passes through unchanged.
 */
function convertAdditionalFieldValue(
    value: string,
    currency: PriceListCurrency,
    rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null
): string {
    if (currency === 'PLN' || !rates) return value;

    // Pattern: optional thousands separators + optional decimals, then a PLN marker.
    // Accepts popular admin variants like: "500 zł", "500zl", "500 PLN", "500 zl.".
    const plnPattern = /(\d[\d\s\u00a0.,']*\d|\d)\s*(?:zł|zl|pln)\.?/giu;

    const parsePlnAmount = (rawAmount: string): number | null => {
        const compact = rawAmount.replace(/[\s\u00a0']/g, '');
        if (!compact) return null;

        // Decimal fraction only when the last separator is followed by 1-2 digits.
        const decimalMatch = compact.match(/([.,])(\d{1,2})$/);
        if (decimalMatch && decimalMatch.index != null) {
            const decimalStart = decimalMatch.index;
            const integerPart = compact.slice(0, decimalStart).replace(/[.,]/g, '');
            const fractionalPart = decimalMatch[2];
            if (!integerPart) return null;
            const parsed = Number.parseFloat(`${integerPart}.${fractionalPart}`);
            return Number.isFinite(parsed) ? parsed : null;
        }

        const normalizedInteger = compact.replace(/[.,]/g, '');
        if (!normalizedInteger) return null;
        const parsed = Number.parseFloat(normalizedInteger);
        return Number.isFinite(parsed) ? parsed : null;
    };

    return value.replace(plnPattern, (match, rawAmount: string) => {
        const amountPln = parsePlnAmount(rawAmount);
        if (amountPln == null || amountPln < 0) return match;

        const converted = convertPriceValue(amountPln, currency, rates);
        if (converted == null) return match;

        return formatCurrencyValue(converted, currency);
    });
}

function convertAdditionalFields(
    fields: Record<string, string> | null,
    currency: PriceListCurrency,
    rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null
): Record<string, string> | null {
    if (!fields || currency === 'PLN' || !rates) return fields;

    const converted: Record<string, string> = {};
    for (const [key, value] of Object.entries(fields)) {
        converted[key] = convertAdditionalFieldValue(String(value), currency, rates);
    }
    return converted;
}

function normalizeSearchQuery(value: string | null | undefined): string | null {
    const normalized = value?.trim().toLowerCase().replace(/\s+/g, ' ') ?? '';
    return normalized.length > 0 ? normalized : null;
}

function normalizeSearchCandidate(value: unknown): string | null {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? String(value) : null;
    }

    if (typeof value !== 'string') {
        return null;
    }

    const normalized = value.trim().toLowerCase().replace(/\s+/g, ' ');
    return normalized.length > 0 ? normalized : null;
}

function matchesSearchQuery(query: string | null, candidates: unknown[]): boolean {
    if (!query) {
        return true;
    }

    const compactQuery = query.replace(/\s+/g, '');

    return candidates.some((candidate) => {
        const normalizedCandidate = normalizeSearchCandidate(candidate);
        if (!normalizedCandidate) {
            return false;
        }

        if (normalizedCandidate.includes(query)) {
            return true;
        }

        return compactQuery.length > 0
            ? normalizedCandidate.replace(/\s+/g, '').includes(compactQuery)
            : false;
    });
}

function normalizePriceDescriptionKey(value: string | null | undefined) {
    const normalized = value?.trim().toLocaleLowerCase() ?? '';
    return normalized.length > 0 ? normalized : '__default__';
}

async function buildProcedurePricingResponse(input: {
    procedure: Record<string, unknown>;
    lang?: string;
    requestedCurrency: PriceListCurrency;
    pricingDate?: string;
    staffId?: number;
    selections?: Record<string, { selected?: boolean; quantity?: number }>;
}) {
    const locale = (input.lang === 'en' || input.lang === 'de' ? input.lang : 'pl') as
        | 'pl'
        | 'en'
        | 'de';
    const resolvedProcedure =
        input.staffId != null
            ? applyProcedureDoctorPriceOverride(
                  input.procedure,
                  await getProcedureDoctorPriceForStaffInService(
                      Number(input.procedure.id),
                      input.staffId
                  )
              )
            : {
                  procedure: input.procedure,
                  meta: {
                      priceSource: 'default' as const,
                      staffId: null,
                      staffName: null,
                      doctorPriceId: null,
                  },
              };
    const config = resolveProcedurePricingConfig({
        price: resolvedProcedure.procedure.price as number | null,
        price_text: resolvedProcedure.procedure.price_text as string | null,
        pricing_config: resolvedProcedure.procedure.pricing_config,
    });

    if (!config) {
        throw new ProceduresDomainError('Pricing configuration is unavailable', 404);
    }

    const rates = await getRequestedExchangeRates(input.requestedCurrency);
    const effectiveCurrency =
        input.requestedCurrency !== 'PLN' &&
        (rates == null || rates.rates[input.requestedCurrency] == null)
            ? 'PLN'
            : input.requestedCurrency;

    const calculation = calculateProcedurePricing({
        config,
        locale,
        pricingDate: input.pricingDate,
        selections: input.selections,
    });

    return {
        config,
        calculation: {
            ...calculation,
            groups: calculation.groups.map((group) => ({
                ...group,
                items: group.items.map((item) => ({
                    ...item,
                    unitPrice: formatCurrencyValue(
                        convertPriceValue(item.unitPricePln, effectiveCurrency, rates) ??
                            item.unitPricePln,
                        effectiveCurrency
                    ),
                    totalPrice: formatCurrencyValue(
                        convertPriceValue(item.totalPricePln, effectiveCurrency, rates) ??
                            item.totalPricePln,
                        effectiveCurrency
                    ),
                    currency: effectiveCurrency,
                })),
            })),
            totals: {
                ...calculation.totals,
                subtotal: formatCurrencyValue(
                    convertPriceValue(calculation.totals.subtotalPln, effectiveCurrency, rates) ??
                        calculation.totals.subtotalPln,
                    effectiveCurrency
                ),
                included: formatCurrencyValue(
                    convertPriceValue(calculation.totals.includedPln, effectiveCurrency, rates) ??
                        calculation.totals.includedPln,
                    effectiveCurrency
                ),
                additional: formatCurrencyValue(
                    convertPriceValue(calculation.totals.additionalPln, effectiveCurrency, rates) ??
                        calculation.totals.additionalPln,
                    effectiveCurrency
                ),
                discounts: formatCurrencyValue(
                    convertPriceValue(calculation.totals.discountsPln, effectiveCurrency, rates) ??
                        calculation.totals.discountsPln,
                    effectiveCurrency
                ),
                dynamicAdjustments: formatCurrencyValue(
                    convertPriceValue(
                        calculation.totals.dynamicAdjustmentsPln,
                        effectiveCurrency,
                        rates
                    ) ?? calculation.totals.dynamicAdjustmentsPln,
                    effectiveCurrency
                ),
                tax: formatCurrencyValue(
                    convertPriceValue(calculation.totals.taxAmountPln, effectiveCurrency, rates) ??
                        calculation.totals.taxAmountPln,
                    effectiveCurrency
                ),
                netTotal: formatCurrencyValue(
                    convertPriceValue(calculation.totals.netTotalPln, effectiveCurrency, rates) ??
                        calculation.totals.netTotalPln,
                    effectiveCurrency
                ),
                grossTotal: formatCurrencyValue(
                    convertPriceValue(calculation.totals.grossTotalPln, effectiveCurrency, rates) ??
                        calculation.totals.grossTotalPln,
                    effectiveCurrency
                ),
                recurring: formatCurrencyValue(
                    convertPriceValue(calculation.totals.recurringPln, effectiveCurrency, rates) ??
                        calculation.totals.recurringPln,
                    effectiveCurrency
                ),
                grandTotal: formatCurrencyValue(
                    convertPriceValue(calculation.totals.grandTotalPln, effectiveCurrency, rates) ??
                        calculation.totals.grandTotalPln,
                    effectiveCurrency
                ),
                costTotal: formatCurrencyValue(
                    convertPriceValue(calculation.totals.costTotalPln, effectiveCurrency, rates) ??
                        calculation.totals.costTotalPln,
                    effectiveCurrency
                ),
                currency: effectiveCurrency,
            },
            summary: {
                ...calculation.summary,
                startingAt: formatCurrencyValue(
                    convertPriceValue(
                        calculation.summary.startingAtPln,
                        effectiveCurrency,
                        rates
                    ) ?? calculation.summary.startingAtPln,
                    effectiveCurrency
                ),
                totalDefault: formatCurrencyValue(
                    convertPriceValue(
                        calculation.summary.totalDefaultPln,
                        effectiveCurrency,
                        rates
                    ) ?? calculation.summary.totalDefaultPln,
                    effectiveCurrency
                ),
                included: formatCurrencyValue(
                    convertPriceValue(calculation.summary.includedPln, effectiveCurrency, rates) ??
                        calculation.summary.includedPln,
                    effectiveCurrency
                ),
                additional: formatCurrencyValue(
                    convertPriceValue(
                        calculation.summary.additionalPln,
                        effectiveCurrency,
                        rates
                    ) ?? calculation.summary.additionalPln,
                    effectiveCurrency
                ),
                pricingNote: getLocalizedPricingText(config.notes, locale) || null,
                currency: effectiveCurrency,
            },
        },
        meta: {
            baseCurrency: 'PLN',
            requestedCurrency: input.requestedCurrency,
            effectiveCurrency,
            fallbackApplied: input.requestedCurrency !== effectiveCurrency,
            rateSource: rates?.source ?? null,
            ratesFetchedAt: rates?.fetchedAt ?? null,
            priceSource: resolvedProcedure.meta.priceSource,
            staffId: resolvedProcedure.meta.staffId,
            staffName: resolvedProcedure.meta.staffName,
            doctorPriceId: resolvedProcedure.meta.doctorPriceId,
        },
    };
}

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    const pgCode = getPgCode(error);
    const pgConstraint = getPgConstraint(error);

    if (pgCode === '23503') {
        // Foreign key violation – record is still referenced elsewhere
        return NextResponse.json(
            {
                success: false,
                error: 'Nie można usunąć tego rekordu, ponieważ jest powiązany z innymi danymi (np. rezerwacjami lub historią). Dezaktywuj go zamiast usuwać.',
            },
            { status: 409 }
        );
    }

    if (pgCode === '23505') {
        // Unique constraint violation
        if (
            pgConstraint === 'procedures_slug_key' ||
            pgConstraint === 'procedures_slug_idx' ||
            pgConstraint === 'procedures_slug_unique'
        ) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Adres URL (slug) już istnieje. Użyj innej nazwy lub zmień slug.',
                },
                { status: 409 }
            );
        }

        return NextResponse.json(
            {
                success: false,
                error: 'Rekord o tej nazwie już istnieje. Użyj innej nazwy.',
            },
            { status: 409 }
        );
    }

    if (isLegacyProcedureSchemaMismatchError(error)) {
        return NextResponse.json(
            {
                success: false,
                error: 'Wystąpiła niezgodność schematu bazy danych dla modułu zabiegów. Wykonaj migracje i ponów próbę.',
            },
            { status: 500 }
        );
    }

    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof ProceduresDomainError) {
        return NextResponse.json(
            { success: false, error: error.message, details: error.details ?? null },
            { status: error.statusCode }
        );
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

async function parseUpdatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        let imageUrl: string | undefined;
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            const processed = await processUploadedImage(uploadedImage);
            imageUrl = processed.webpUrl;
        }

        const staffIdsRaw = form.get('staff_ids');
        const staff_ids = staffIdsRaw
            ? Array.isArray(staffIdsRaw)
                ? staffIdsRaw
                : parseJsonNumberArray(String(staffIdsRaw))
            : undefined;

        return procedureUpdateSchema.parse({
            slug: parseOptionalNullableFormValue(form, 'slug'),
            name: parseFormValue(form.get('name')),
            category: parseFormValue(form.get('category')),
            subcategory: parseFormValue(form.get('subcategory')),
            description: parseFormValue(form.get('description')),
            detailed_description: parseFormValue(form.get('detailed_description')),
            requirements: parseFormValue(form.get('requirements')),
            preparations: parseFormValue(form.get('preparations')),
            contraindications: parseFormValue(form.get('contraindications')),
            adverse_events: parseFormValue(form.get('adverse_events')),
            duration_minutes: parseFormValue(form.get('duration_minutes')),
            image_url: imageUrl ?? parseFormValue(form.get('image_url')),
            service_id: parseOptionalNullableFormValue(form, 'service_id'),
            is_active: parseFormValue(form.get('is_active')),
            is_featured: parseFormValue(form.get('is_featured')),
            staff_ids,
            seo_title: parseOptionalNullableFormValue(form, 'seo_title'),
            seo_description: parseOptionalNullableFormValue(form, 'seo_description'),
            seo_keywords: parseOptionalNullableFormValue(form, 'seo_keywords'),
            canonical_url: parseOptionalNullableFormValue(form, 'canonical_url'),
            og_title: parseOptionalNullableFormValue(form, 'og_title'),
            og_description: parseOptionalNullableFormValue(form, 'og_description'),
            og_image_url: parseOptionalNullableFormValue(form, 'og_image_url'),
            og_image_alt: parseOptionalNullableFormValue(form, 'og_image_alt'),
            image_alt: parseOptionalNullableFormValue(form, 'image_alt'),
            seo_score: parseFormValue(form.get('seo_score')),
            schema_markup: parseOptionalNullableFormValue(form, 'schema_markup'),
            h1: parseOptionalNullableFormValue(form, 'h1'),
            slug_override_confirmed: parseFormValue(form.get('slug_override_confirmed')),
            slug_override_reason: parseOptionalNullableFormValue(form, 'slug_override_reason'),
            seo_override_justification: parseOptionalNullableFormValue(
                form,
                'seo_override_justification'
            ),
            treatment: parseOptionalJsonObject(parseFormValue(form.get('treatment'))),
        });
    }

    const body = await request.json();
    return procedureUpdateSchema.parse(body);
}

export async function listProcedures(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const lang = url.searchParams.get('lang') ?? undefined;
        const search = normalizeSearchQuery(url.searchParams.get('search'));
        const activeOnly =
            url.searchParams.get('active_only') === 'true'
                ? true
                : url.searchParams.get('active_only') === 'false'
                  ? false
                  : undefined;

        const cacheKey = buildCacheKey(CACHE_PREFIX.PROCEDURES, {
            lang,
            search: search ?? undefined,
            active_only: activeOnly === undefined ? undefined : String(activeOnly),
        });

        const body = await cacheFetch(
            cacheKey,
            async () => {
                const result = await listProceduresInService(lang, activeOnly, search ?? undefined);
                return { success: true as const, data: result };
            },
            { ttlSeconds: CACHE_TTL.PROCEDURES_LIST }
        );

        return NextResponse.json(body);
    } catch (error) {
        return handleError(error, 'Failed to fetch procedures');
    }
}

export async function createProcedure(request: NextRequest) {
    try {
        const user = verifyTokenFromRequest(request);
        const payload = await parseCreatePayload(request);
        const result = await createProcedureInService(payload, user, {
            ipAddress:
                request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null,
            userAgent: request.headers.get('user-agent') ?? null,
        });
        invalidateProceduresContent();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to create procedure');
    }
}

async function parseCreatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        let imageUrl: string | undefined;
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            const processed = await processUploadedImage(uploadedImage);
            imageUrl = processed.webpUrl;
        }

        const staffIdsRaw = form.get('staff_ids');
        const staff_ids = staffIdsRaw
            ? Array.isArray(staffIdsRaw)
                ? staffIdsRaw
                : parseJsonNumberArray(String(staffIdsRaw))
            : undefined;

        return procedureCreateSchema.parse({
            name: parseFormValue(form.get('name')),
            slug: parseOptionalNullableFormValue(form, 'slug'),
            category: parseFormValue(form.get('category')),
            subcategory: parseFormValue(form.get('subcategory')),
            description: parseFormValue(form.get('description')),
            detailed_description: parseFormValue(form.get('detailed_description')),
            requirements: parseFormValue(form.get('requirements')),
            preparations: parseFormValue(form.get('preparations')),
            contraindications: parseFormValue(form.get('contraindications')),
            adverse_events: parseFormValue(form.get('adverse_events')),
            duration_minutes: parseFormValue(form.get('duration_minutes')),
            image_url: imageUrl ?? parseFormValue(form.get('image_url')),
            service_id: parseOptionalNullableFormValue(form, 'service_id'),
            is_active: parseFormValue(form.get('is_active')),
            is_featured: parseFormValue(form.get('is_featured')),
            staff_ids,
            seo_title: parseOptionalNullableFormValue(form, 'seo_title'),
            seo_description: parseOptionalNullableFormValue(form, 'seo_description'),
            seo_keywords: parseOptionalNullableFormValue(form, 'seo_keywords'),
            canonical_url: parseOptionalNullableFormValue(form, 'canonical_url'),
            og_title: parseOptionalNullableFormValue(form, 'og_title'),
            og_description: parseOptionalNullableFormValue(form, 'og_description'),
            og_image_url: parseOptionalNullableFormValue(form, 'og_image_url'),
            og_image_alt: parseOptionalNullableFormValue(form, 'og_image_alt'),
            image_alt: parseOptionalNullableFormValue(form, 'image_alt'),
            seo_score: parseFormValue(form.get('seo_score')),
            schema_markup: parseOptionalNullableFormValue(form, 'schema_markup'),
            h1: parseOptionalNullableFormValue(form, 'h1'),
            slug_override_confirmed: parseFormValue(form.get('slug_override_confirmed')),
            slug_override_reason: parseOptionalNullableFormValue(form, 'slug_override_reason'),
            seo_override_justification: parseOptionalNullableFormValue(
                form,
                'seo_override_justification'
            ),
            treatment: parseOptionalJsonObject(parseFormValue(form.get('treatment'))),
        });
    }

    const body = await request.json();
    return procedureCreateSchema.parse(body);
}

export async function getProcedure(request: NextRequest, slugOrId: string) {
    try {
        const url = new URL(request.url);
        const lang = url.searchParams.get('lang') ?? undefined;
        const result = await getProcedureInService(slugOrId, lang);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedure');
    }
}

export async function updateProcedure(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        const payload = await parseUpdatePayload(request);
        const result = await updateProcedureInService(
            slugOrId,
            payload,
            user,
            buildRequestAuditContext(request)
        );
        const previousSlug =
            typeof (result as Record<string, unknown>)._previous_slug === 'string'
                ? ((result as Record<string, unknown>)._previous_slug as string)
                : undefined;
        const currentSlug =
            typeof (result as Record<string, unknown>)._current_slug === 'string'
                ? ((result as Record<string, unknown>)._current_slug as string)
                : typeof (result as Record<string, unknown>).slug === 'string'
                  ? ((result as Record<string, unknown>).slug as string)
                  : undefined;

        invalidateProceduresContent(currentSlug);
        if (previousSlug && previousSlug !== currentSlug) {
            invalidateProceduresContent(previousSlug);
        }
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to update procedure');
    }
}

export async function removeProcedure(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        await deleteProcedureInService(slugOrId, user, buildRequestAuditContext(request));
        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: { message: 'Procedure deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete procedure');
    }
}

export async function deleteProceduresBulk(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = procedureBulkDeleteSchema.parse(await request.json());
        await bulkDeleteProceduresInService(payload.ids);
        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: { message: `Deleted ${payload.ids.length} procedures` },
        });
    } catch (error) {
        return handleError(error, 'Failed to bulk delete procedures');
    }
}

export async function bulkUpdateProcedurePrices(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = procedureBulkPriceUpdateSchema.parse(await request.json());
        const user = verifyTokenFromRequest(request);

        for (const update of payload.updates) {
            await updateProcedureInService(
                String(update.id),
                {
                    price: update.price,
                },
                user,
                undefined,
                { allowPricingUpdates: true }
            );
        }

        invalidateProceduresContent();

        return NextResponse.json({
            success: true,
            data: { message: `Updated ${payload.updates.length} procedure prices` },
        });
    } catch (error) {
        return handleError(error, 'Failed to bulk update prices');
    }
}

export async function listProcedureCategories() {
    try {
        const result = await listCategoriesInService();
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch categories');
    }
}

export async function removeProcedureCategory(request: NextRequest, category: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        if (!category) {
            return NextResponse.json(
                { success: false, error: 'Category is required' },
                { status: 400 }
            );
        }

        const subcategory = request.nextUrl.searchParams.get('subcategory');
        const deletedCount = await removeProcedureCategoryInService(
            category,
            subcategory ?? undefined
        );
        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: { message: `Deleted ${deletedCount} procedures from category` },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete category');
    }
}

export async function exportProcedures(request: NextRequest) {
    try {
        const format = (request.nextUrl.searchParams.get('format') ?? 'json').toLowerCase();
        const procedures = (await listProceduresInService('pl')) as Array<Record<string, unknown>>;

        if (format === 'csv') {
            const header = [
                'id',
                'name',
                'slug',
                'category',
                'subcategory',
                'description',
                'duration_minutes',
                'is_active',
                'is_featured',
            ];
            const rows = procedures.map((row) =>
                [
                    row.id,
                    row.name,
                    row.slug,
                    row.category,
                    row.subcategory,
                    row.description,
                    row.duration_minutes,
                    row.is_active,
                    row.is_featured,
                ]
                    .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
                    .join(',')
            );

            const csv = [header.join(','), ...rows].join('\n');
            return new NextResponse(csv, {
                status: 200,
                headers: {
                    'content-type': 'text/csv; charset=utf-8',
                    'content-disposition': 'attachment; filename="procedures-export.csv"',
                },
            });
        }

        const enriched = await Promise.all(
            procedures.map(async (item) =>
                getProcedureInService(String(item.id), 'pl').catch(() => item)
            )
        );

        return NextResponse.json({ success: true, data: enriched });
    } catch (error) {
        return handleError(error, 'Failed to export procedures');
    }
}

export async function importProcedures(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        const body = await request.json();
        const items = Array.isArray(body?.items) ? body.items : [];
        if (items.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Import payload must include a non-empty items array' },
                { status: 400 }
            );
        }

        const seenSlugs = new Set<string>();
        const created: Array<Record<string, unknown>> = [];

        for (const raw of items) {
            const payload = procedureCreateSchema.parse(raw);
            const slug = (payload.slug ?? '').trim();
            if (slug) {
                if (seenSlugs.has(slug)) {
                    throw new ProceduresDomainError(
                        `Duplicate slug in import payload: ${slug}`,
                        400
                    );
                }
                seenSlugs.add(slug);
            }

            const inserted = await createProcedureInService(payload, user, undefined, {
                allowPricingUpdates: false,
            });
            created.push((inserted as Record<string, unknown>) ?? {});
        }

        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: {
                imported: created.length,
                items: created,
            },
        });
    } catch (error) {
        return handleError(error, 'Failed to import procedures');
    }
}

export async function listProcedureTreatmentVersions(request: NextRequest, slugOrId: string) {
    try {
        const locale = (request.nextUrl.searchParams.get('locale') ?? 'pl') as 'pl' | 'en' | 'de';
        const procedure = await getProcedureInService(slugOrId);
        const versions = await listProcedureTreatmentVersionsInService(
            Number((procedure as Record<string, unknown>).id),
            locale
        );
        return NextResponse.json({ success: true, data: versions });
    } catch (error) {
        return handleError(error, 'Failed to fetch treatment versions');
    }
}

export async function listProcedureTreatmentComments(request: NextRequest, slugOrId: string) {
    try {
        const locale = (request.nextUrl.searchParams.get('locale') ?? 'pl') as 'pl' | 'en' | 'de';
        const procedure = await getProcedureInService(slugOrId);
        const comments = await listProcedureTreatmentCommentsInService(
            Number((procedure as Record<string, unknown>).id),
            locale
        );
        return NextResponse.json({ success: true, data: comments });
    } catch (error) {
        return handleError(error, 'Failed to fetch treatment comments');
    }
}

export async function createProcedureTreatmentComment(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        const payload = procedureTreatmentCommentSchema.parse(await request.json());
        const procedure = await getProcedureInService(slugOrId);
        const comment = await addProcedureTreatmentCommentInService({
            procedureId: Number((procedure as Record<string, unknown>).id),
            locale: payload.locale,
            comment: payload.comment,
            actorId: user?.id ?? null,
        });

        return NextResponse.json({ success: true, data: comment });
    } catch (error) {
        return handleError(error, 'Failed to create treatment comment');
    }
}

export async function revertProcedureTreatmentVersion(
    request: NextRequest,
    slugOrId: string,
    versionId: string
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        const body = await request.json().catch(() => ({}));
        const parsed = procedureTreatmentRevertSchema.parse({
            locale: body?.locale ?? 'pl',
            version_id: Number.parseInt(versionId, 10),
        });

        const procedure = await getProcedureInService(slugOrId);
        const reverted = await revertProcedureTreatmentVersionInService({
            procedureId: Number((procedure as Record<string, unknown>).id),
            locale: parsed.locale,
            versionId: parsed.version_id,
            actorId: user?.id ?? null,
        });

        return NextResponse.json({ success: true, data: reverted });
    } catch (error) {
        return handleError(error, 'Failed to revert treatment version');
    }
}

export async function listFeaturedProcedures(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const limitParam = url.searchParams.get('limit');
        const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : undefined;
        const limit = typeof parsedLimit === 'number' && parsedLimit > 0 ? parsedLimit : undefined;
        const lang = url.searchParams.get('lang') ?? undefined;
        const result = await listFeaturedProceduresInService(limit, lang);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch featured procedures');
    }
}

export async function listProcedurePriceList(request: NextRequest) {
    const url = new URL(request.url);
    const searchParam = url.searchParams.get('q') ?? url.searchParams.get('search');
    return await Sentry.startSpan(
        {
            name: 'controller.listProcedurePriceList',
            op: 'controller',
            attributes: {
                'amc.controller': 'listProcedurePriceList',
                'amc.query.lang': url.searchParams.get('lang') ?? 'default',
                'amc.query.search': searchParam ? 'present' : 'absent',
                'amc.query.currency': url.searchParams.get('currency') ?? 'PLN',
            },
        },
        async () =>
            tracer.startActiveSpan('controller.listProcedurePriceList', async (span) => {
                try {
                    const lang = url.searchParams.get('lang') ?? undefined;
                    const uncategorizedLabel =
                        lang === 'de' ? 'Weitere' : lang === 'en' ? 'Other' : 'Inne';
                    const search = normalizeSearchQuery(searchParam);
                    const rawStaffId =
                        url.searchParams.get('staffId') ?? url.searchParams.get('doctorId');
                    const parsedStaffId = rawStaffId ? Number.parseInt(rawStaffId, 10) : null;
                    if (
                        rawStaffId &&
                        (parsedStaffId == null ||
                            !Number.isInteger(parsedStaffId) ||
                            parsedStaffId <= 0)
                    ) {
                        return NextResponse.json(
                            { success: false, error: 'Invalid staffId/doctorId parameter' },
                            { status: 400 }
                        );
                    }
                    const staffId = parsedStaffId ?? undefined;

                    const parsePositiveId = (value: unknown): number | null => {
                        const parsed = Number(value);
                        return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
                    };

                    const getLinkedProcedureId = (
                        procedure: Record<string, unknown>
                    ): number | null => parsePositiveId(procedure.procedure_id);
                    const getCatalogEntryId = (procedure: Record<string, unknown>): number | null =>
                        parsePositiveId(procedure.id);
                    const toLinkedProcedureKey = (value: number): string => `linked:${value}`;
                    const toCatalogEntryKey = (value: number): string => `entry:${value}`;
                    type DoctorOverride = Awaited<
                        ReturnType<typeof listProcedureDoctorPricesInService>
                    >[number];

                    const currencyResolution = await resolveRequestedCurrency(request);
                    if (currencyResolution.invalidQueryCurrency) {
                        return NextResponse.json(
                            {
                                success: false,
                                error: `Unsupported currency: ${currencyResolution.invalidQueryCurrency}`,
                            },
                            { status: 400 }
                        );
                    }
                    const requestedCurrency = toPriceListCurrency(currencyResolution.currency);
                    const procedures = (await listPriceListInService(lang)) as Array<
                        Record<string, unknown>
                    >;
                    span.setAttribute('amc.procedures.total', procedures.length);
                    const doctorOverrideMap = new Map<string, DoctorOverride>();
                    let selectedDoctorOverrides: DoctorOverride[] = [];
                    try {
                        selectedDoctorOverrides = staffId
                            ? await listProcedureDoctorPricesInService({
                                  staffId,
                              })
                            : [];
                    } catch {
                        // Gracefully degrade – show base prices without doctor overrides
                    }

                    for (const override of selectedDoctorOverrides) {
                        const overrideLinkedProcedureId = parsePositiveId(
                            override.linked_procedure_id
                        );
                        const overrideCatalogEntryId = parsePositiveId(
                            override.price_catalog_entry_id
                        );

                        if (overrideLinkedProcedureId != null) {
                            doctorOverrideMap.set(
                                toLinkedProcedureKey(overrideLinkedProcedureId),
                                override
                            );
                        }

                        if (overrideCatalogEntryId != null) {
                            doctorOverrideMap.set(
                                toCatalogEntryKey(overrideCatalogEntryId),
                                override
                            );
                        }
                    }

                    let allDoctorOverrides: DoctorOverride[] = [];
                    try {
                        const scopedLinkedProcedureIds = Array.from(
                            new Set(
                                procedures
                                    .map((procedure) => getLinkedProcedureId(procedure))
                                    .filter(
                                        (id): id is number => id !== null && Number.isInteger(id) && id > 0
                                    )
                            )
                        );
                        const scopedCatalogEntryIds = Array.from(
                            new Set(
                                procedures
                                    .map((procedure) => getCatalogEntryId(procedure))
                                    .filter(
                                        (id): id is number => id !== null && Number.isInteger(id) && id > 0
                                    )
                            )
                        );
                        if (!staffId) {
                            allDoctorOverrides = await listProcedureDoctorPricesInService({
                                procedureIds: scopedLinkedProcedureIds,
                                priceCatalogEntryIds: scopedCatalogEntryIds,
                            });
                        } else {
                            allDoctorOverrides = [];
                        }
                    } catch {
                        // Gracefully degrade – show base prices without doctor overrides
                    }
                    const doctorOverridesByProcedure = new Map<string, DoctorOverride[]>();

                    if (!staffId) {
                        for (const override of allDoctorOverrides) {
                            const procedureKeys: string[] = [];
                            const overrideLinkedProcedureId = parsePositiveId(
                                override.linked_procedure_id
                            );
                            const overrideCatalogEntryId = parsePositiveId(
                                override.price_catalog_entry_id
                            );

                            if (overrideLinkedProcedureId != null) {
                                procedureKeys.push(toLinkedProcedureKey(overrideLinkedProcedureId));
                            }
                            if (overrideCatalogEntryId != null) {
                                procedureKeys.push(toCatalogEntryKey(overrideCatalogEntryId));
                            }

                            for (const procedureKey of procedureKeys) {
                                const procedureOverrides =
                                    doctorOverridesByProcedure.get(procedureKey) ?? [];

                                if (!procedureOverrides.some((entry) => entry.id === override.id)) {
                                    procedureOverrides.push(override);
                                    doctorOverridesByProcedure.set(
                                        procedureKey,
                                        procedureOverrides
                                    );
                                }
                            }
                        }
                    }

                    const rates = await getRequestedExchangeRates(requestedCurrency);

                    const effectiveCurrency =
                        requestedCurrency !== 'PLN' &&
                        (rates == null || rates.rates[requestedCurrency] == null)
                            ? 'PLN'
                            : requestedCurrency;
                    const visibleProcedures = procedures.filter((procedure) => {
                        if (staffId == null) {
                            return true;
                        }

                        const assignedStaffIdsSource = Array.isArray(
                            procedure.assigned_staff_ids_arr
                        )
                            ? procedure.assigned_staff_ids_arr
                            : Array.isArray(procedure.staff_ids)
                              ? procedure.staff_ids
                              : [];

                        const assignedStaffIds = assignedStaffIdsSource
                            .map((value) => Number(value))
                            .filter((value) => Number.isInteger(value) && value > 0);

                        const linkedProcedureId = getLinkedProcedureId(procedure);
                        const catalogEntryId = getCatalogEntryId(procedure);
                        const hasDoctorOverride =
                            (linkedProcedureId != null &&
                                doctorOverrideMap.has(toLinkedProcedureKey(linkedProcedureId))) ||
                            (catalogEntryId != null &&
                                doctorOverrideMap.has(toCatalogEntryKey(catalogEntryId)));

                        return assignedStaffIds.includes(staffId) || hasDoctorOverride;
                    });

                    const grouped: Record<
                        string,
                        {
                            category: string;
                            categoryCanonical: string;
                            items: Array<{
                                id: number;
                                slug: string | null;
                                name: string;
                                subcategory: string | null;
                                subcategoryCanonical: string | null;
                                shortDescription: string | null;
                                description: string | null;
                                additionalFields: Record<string, string> | null;
                                additionalCosts: Array<{
                                    label: string;
                                    amountPln: number;
                                    amount: number;
                                    amountMode: 'exact' | 'range';
                                    amountMinPln?: number;
                                    amountMaxPln?: number;
                                    amountMin?: number;
                                    amountMax?: number;
                                    formattedAmount: string;
                                    currency: string;
                                }> | null;
                                durationMinutes: number | null;
                                exactPrice: number | null;
                                priceRangeMin: number | null;
                                priceRangeMax: number | null;
                                price: string;
                                pricePln: number | null;
                                currency: string;
                                priceText: string | null;
                                requestedCurrency: string;
                                convertedPrice: number | null;
                                conversionRateUsed: number | null;
                                conversionSource: string | null;
                                conversionFetchedAt: string | null;
                                fallbackApplied: boolean;
                                hasDetailedPricing: boolean;
                                pricingSummary: Record<string, unknown> | null;
                                priceSource: 'default' | 'doctor';
                                staffId: number | null;
                                staffName: string | null;
                                doctorPriceId: number | null;
                                availablePrices: Array<{
                                    description: string | null;
                                    price: string;
                                    pricePln: number;
                                    priceRangeMinPln?: number;
                                    priceRangeMaxPln?: number;
                                    priceRangeMin?: number;
                                    priceRangeMax?: number;
                                    currency: string;
                                    staffNames: string[];
                                    showFromIndicator?: boolean;
                                }>;
                            }>;
                        }
                    > = {};
                    for (const proc of visibleProcedures) {
                        const linkedProcedureId = getLinkedProcedureId(proc);
                        const catalogEntryId = getCatalogEntryId(proc);
                        const procedureOverrideKeys = [
                            ...(linkedProcedureId != null
                                ? [toLinkedProcedureKey(linkedProcedureId)]
                                : []),
                            ...(catalogEntryId != null ? [toCatalogEntryKey(catalogEntryId)] : []),
                        ];
                        // Only surface doctor overrides for staff still assigned. Prefer
                        // `entry_assigned_staff_ids_arr` (this catalog entry only) so a doctor removed
                        // from this row does not reappear via procedure-wide staff_procedures or a
                        // stale price_catalog_doctor_overrides row.
                        const toPositiveIntSet = (source: unknown): Set<number> =>
                            new Set(
                                (Array.isArray(source) ? source : [])
                                    .map((value) => Number(value))
                                    .filter((value) => Number.isInteger(value) && value > 0)
                            );
                        const entryStaffIdSet = toPositiveIntSet(
                            (proc as { entry_assigned_staff_ids_arr?: unknown })
                                .entry_assigned_staff_ids_arr
                        );
                        const mergedStaffIdSet = toPositiveIntSet(
                            Array.isArray(proc.assigned_staff_ids_arr)
                                ? proc.assigned_staff_ids_arr
                                : Array.isArray(proc.staff_ids)
                                  ? proc.staff_ids
                                  : []
                        );
                        const allowedStaffForDoctorOverrides =
                            entryStaffIdSet.size > 0 ? entryStaffIdSet : mergedStaffIdSet;
                        const procedureDoctorOverrides = !staffId
                            ? procedureOverrideKeys
                                  .flatMap((key) => doctorOverridesByProcedure.get(key) ?? [])
                                  .filter(
                                      (override, index, all) =>
                                          all.findIndex(
                                              (candidate) => candidate.id === override.id
                                          ) === index
                                  )
                                  .filter((override) =>
                                      allowedStaffForDoctorOverrides.has(override.staff_id)
                                  )
                            : [];
                        const deduplicatedDoctorPrices = new Map<
                            string,
                            {
                                description: string | null;
                                minPricePln: number;
                                maxPricePln: number;
                                override: (typeof procedureDoctorOverrides)[number];
                                staffNames: Set<string>;
                            }
                        >();

                        for (const override of procedureDoctorOverrides) {
                            const normalizedDescription =
                                typeof override.price_text === 'string'
                                    ? override.price_text.trim()
                                    : '';
                            const description =
                                normalizedDescription.length > 0 ? normalizedDescription : null;
                            const key = normalizePriceDescriptionKey(description);
                            const previous = deduplicatedDoctorPrices.get(key);
                            const candidatePrice = Number(override.price) || 0;

                            const overridePriceMode = (override as Record<string, unknown>)
                                .price_mode;
                            const overrideRangeMin =
                                Number((override as Record<string, unknown>).price_range_min) || 0;
                            const overrideRangeMax =
                                Number((override as Record<string, unknown>).price_range_max) || 0;
                            const isRange = overridePriceMode === 'range' && overrideRangeMin > 0;
                            const candidateMin = isRange ? overrideRangeMin : candidatePrice;
                            const candidateMax =
                                isRange && overrideRangeMax > 0 ? overrideRangeMax : candidatePrice;

                            if (!previous) {
                                deduplicatedDoctorPrices.set(key, {
                                    description,
                                    minPricePln: candidateMin,
                                    maxPricePln: candidateMax,
                                    override,
                                    staffNames: new Set(),
                                });
                            } else {
                                const isNewMinimum = candidateMin < previous.minPricePln;
                                previous.minPricePln = Math.min(previous.minPricePln, candidateMin);
                                previous.maxPricePln = Math.max(previous.maxPricePln, candidateMax);

                                if (isNewMinimum) {
                                    previous.override = override;
                                }
                            }

                            const current = deduplicatedDoctorPrices.get(key);
                            if (current && override.staff_name) {
                                current.staffNames.add(override.staff_name);
                            }
                        }

                        const deduplicatedDoctorPriceList = Array.from(
                            deduplicatedDoctorPrices.values()
                        ).sort((left, right) => left.minPricePln - right.minPricePln);
                        const selectedLowestDoctorPrice = deduplicatedDoctorPriceList[0] ?? null;
                        const selectedOverrideForProcedure =
                            (linkedProcedureId != null
                                ? doctorOverrideMap.get(toLinkedProcedureKey(linkedProcedureId))
                                : null) ??
                            (catalogEntryId != null
                                ? doctorOverrideMap.get(toCatalogEntryKey(catalogEntryId))
                                : null) ??
                            null;
                        const resolvedProcedure =
                            staffId != null
                                ? applyProcedureDoctorPriceOverride(
                                      proc,
                                      selectedOverrideForProcedure
                                  )
                                : selectedLowestDoctorPrice
                                  ? applyProcedureDoctorPriceOverride(
                                        proc,
                                        selectedLowestDoctorPrice.override
                                    )
                                  : {
                                        procedure: proc,
                                        meta: {
                                            priceSource: 'default' as const,
                                            staffId: null,
                                            staffName: null,
                                            doctorPriceId: null,
                                        },
                                    };
                        const effectiveProcedure = resolvedProcedure.procedure as Record<
                            string,
                            unknown
                        >;
                        const rawPriceText =
                            (effectiveProcedure.price_text as string | null) ?? null;
                        const priceText =
                            rawPriceText && rawPriceText.trim().length > 0
                                ? convertAdditionalFieldValue(
                                      rawPriceText.trim(),
                                      effectiveCurrency,
                                      rates
                                  )
                                : rawPriceText;
                        const rawPrice = effectiveProcedure.price as number | null | undefined;
                        const resolvedPricingConfig = resolveProcedurePricingConfig({
                            price: rawPrice,
                            price_text: rawPriceText,
                            pricing_config: effectiveProcedure.pricing_config,
                        });
                        let baseDisplayPricePln = rawPrice ?? 0;
                        let formattedPrice = formatCurrencyValue(
                            convertPriceValue(baseDisplayPricePln, effectiveCurrency, rates) ??
                                baseDisplayPricePln,
                            effectiveCurrency
                        );
                        let convertedPrice: number | null =
                            convertPriceValue(baseDisplayPricePln, effectiveCurrency, rates) ??
                            baseDisplayPricePln;
                        let conversionRateUsed: number | null = null;
                        let fallbackApplied = requestedCurrency !== effectiveCurrency;
                        let pricingSummary: Record<string, unknown> | null = null;

                        if (resolvedPricingConfig) {
                            const calculation = calculateProcedurePricing({
                                config: resolvedPricingConfig,
                                locale: lang === 'en' || lang === 'de' ? lang : 'pl',
                            });
                            baseDisplayPricePln =
                                calculation.summary.startingAtPln ?? rawPrice ?? 0;
                            const convertedStartingAt =
                                convertPriceValue(baseDisplayPricePln, effectiveCurrency, rates) ??
                                baseDisplayPricePln;
                            convertedPrice = convertedStartingAt;
                            formattedPrice = formatCurrencyValue(
                                convertedStartingAt,
                                effectiveCurrency
                            );
                            pricingSummary = {
                                ...calculation.summary,
                                startingAt: formatCurrencyValue(
                                    convertedStartingAt,
                                    effectiveCurrency
                                ),
                                included: formatCurrencyValue(
                                    convertPriceValue(
                                        calculation.summary.includedPln,
                                        effectiveCurrency,
                                        rates
                                    ) ?? calculation.summary.includedPln,
                                    effectiveCurrency
                                ),
                                additional: formatCurrencyValue(
                                    convertPriceValue(
                                        calculation.summary.additionalPln,
                                        effectiveCurrency,
                                        rates
                                    ) ?? calculation.summary.additionalPln,
                                    effectiveCurrency
                                ),
                                totalDefault: formatCurrencyValue(
                                    convertPriceValue(
                                        calculation.summary.totalDefaultPln,
                                        effectiveCurrency,
                                        rates
                                    ) ?? calculation.summary.totalDefaultPln,
                                    effectiveCurrency
                                ),
                                pricingNote:
                                    getLocalizedPricingText(
                                        resolvedPricingConfig.notes,
                                        lang === 'en' || lang === 'de' ? lang : 'pl'
                                    ) || null,
                                currency: effectiveCurrency,
                            };
                        } else if (rawPrice != null && !Number.isNaN(Number(rawPrice))) {
                            const convertedAmount =
                                effectiveCurrency === 'PLN' || !rates
                                    ? Number(rawPrice)
                                    : convertFromPln(Number(rawPrice), effectiveCurrency, rates);

                            if (convertedAmount != null) {
                                convertedPrice = convertedAmount;
                                conversionRateUsed =
                                    effectiveCurrency === 'PLN'
                                        ? 1
                                        : (rates?.effectiveRates[effectiveCurrency] ??
                                          rates?.rates[effectiveCurrency] ??
                                          null);
                                formattedPrice = formatCurrencyValue(
                                    convertedAmount,
                                    effectiveCurrency
                                );
                            } else {
                                fallbackApplied = requestedCurrency !== 'PLN';
                            }
                        } else if (priceText && priceText.trim()) {
                            formattedPrice = priceText.trim();
                            fallbackApplied = requestedCurrency !== effectiveCurrency;
                        }

                        const exactPriceRaw =
                            effectiveProcedure.exact_price == null
                                ? null
                                : Number(effectiveProcedure.exact_price);
                        const exactPrice =
                            exactPriceRaw != null && Number.isFinite(exactPriceRaw)
                                ? (convertPriceValue(exactPriceRaw, effectiveCurrency, rates) ??
                                  exactPriceRaw)
                                : null;

                        const priceRangeMinRaw =
                            effectiveProcedure.price_range_min == null
                                ? null
                                : Number(effectiveProcedure.price_range_min);
                        const priceRangeMin =
                            priceRangeMinRaw != null && Number.isFinite(priceRangeMinRaw)
                                ? (convertPriceValue(priceRangeMinRaw, effectiveCurrency, rates) ??
                                  priceRangeMinRaw)
                                : null;

                        const priceRangeMaxRaw =
                            effectiveProcedure.price_range_max == null
                                ? null
                                : Number(effectiveProcedure.price_range_max);
                        const priceRangeMax =
                            priceRangeMaxRaw != null && Number.isFinite(priceRangeMaxRaw)
                                ? (convertPriceValue(priceRangeMaxRaw, effectiveCurrency, rates) ??
                                  priceRangeMaxRaw)
                                : null;

                        const priceListItem = {
                            id: Number(effectiveProcedure.id),
                            slug: (effectiveProcedure.slug as string | null) ?? null,
                            name: String(effectiveProcedure.name),
                            subcategory: (effectiveProcedure.subcategory as string | null) ?? null,
                            shortDescription:
                                (effectiveProcedure.short_description as string | null) ?? null,
                            description: (effectiveProcedure.description as string | null) ?? null,
                            additionalFields: convertAdditionalFields(
                                (effectiveProcedure.additional_fields as Record<
                                    string,
                                    string
                                > | null) ?? null,
                                effectiveCurrency,
                                rates
                            ),
                            additionalCosts: Array.isArray(effectiveProcedure.additional_costs)
                                ? (() => {
                                      const parseNumeric = (value: unknown): number => {
                                          if (typeof value === 'number') {
                                              return value;
                                          }
                                          if (typeof value === 'string') {
                                              return Number.parseFloat(value);
                                          }
                                          return Number.NaN;
                                      };

                                      const normalized: Array<{
                                          label: string;
                                          amountPln: number;
                                          amount: number;
                                          amountMode: 'exact' | 'range';
                                          amountMinPln?: number;
                                          amountMaxPln?: number;
                                          amountMin?: number;
                                          amountMax?: number;
                                          formattedAmount: string;
                                          currency: string;
                                      }> = [];

                                      for (const rawItem of effectiveProcedure.additional_costs as Array<{
                                          label?: unknown;
                                          amount?: unknown;
                                          amountMode?: unknown;
                                          amountMin?: unknown;
                                          amountMax?: unknown;
                                      }>) {
                                          const label =
                                              typeof rawItem?.label === 'string'
                                                  ? rawItem.label.trim()
                                                  : '';
                                          if (!label) {
                                              continue;
                                          }

                                          const isRange =
                                              rawItem.amountMode === 'range' ||
                                              rawItem.amountMin !== undefined ||
                                              rawItem.amountMax !== undefined;

                                          if (isRange) {
                                              const amountMinPln = parseNumeric(rawItem.amountMin);
                                              const amountMaxPln = parseNumeric(rawItem.amountMax);

                                              if (
                                                  !Number.isFinite(amountMinPln) ||
                                                  amountMinPln < 0 ||
                                                  !Number.isFinite(amountMaxPln) ||
                                                  amountMaxPln < 0 ||
                                                  amountMinPln > amountMaxPln
                                              ) {
                                                  continue;
                                              }

                                              const amountMin =
                                                  convertPriceValue(
                                                      amountMinPln,
                                                      effectiveCurrency,
                                                      rates
                                                  ) ?? amountMinPln;
                                              const amountMax =
                                                  convertPriceValue(
                                                      amountMaxPln,
                                                      effectiveCurrency,
                                                      rates
                                                  ) ?? amountMaxPln;

                                              normalized.push({
                                                  label,
                                                  amountPln: amountMinPln,
                                                  amount: amountMin,
                                                  amountMode: 'range',
                                                  amountMinPln,
                                                  amountMaxPln,
                                                  amountMin,
                                                  amountMax,
                                                  formattedAmount: `${formatCurrencyValue(amountMin, effectiveCurrency)} – ${formatCurrencyValue(amountMax, effectiveCurrency)}`,
                                                  currency: effectiveCurrency,
                                              });
                                              continue;
                                          }

                                          const amountPln = parseNumeric(rawItem.amount);
                                          if (!Number.isFinite(amountPln) || amountPln < 0) {
                                              continue;
                                          }

                                          const amount =
                                              convertPriceValue(
                                                  amountPln,
                                                  effectiveCurrency,
                                                  rates
                                              ) ?? amountPln;

                                          normalized.push({
                                              label,
                                              amountPln,
                                              amount,
                                              amountMode: 'exact',
                                              formattedAmount: formatCurrencyValue(
                                                  amount,
                                                  effectiveCurrency
                                              ),
                                              currency: effectiveCurrency,
                                          });
                                      }

                                      return normalized;
                                  })()
                                : null,
                            durationMinutes:
                                (effectiveProcedure.duration_minutes as number | null) ?? null,
                            exactPrice,
                            priceRangeMin,
                            priceRangeMax,
                            price: formattedPrice,
                            pricePln: baseDisplayPricePln,
                            currency: effectiveCurrency,
                            priceText,
                            requestedCurrency,
                            convertedPrice,
                            conversionRateUsed,
                            conversionSource: rates?.source ?? null,
                            conversionFetchedAt: rates?.fetchedAt ?? null,
                            fallbackApplied,
                            hasDetailedPricing: resolvedPricingConfig != null,
                            pricingSummary,
                            priceSource: resolvedProcedure.meta.priceSource,
                            staffId: resolvedProcedure.meta.staffId,
                            staffName: resolvedProcedure.meta.staffName,
                            doctorPriceId: resolvedProcedure.meta.doctorPriceId,
                            availablePrices:
                                deduplicatedDoctorPriceList.length > 0
                                    ? deduplicatedDoctorPriceList.map((entry) => {
                                          const overridePricingConfig =
                                              resolveProcedurePricingConfig({
                                                  price: Number(entry.override?.price) || 0,
                                                  price_text:
                                                      typeof entry.override?.price_text === 'string'
                                                          ? entry.override.price_text
                                                          : null,
                                                  pricing_config:
                                                      entry.override?.pricing_config ?? null,
                                              });
                                          const convertedMin =
                                              convertPriceValue(
                                                  entry.minPricePln,
                                                  effectiveCurrency,
                                                  rates
                                              ) ?? entry.minPricePln;
                                          const convertedMax =
                                              convertPriceValue(
                                                  entry.maxPricePln,
                                                  effectiveCurrency,
                                                  rates
                                              ) ?? entry.maxPricePln;
                                          const hasRange = entry.maxPricePln > entry.minPricePln;

                                          return {
                                              description:
                                                  entry.description &&
                                                  entry.description.trim().length > 0
                                                      ? convertAdditionalFieldValue(
                                                            entry.description,
                                                            effectiveCurrency,
                                                            rates
                                                        )
                                                      : entry.description,
                                              price: hasRange
                                                  ? `${formatCurrencyValue(convertedMin, effectiveCurrency)} – ${formatCurrencyValue(convertedMax, effectiveCurrency)}`
                                                  : formatCurrencyValue(
                                                        convertedMin,
                                                        effectiveCurrency
                                                    ),
                                              pricePln: entry.minPricePln,
                                              priceRangeMinPln: entry.minPricePln,
                                              priceRangeMaxPln: entry.maxPricePln,
                                              priceRangeMin: convertedMin,
                                              priceRangeMax: convertedMax,
                                              currency: effectiveCurrency,
                                              staffNames: Array.from(entry.staffNames),
                                              showFromIndicator:
                                                  overridePricingConfig?.displayMode === 'from',
                                          };
                                      })
                                    : [
                                          {
                                              description:
                                                  priceText && priceText.trim().length > 0
                                                      ? priceText.trim()
                                                      : null,
                                              price: formattedPrice,
                                              pricePln: baseDisplayPricePln,
                                              currency: effectiveCurrency,
                                              staffNames: [],
                                              showFromIndicator: false,
                                          },
                                      ],
                        };

                        if (
                            !matchesSearchQuery(search, [
                                priceListItem.name,
                                priceListItem.slug,
                                priceListItem.subcategory,
                                priceListItem.shortDescription,
                                priceListItem.description,
                                priceListItem.price,
                                priceListItem.priceText,
                                priceListItem.pricePln,
                                priceListItem.exactPrice,
                                priceListItem.priceRangeMin,
                                priceListItem.priceRangeMax,
                                priceListItem.convertedPrice,
                                ...Object.entries(priceListItem.additionalFields ?? {}).flatMap(
                                    ([key, value]) => [key, value]
                                ),
                                ...(priceListItem.additionalCosts ?? []).flatMap((cost) => [
                                    cost.label,
                                    cost.formattedAmount,
                                    cost.amount,
                                    cost.amountPln,
                                    cost.amountMin,
                                    cost.amountMax,
                                    cost.amountMinPln,
                                    cost.amountMaxPln,
                                ]),
                                ...priceListItem.availablePrices.flatMap((availablePrice) => [
                                    availablePrice.description,
                                    availablePrice.price,
                                    availablePrice.pricePln,
                                    'priceRangeMinPln' in availablePrice
                                        ? availablePrice.priceRangeMinPln
                                        : undefined,
                                    'priceRangeMaxPln' in availablePrice
                                        ? availablePrice.priceRangeMaxPln
                                        : undefined,
                                    'priceRangeMin' in availablePrice
                                        ? availablePrice.priceRangeMin
                                        : undefined,
                                    'priceRangeMax' in availablePrice
                                        ? availablePrice.priceRangeMax
                                        : undefined,
                                    ...availablePrice.staffNames,
                                ]),
                            ])
                        ) {
                            continue;
                        }

                        const categoryValue =
                            typeof effectiveProcedure.category === 'string'
                                ? effectiveProcedure.category.trim()
                                : '';
                        const category = categoryValue || uncategorizedLabel;
                        const categoryCanonicalValue =
                            typeof effectiveProcedure.category_canonical === 'string'
                                ? effectiveProcedure.category_canonical.trim()
                                : '';
                        const categoryCanonical =
                            categoryCanonicalValue || category || uncategorizedLabel;

                        if (!grouped[categoryCanonical]) {
                            grouped[categoryCanonical] = {
                                category,
                                categoryCanonical,
                                items: [],
                            };
                        }

                        grouped[categoryCanonical].items.push({
                            ...priceListItem,
                            subcategoryCanonical: (() => {
                                const canonicalSubcategory =
                                    typeof effectiveProcedure.subcategory_canonical === 'string'
                                        ? effectiveProcedure.subcategory_canonical.trim()
                                        : null;
                                if (canonicalSubcategory && canonicalSubcategory.length > 0) {
                                    return canonicalSubcategory;
                                }
                                const fallbackSubcategory =
                                    typeof priceListItem.subcategory === 'string'
                                        ? priceListItem.subcategory.trim()
                                        : null;
                                return fallbackSubcategory && fallbackSubcategory.length > 0
                                    ? fallbackSubcategory
                                    : null;
                            })(),
                        });
                    }

                    const groupedData = Object.values(grouped);
                    span.setAttribute('amc.procedures.visible', visibleProcedures.length);
                    span.setAttribute('amc.procedures.grouped_categories', groupedData.length);
                    return NextResponse.json({
                        success: true,
                        data: groupedData,
                        meta: {
                            baseCurrency: 'PLN',
                            requestedCurrency,
                            effectiveCurrency,
                            rateSource: rates?.source ?? null,
                            ratesFetchedAt: rates?.fetchedAt ?? null,
                            ratesStale: rates?.stale ?? false,
                            fallbackApplied: requestedCurrency !== effectiveCurrency,
                            marginBps:
                                effectiveCurrency === 'PLN'
                                    ? 0
                                    : (rates?.settings[effectiveCurrency]?.marginBps ?? 0),
                        },
                    });
                } finally {
                    span.end();
                }
            })
    ).catch((error) => handleError(error, 'Failed to fetch price list'));
}

export async function getProcedurePricing(request: NextRequest, slugOrId: string) {
    try {
        const url = new URL(request.url);
        const currencyResolution = await resolveRequestedCurrency(request);
        if (currencyResolution.invalidQueryCurrency) {
            return NextResponse.json(
                {
                    success: false,
                    error: `Unsupported currency: ${currencyResolution.invalidQueryCurrency}`,
                },
                { status: 400 }
            );
        }
        const payload = procedurePricingRequestSchema.parse({
            currency: currencyResolution.currency,
            lang: url.searchParams.get('lang') ?? undefined,
            pricingDate: url.searchParams.get('pricingDate') ?? undefined,
            staffId: url.searchParams.get('staffId') ?? undefined,
        });
        const procedure = (await getProcedureInService(slugOrId, payload.lang)) as Record<
            string,
            unknown
        >;
        const response = await buildProcedurePricingResponse({
            procedure,
            lang: payload.lang,
            requestedCurrency: payload.currency ?? 'PLN',
            pricingDate: payload.pricingDate,
            staffId: payload.staffId,
        });
        return NextResponse.json({ success: true, data: response });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedure pricing');
    }
}

export async function calculateProcedurePricingController(request: NextRequest, slugOrId: string) {
    try {
        const rawPayload = (await request.json()) as Record<string, unknown>;
        const currencyResolution = await resolveRequestedCurrency(request);
        if (currencyResolution.invalidQueryCurrency) {
            return NextResponse.json(
                {
                    success: false,
                    error: `Unsupported currency: ${currencyResolution.invalidQueryCurrency}`,
                },
                { status: 400 }
            );
        }
        const payload = procedurePricingRequestSchema.parse({
            ...rawPayload,
            currency: rawPayload.currency ?? currencyResolution.currency,
        });
        const procedure = (await getProcedureInService(slugOrId, payload.lang)) as Record<
            string,
            unknown
        >;
        const response = await buildProcedurePricingResponse({
            procedure,
            lang: payload.lang,
            requestedCurrency: payload.currency ?? 'PLN',
            pricingDate: payload.pricingDate,
            staffId: payload.staffId,
            selections: payload.selections,
        });
        return NextResponse.json({ success: true, data: response });
    } catch (error) {
        return handleError(error, 'Failed to calculate procedure pricing');
    }
}

export async function assignProcedureStaff(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = assignStaffSchema.parse(await request.json());
        await assignProcedureStaffInService(procedureId, payload.staff_ids);
        invalidateProceduresContent();
        return NextResponse.json({
            success: true,
            data: { message: 'Staff assigned successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to assign staff');
    }
}

export async function getProcedurePriceHistory(slugOrId: string) {
    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const result = await listProcedurePriceHistoryInService(procedureId);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch price history');
    }
}

export async function listProcedureSteps(slugOrId: string) {
    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const result = await listProcedureStepsInService(procedureId);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch procedure steps');
    }
}

export async function createProcedureStep(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const contentType = request.headers.get('content-type') ?? '';
        let input: {
            title?: string | null;
            instructions?: string | null;
            order_index?: number;
            imageId?: number | null;
        };

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            let imageId: number | null = null;

            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                // Upload the image and get the image ID
                imageId = await uploadStepImage(uploadedImage);
            } else {
                // Check for library image reference by ID
                const rawImageId = parseFormValue(form.get('image_id'));
                if (rawImageId) {
                    const parsed = Number.parseInt(rawImageId, 10);
                    if (Number.isFinite(parsed) && parsed > 0) {
                        imageId = parsed;
                    }
                }
            }

            input = {
                title: parseFormValue(form.get('title')) ?? null,
                instructions: parseFormValue(form.get('instructions')) ?? null,
                order_index: parseFormValue(form.get('order_index'))
                    ? Number.parseInt(String(form.get('order_index')), 10)
                    : undefined,
                imageId,
            };
        } else {
            const parsed = procedureStepSchema.parse(await request.json());
            input = {
                title: parsed.title,
                instructions: parsed.instructions,
                order_index: parsed.order_index,
            };
        }

        const createdStep = await createProcedureStepInService({
            procedureId,
            title: input.title ?? null,
            instructions: input.instructions ?? null,
            orderIndex: input.order_index,
            imageId: input.imageId ?? null,
        });

        invalidateProceduresContent();

        return NextResponse.json({ success: true, data: createdStep }, { status: 201 });
    } catch (error) {
        return handleError(error, 'Failed to create procedure step');
    }
}

export async function updateProcedureStep(request: NextRequest, slugOrId: string, stepId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        const sid = parseNumericId(stepId);
        if (procedureId == null || sid == null) {
            return NextResponse.json({ success: false, error: 'Invalid step ID' }, { status: 400 });
        }

        const contentType = request.headers.get('content-type') ?? '';
        let input: {
            title?: string | null;
            instructions?: string | null;
            order_index?: number;
            remove_image?: unknown;
            imageId?: number | null;
        };

        if (contentType.includes('multipart/form-data')) {
            const form = await request.formData();
            const uploadedImage = form.get('image');
            let imageId: number | null | undefined = undefined;

            if (uploadedImage instanceof File && uploadedImage.size > 0) {
                // Upload the image and get the image ID
                imageId = await uploadStepImage(uploadedImage);
            } else {
                // Check for library image reference by ID
                const rawImageId = parseFormValue(form.get('image_id'));
                if (rawImageId) {
                    const parsed = Number.parseInt(rawImageId, 10);
                    if (Number.isFinite(parsed) && parsed > 0) {
                        imageId = parsed;
                    }
                }
            }

            input = {
                title: parseFormValue(form.get('title')) ?? undefined,
                instructions: parseFormValue(form.get('instructions')) ?? undefined,
                order_index: parseFormValue(form.get('order_index'))
                    ? Number.parseInt(String(form.get('order_index')), 10)
                    : undefined,
                remove_image: parseFormValue(form.get('remove_image')),
                imageId,
            };
        } else {
            input = procedureStepUpdateSchema.parse(await request.json());
        }

        const result = await updateProcedureStepInService({
            procedureId,
            stepId: sid,
            title: input.title !== undefined ? String(input.title).trim() || null : undefined,
            instructions:
                input.instructions !== undefined
                    ? String(input.instructions).trim() || null
                    : undefined,
            orderIndex: input.order_index,
            removeImage: input.remove_image === 'true' || input.remove_image === true,
            imageId: input.imageId,
        });

        invalidateProceduresContent();

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to update procedure step');
    }
}

export async function deleteProcedureStep(request: NextRequest, slugOrId: string, stepId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        const sid = parseNumericId(stepId);
        if (procedureId == null || sid == null) {
            return NextResponse.json({ success: false, error: 'Invalid step ID' }, { status: 400 });
        }

        const keepInGallery = request.nextUrl.searchParams.get('keep_in_gallery') === 'true';
        await deleteProcedureStepInService({
            procedureId,
            stepId: sid,
            keepInGallery,
        });

        invalidateProceduresContent();

        return NextResponse.json({
            success: true,
            data: { message: 'Step deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete procedure step');
    }
}

export async function saveProcedureStepsBulk(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = procedureStepsBulkSchema.parse(await request.json());
        const result = await saveProcedureStepsBulkInService({
            procedureId,
            steps: payload.steps,
        });

        invalidateProceduresContent();

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to save procedure steps');
    }
}

export async function reorderProcedureSteps(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const procedureId = parseNumericId(slugOrId);
        if (procedureId == null) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure ID' },
                { status: 400 }
            );
        }

        const payload = reorderStepsSchema.parse(await request.json());
        const result = await reorderProcedureStepsInService(procedureId, payload.step_ids);

        invalidateProceduresContent();

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to reorder procedure steps');
    }
}
