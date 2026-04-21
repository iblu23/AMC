import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { assertSchemaReady } from '@/server/repositories/priceCatalog.repository';
import {
    resolveProcedurePricingConfig,
    calculateProcedurePricing,
    getLocalizedPricingText,
} from '@/domains/procedures/services/pricing';
import {
    applyProcedureDoctorPriceOverride,
    getProcedureDoctorPriceForStaffInService,
} from '@/server/services/procedureDoctorPricesService';
import {
    formatCurrencyValue,
    SERVER_EXCHANGE_RATE_CURRENCY_CODES,
    type ProcedurePriceCurrency,
    type ServerExchangeRateCurrency,
} from '@/lib/currency';
import { convertFromPln, getCurrentExchangeRates } from '@/server/services/exchangeRatesService';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { resolveRequestedCurrency } from '@/server/services/requestCurrencyResolver';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SERVER_EXCHANGE_RATE_CURRENCIES = new Set<ServerExchangeRateCurrency>(
    SERVER_EXCHANGE_RATE_CURRENCY_CODES
);

function isServerExchangeRateCurrency(
    currency: ProcedurePriceCurrency
): currency is ServerExchangeRateCurrency {
    return SERVER_EXCHANGE_RATE_CURRENCIES.has(currency as ServerExchangeRateCurrency);
}

