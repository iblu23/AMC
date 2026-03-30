import type {
    ProcedurePricingAdvancedConfig,
    ProcedurePriceComponent,
    ProcedurePriceGroup,
    ProcedurePricingCalculation,
    ProcedurePricingCalculationSummary,
    ProcedurePricingConfig,
    ProcedurePricingDynamicRule,
    ProcedurePricingLineItem,
    ProcedurePricingLocale,
    ProcedurePricingLocalizedText,
    ProcedurePricingPromotion,
    ProcedurePricingSelections,
    ProcedurePricingTier,
} from '@/domains/procedures/types/pricing';
import { procedurePricingConfigSchema } from '@/domains/procedures/validation/pricing';

type LegacyProcedurePricingSource = {
    price?: number | null;
    price_text?: string | null;
    pricing_config?: unknown;
};

function toDateString(input?: string | null) {
    if (!input) {
        return new Date().toISOString();
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
        return `${input}T00:00:00.000Z`;
    }

    return input;
}

function isActiveForDate(
    validity: { validFrom?: string | null; validUntil?: string | null } | undefined,
    dateIso: string
) {
    if (!validity) return true;

    const current = new Date(dateIso).getTime();
    const validFrom = validity.validFrom
        ? new Date(toDateString(validity.validFrom)).getTime()
        : null;
    const validUntil = validity.validUntil
        ? new Date(toDateString(validity.validUntil)).getTime()
        : null;

    if (validFrom != null && current < validFrom) return false;
    if (validUntil != null && current > validUntil) return false;
    return true;
}

export function getLocalizedPricingText(
    text: ProcedurePricingLocalizedText | undefined,
    locale: ProcedurePricingLocale,
    fallback = ''
) {
    if (!text) return fallback;
    return text[locale] || text.pl || text.en || text.de || fallback;
}

function normalizeQuantity(component: ProcedurePriceComponent, quantity?: number) {
    const config = component.quantity;
    const min = config?.min ?? (component.recurrence === 'one_time' ? 1 : 0);
    const max = config?.max ?? 365;
    const defaultValue = config?.default ?? (component.recurrence === 'one_time' ? 1 : 0);
    const resolved = Number.isFinite(quantity) ? Math.trunc(quantity as number) : defaultValue;
    return Math.min(Math.max(resolved, min), max);
}

function resolveUnitPricePln(
    component: ProcedurePriceComponent,
    quantity: number,
    selected: boolean
): number {
    if (!selected || !Array.isArray(component.tiers) || component.tiers.length === 0) {
        return component.amountPln;
    }

    const sortedTiers = [...component.tiers].sort(
        (left: ProcedurePricingTier, right: ProcedurePricingTier) =>
            left.minQuantity - right.minQuantity
    );

    for (const tier of sortedTiers) {
        const inLowerBound = quantity >= tier.minQuantity;
        const inUpperBound = tier.maxQuantity == null || quantity <= tier.maxQuantity;
        if (inLowerBound && inUpperBound) {
            return tier.unitAmountPln;
        }
    }

    return component.amountPln;
}

function buildLineItem(input: {
    component: ProcedurePriceComponent;
    group: ProcedurePriceGroup;
    locale: ProcedurePricingLocale;
    selected: boolean;
    quantity: number;
}): ProcedurePricingLineItem {
    const quantity = input.selected
        ? input.component.recurrence === 'one_time'
            ? 1
            : Math.max(input.quantity, 0)
        : 0;
    const unitPricePln = resolveUnitPricePln(input.component, quantity, input.selected);
    const totalPricePln = input.selected
        ? Math.round(unitPricePln * Math.max(quantity, 1) * 100) / 100
        : 0;

    return {
        componentId: input.component.id,
        componentKey: input.component.key,
        groupKey: input.group.key,
        groupLabel: getLocalizedPricingText(input.group.label, input.locale, input.group.key),
        label: getLocalizedPricingText(input.component.label, input.locale, input.component.key),
        description:
            getLocalizedPricingText(input.component.description, input.locale) || undefined,
        componentType: input.component.type,
        chargeType: input.component.chargeType,
        recurrence: input.component.recurrence,
        billingUnitLabel:
            getLocalizedPricingText(input.component.billingUnitLabel, input.locale) || undefined,
        selected: input.selected,
        required: Boolean(input.component.required),
        defaultSelected: Boolean(input.component.defaultSelected),
        quantity,
        unitPricePln,
        totalPricePln,
        validFrom: input.component.validity?.validFrom ?? null,
        validUntil: input.component.validity?.validUntil ?? null,
    };
}

function resolveAdjustment(
    baseAmount: number,
    adjustmentType: 'percentage' | 'fixed',
    value: number
) {
    if (!Number.isFinite(baseAmount) || !Number.isFinite(value)) return 0;
    if (adjustmentType === 'fixed') return value;
    return (baseAmount * value) / 100;
}

function isWithinValidityWindow(
    validity: { validFrom?: string | null; validUntil?: string | null } | undefined,
    dateIso: string
) {
    return isActiveForDate(validity, dateIso);
}

function isDynamicRuleApplicable(
    rule: ProcedurePricingDynamicRule,
    dateIso: string,
    selectedItemsCount: number
) {
    if (!isWithinValidityWindow(rule.validity, dateIso)) return false;

    const weekday = new Date(dateIso).getUTCDay();
    if (rule.ruleType === 'weekday') {
        const weekdays = rule.conditions?.weekdays;
        if (Array.isArray(weekdays) && weekdays.length > 0) {
            return weekdays.includes(weekday);
        }
        return weekday >= 1 && weekday <= 5;
    }

    if (rule.ruleType === 'weekend') {
        return weekday === 0 || weekday === 6;
    }

    if (rule.ruleType === 'quantity_threshold') {
        const minQuantity = rule.conditions?.minQuantity ?? 1;
        return selectedItemsCount >= minQuantity;
    }

    if (rule.ruleType === 'date_range') {
        return isWithinValidityWindow(rule.validity, dateIso);
    }

    return false;
}

function isPromotionApplicable(promotion: ProcedurePricingPromotion, dateIso: string) {
    return isWithinValidityWindow(promotion.validity, dateIso);
}

function computeCostTotal(advanced: ProcedurePricingAdvancedConfig | undefined) {
    const baseCost = advanced?.cost?.baseCostPln ?? 0;
    const overhead = advanced?.cost?.overheadCostPln ?? 0;
    return Math.max(0, Math.round((baseCost + overhead) * 100) / 100);
}

export function parseProcedurePricingConfig(value: unknown): ProcedurePricingConfig | null {
    if (value == null) return null;

    let parsedValue: unknown;
    try {
        parsedValue = typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
        return null;
    }

    const parsed = procedurePricingConfigSchema.safeParse(parsedValue);
    return parsed.success ? parsed.data : null;
}

export function buildLegacyProcedurePricingConfig(
    source: LegacyProcedurePricingSource
): ProcedurePricingConfig | null {
    if (typeof source.price !== 'number' || !Number.isFinite(source.price) || source.price < 0) {
        return null;
    }

    return {
        version: 1,
        baseCurrency: 'PLN',
        displayMode: 'from',
        notes: source.price_text
            ? {
                  pl: source.price_text,
              }
            : undefined,
        groups: [
            {
                id: 'legacy-base',
                key: 'legacy-base',
                label: {
                    pl: 'Cena podstawowa',
                    en: 'Base procedure price',
                    de: 'Grundpreis des Eingriffs',
                },
                selectionMode: 'multiple',
                components: [
                    {
                        id: 'legacy-base-procedure',
                        key: 'legacy-base-procedure',
                        type: 'base',
                        label: {
                            pl: 'Zabieg podstawowy',
                            en: 'Base procedure',
                            de: 'Grundeingriff',
                        },
                        amountPln: source.price,
                        chargeType: 'included',
                        recurrence: 'one_time',
                        defaultSelected: true,
                        required: true,
                    },
                ],
            },
        ],
    };
}

export function resolveProcedurePricingConfig(
    source: LegacyProcedurePricingSource
): ProcedurePricingConfig | null {
    return (
        parseProcedurePricingConfig(source.pricing_config) ??
        buildLegacyProcedurePricingConfig(source)
    );
}

export function syncBaseProcedurePricingConfig(
    config: ProcedurePricingConfig,
    price: number,
    priceText: string
): ProcedurePricingConfig {
    return {
        ...config,
        notes: priceText ? { ...(config.notes || {}), pl: priceText } : config.notes,
        groups: config.groups.map((group, groupIndex) => ({
            ...group,
            components: group.components.map((component, componentIndex) => {
                if (groupIndex === 0 && componentIndex === 0 && component.type === 'base') {
                    return {
                        ...component,
                        amountPln: price,
                    };
                }

                return component;
            }),
        })),
    };
}