function convertPriceValue(
    amountPln: number,
    currency: 'PLN' | ServerExchangeRateCurrency,
    rates: Awaited<ReturnType<typeof getCurrentExchangeRates>> | null
) {
    if (currency === 'PLN' || !rates) {
        return amountPln;
    }
    return convertFromPln(amountPln, currency, rates);
}

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const procedureId = Number.parseInt(id, 10);
        if (Number.isNaN(procedureId) || procedureId <= 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid price entry ID' },
                { status: 400 }
            );
        }

        await assertSchemaReady();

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
        const requestedCurrency = currencyResolution.currency;
        const lang = url.searchParams.get('lang') ?? 'pl';
        const locale = (lang === 'en' || lang === 'de' ? lang : 'pl') as 'pl' | 'en' | 'de';
        const rawStaffId = url.searchParams.get('staffId');
        const parsedStaffId = rawStaffId ? Number.parseInt(rawStaffId, 10) : null;

        if (
            rawStaffId &&
            (parsedStaffId == null || !Number.isInteger(parsedStaffId) || parsedStaffId <= 0)
        ) {
            return NextResponse.json(
                { success: false, error: 'Invalid staffId parameter' },
                { status: 400 }
            );
        }

        const staffId = parsedStaffId ?? undefined;

        const result = await query(
            `SELECT
                pc.id, pc.procedure_id,
                pc.name, pc.slug, pc.category, pc.subcategory, pc.description,
                pc.duration_minutes, pc.image_url,
                pc.price, pc.price_text, pc.pricing_config,
                pc.is_active,
                COALESCE(pc.is_price_list_only, 0) as is_price_list_only
            FROM price_catalog_entries pc
            WHERE pc.id = $1
              AND pc.is_active = 1
              AND pc.is_archived = 0`,
            [procedureId]
        );

        if (result.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Price entry not found' },
                { status: 404 }
            );
        }

        const row = result.rows[0] as Record<string, unknown>;
        const linkedProcedureId = row.procedure_id != null ? Number(row.procedure_id) : null;

        const resolvedProcedure =
            staffId != null && linkedProcedureId != null
                ? applyProcedureDoctorPriceOverride(
                      row,
                      await getProcedureDoctorPriceForStaffInService(linkedProcedureId, staffId)
                  )
                : {
                      procedure: row,
                      meta: {
                          priceSource: 'default' as const,
                          staffId: null,
                          staffName: null,
                          doctorPriceId: null,
                      },
                  };

        const effectiveProcedure = resolvedProcedure.procedure as Record<string, unknown>;
        const rawPrice = effectiveProcedure.price != null ? Number(effectiveProcedure.price) : null;
        const priceText = (effectiveProcedure.price_text as string | null) ?? null;

        const config = resolveProcedurePricingConfig({
            price: rawPrice,
            price_text: priceText,
            pricing_config: effectiveProcedure.pricing_config,
        });

        const rates =
            requestedCurrency !== 'PLN' && isServerExchangeRateCurrency(requestedCurrency)
                ? await getCurrentExchangeRates({ allowExternalRefresh: true }).catch(() => null)
                : null;

        const effectiveCurrency =
            requestedCurrency !== 'PLN' &&
            isServerExchangeRateCurrency(requestedCurrency) &&
            rates != null &&
            rates.rates[requestedCurrency] != null
                ? requestedCurrency
                : 'PLN';

        if (!config) {
            const basePrice = rawPrice ?? 0;
            const convertedPrice =
                convertPriceValue(basePrice, effectiveCurrency, rates) ?? basePrice;

            const response = NextResponse.json({
                success: true,
                data: {
                    id: row.id as number,
                    name: effectiveProcedure.name as string,
                    slug: (effectiveProcedure.slug as string | null) ?? null,
                    category: (effectiveProcedure.category as string | null) ?? null,
                    subcategory: (effectiveProcedure.subcategory as string | null) ?? null,
                    description: (effectiveProcedure.description as string | null) ?? null,
                    durationMinutes: (effectiveProcedure.duration_minutes as number | null) ?? null,
                    imageUrl: (effectiveProcedure.image_url as string | null) ?? null,
                    hasDetailedPricing: false,
                    currency: effectiveCurrency,
                    price: formatCurrencyValue(convertedPrice, effectiveCurrency),
                    pricePln: basePrice,
                    priceText,
                    priceSource: resolvedProcedure.meta.priceSource,
                    staffId: resolvedProcedure.meta.staffId,
                    staffName: resolvedProcedure.meta.staffName,
                    doctorPriceId: resolvedProcedure.meta.doctorPriceId,
                    groups: [],
                    totals: {
                        subtotal: formatCurrencyValue(convertedPrice, effectiveCurrency),
                        included: formatCurrencyValue(convertedPrice, effectiveCurrency),
                        additional: formatCurrencyValue(0, effectiveCurrency),
                        discounts: formatCurrencyValue(0, effectiveCurrency),
                        netTotal: formatCurrencyValue(convertedPrice, effectiveCurrency),
                        grossTotal: formatCurrencyValue(convertedPrice, effectiveCurrency),
                    },
                    promotions: [],
                    pricingNote: null,
                },
            });
            applyCacheControl(response.headers, CACHE_CONTROL.NO_STORE, 'Accept-Language');
            return response;
        }

        const calculation = calculateProcedurePricing({
            config,
            locale,
        });

        const groups = calculation.groups.map((group) => ({
            groupKey: group.groupKey,
            groupLabel: group.groupLabel,
            selectionMode: group.selectionMode,
            items: group.items.map((item) => ({
                componentKey: item.componentKey,
                label: item.label,
                description: item.description ?? null,
                componentType: item.componentType,
                chargeType: item.chargeType,
                recurrence: item.recurrence,
                billingUnitLabel: item.billingUnitLabel ?? null,
                selected: item.selected,
                required: item.required,
                defaultSelected: item.defaultSelected,
                quantity: item.quantity,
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
                unitPricePln: item.unitPricePln,
                totalPricePln: item.totalPricePln,
                currency: effectiveCurrency,
            })),
        }));

        const totals = {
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
        };

        const promotions = (config.advanced?.promotions ?? []).map((promo) => ({
            id: promo.id,
            label: getLocalizedPricingText(promo.label, locale, promo.id) ?? promo.id,
            discountType: promo.discountType,
            value: promo.value,
            appliesTo: promo.appliesTo ?? 'grand_total',
            validFrom: promo.validity?.validFrom ?? null,
            validUntil: promo.validity?.validUntil ?? null,
        }));

        const startingAtPln = calculation.summary.startingAtPln;
        const convertedStartingAt =
            convertPriceValue(startingAtPln, effectiveCurrency, rates) ?? startingAtPln;

        const responseData = {
            id: effectiveProcedure.id as number,
            name: effectiveProcedure.name as string,
            slug: (effectiveProcedure.slug as string | null) ?? null,
            category: (effectiveProcedure.category as string | null) ?? null,
            subcategory: (effectiveProcedure.subcategory as string | null) ?? null,
            description: (effectiveProcedure.description as string | null) ?? null,
            durationMinutes: (effectiveProcedure.duration_minutes as number | null) ?? null,
            imageUrl: (effectiveProcedure.image_url as string | null) ?? null,
            hasDetailedPricing: true,
            currency: effectiveCurrency,
            price: formatCurrencyValue(convertedStartingAt, effectiveCurrency),
            pricePln: startingAtPln,
            priceText,
            priceSource: resolvedProcedure.meta.priceSource,
            staffId: resolvedProcedure.meta.staffId,
            staffName: resolvedProcedure.meta.staffName,
            doctorPriceId: resolvedProcedure.meta.doctorPriceId,
            displayMode: config.displayMode ?? 'from',
            groups,
            totals,
            summary: {
                startingAt: formatCurrencyValue(convertedStartingAt, effectiveCurrency),
                included: totals.included,
                additional: totals.additional,
                hasAdditionalOptions: calculation.summary.hasAdditionalOptions,
                hasRecurringCharges: calculation.summary.hasRecurringCharges,
                hasPromotions: calculation.summary.hasPromotions ?? false,
            },
            promotions,
            pricingNote: getLocalizedPricingText(config.notes, locale) ?? null,
            validity: config.validity ?? null,
        };

        const response = NextResponse.json({ success: true, data: responseData });
        applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Accept-Language');
        return response;
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to fetch price detail';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/price-catalog/[id]/detail' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