export function calculateProcedurePricing(input: {
    config: ProcedurePricingConfig;
    locale?: ProcedurePricingLocale;
    selections?: ProcedurePricingSelections;
    pricingDate?: string;
}): ProcedurePricingCalculation {
    const locale = input.locale ?? 'pl';
    const selections = input.selections ?? {};
    const date = toDateString(input.pricingDate);

    const sortedGroups = [...input.config.groups].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
    );
    const groups = sortedGroups.map((group) => {
        const activeComponents = [...group.components]
            .filter((component) => isActiveForDate(component.validity, date))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

        let selectedSingleKey: string | null = null;
        if (group.selectionMode === 'single') {
            selectedSingleKey =
                activeComponents.find((component) => selections[component.key]?.selected)?.key ??
                activeComponents.find((component) => component.required)?.key ??
                activeComponents.find((component) => component.defaultSelected)?.key ??
                null;
        }

        const items = activeComponents.map((component) => {
            const selection = selections[component.key];
            const selected = component.required
                ? true
                : group.selectionMode === 'single'
                  ? component.key === selectedSingleKey
                  : Boolean(selection?.selected ?? component.defaultSelected);
            const quantity = normalizeQuantity(component, selection?.quantity);

            return buildLineItem({
                component,
                group,
                locale,
                selected,
                quantity,
            });
        });

        return {
            groupKey: group.key,
            groupLabel: getLocalizedPricingText(group.label, locale, group.key),
            selectionMode: group.selectionMode,
            items,
        };
    });

    const lineItems = groups.flatMap((group) => group.items);
    const selectedItems = lineItems.filter((item) => item.selected);

    const includedPln =
        Math.round(
            selectedItems
                .filter((item) => item.chargeType === 'included')
                .reduce((sum, item) => sum + item.totalPricePln, 0) * 100
        ) / 100;
    const additionalPln =
        Math.round(
            selectedItems
                .filter((item) => item.chargeType === 'additional')
                .reduce((sum, item) => sum + item.totalPricePln, 0) * 100
        ) / 100;
    const recurringPln =
        Math.round(
            selectedItems
                .filter((item) => item.recurrence !== 'one_time')
                .reduce((sum, item) => sum + item.totalPricePln, 0) * 100
        ) / 100;
    const subtotalPln = Math.round((includedPln + additionalPln) * 100) / 100;

    const dynamicAdjustmentsPln =
        Math.round(
            (input.config.advanced?.dynamicRules ?? [])
                .filter((rule) => isDynamicRuleApplicable(rule, date, selectedItems.length))
                .reduce((sum, rule) => {
                    const base = rule.applyOn === 'additional' ? additionalPln : subtotalPln;
                    return sum + resolveAdjustment(base, rule.adjustmentType, rule.value);
                }, 0) * 100
        ) / 100;

    const promotions = input.config.advanced?.promotions ?? [];
    const nonStackableApplied = new Set<string>();
    const discountsPln =
        Math.round(
            promotions
                .filter((promotion) => isPromotionApplicable(promotion, date))
                .reduce((sum, promotion) => {
                    if (promotion.stackable === false) {
                        if (nonStackableApplied.size > 0) {
                            return sum;
                        }
                        nonStackableApplied.add(promotion.id);
                    }

                    const applyOn = promotion.appliesTo ?? 'grand_total';
                    const base =
                        applyOn === 'included'
                            ? includedPln
                            : applyOn === 'additional'
                              ? additionalPln
                              : subtotalPln + dynamicAdjustmentsPln;

                    const rawAdjustment = resolveAdjustment(
                        base,
                        promotion.discountType,
                        promotion.value
                    );
                    return sum + Math.max(0, rawAdjustment);
                }, 0) * 100
        ) / 100;

    const netTotalPln = Math.max(
        0,
        Math.round((subtotalPln + dynamicAdjustmentsPln - discountsPln) * 100) / 100
    );

    const taxConfig = input.config.advanced?.tax;
    const effectiveTaxRate = taxConfig?.enabled ? Math.max(0, taxConfig.rate) : 0;
    const taxAmountPln = taxConfig?.enabled
        ? taxConfig.mode === 'inclusive'
            ? Math.round((netTotalPln - netTotalPln / (1 + effectiveTaxRate / 100)) * 100) / 100
            : Math.round(netTotalPln * (effectiveTaxRate / 100) * 100) / 100
        : 0;

    const grossTotalPln =
        taxConfig?.enabled && taxConfig.mode === 'exclusive'
            ? Math.round((netTotalPln + taxAmountPln) * 100) / 100
            : netTotalPln;

    const costTotalPln = computeCostTotal(input.config.advanced);
    const marginAmountPln = Math.round((netTotalPln - costTotalPln) * 100) / 100;
    const marginPercent =
        netTotalPln > 0 ? Math.round((marginAmountPln / netTotalPln) * 10000) / 100 : null;
    const grandTotalPln = grossTotalPln;

    const startingAtPln =
        Math.round(
            lineItems
                .filter((item) => item.required || item.defaultSelected)
                .reduce((sum, item) => sum + item.totalPricePln, 0) * 100
        ) / 100;

    const summary: ProcedurePricingCalculationSummary = {
        startingAtPln,
        totalDefaultPln: grandTotalPln,
        includedPln,
        additionalPln,
        discountsPln,
        taxAmountPln,
        netTotalPln,
        grossTotalPln,
        marginPercent,
        hasAdditionalOptions: lineItems.some(
            (item) => item.chargeType === 'additional' && item.unitPricePln > 0
        ),
        hasRecurringCharges: lineItems.some(
            (item) => item.selected && item.recurrence !== 'one_time'
        ),
        hasPromotions: promotions.some((promotion) => isPromotionApplicable(promotion, date)),
        validFrom: input.config.validity?.validFrom ?? null,
        validUntil: input.config.validity?.validUntil ?? null,
    };

    return {
        locale,
        date,
        selections,
        groups,
        lineItems,
        totals: {
            subtotalPln,
            includedPln,
            additionalPln,
            recurringPln,
            discountsPln,
            dynamicAdjustmentsPln,
            taxAmountPln,
            netTotalPln,
            grossTotalPln,
            grandTotalPln,
            costTotalPln,
            marginAmountPln,
            marginPercent,
        },
        summary,
    };
}
