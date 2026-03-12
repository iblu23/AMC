import type {
    ProcedurePriceComponent,
    ProcedurePriceGroup,
    ProcedurePricingCalculation,
    ProcedurePricingCalculationSummary,
    ProcedurePricingConfig,
    ProcedurePricingLineItem,
    ProcedurePricingLocale,
    ProcedurePricingLocalizedText,
    ProcedurePricingSelections,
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
    const totalPricePln = input.selected
        ? Math.round(input.component.amountPln * Math.max(quantity, 1) * 100) / 100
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
        unitPricePln: input.component.amountPln,
        totalPricePln,
        validFrom: input.component.validity?.validFrom ?? null,
        validUntil: input.component.validity?.validUntil ?? null,
    };
}

export function parseProcedurePricingConfig(value: unknown): ProcedurePricingConfig | null {
    if (value == null) return null;

    const parsedValue = typeof value === 'string' ? JSON.parse(value) : value;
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
    const grandTotalPln = Math.round((includedPln + additionalPln) * 100) / 100;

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
        hasAdditionalOptions: lineItems.some(
            (item) => item.chargeType === 'additional' && item.unitPricePln > 0
        ),
        hasRecurringCharges: lineItems.some(
            (item) => item.selected && item.recurrence !== 'one_time'
        ),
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
            includedPln,
            additionalPln,
            recurringPln,
            grandTotalPln,
        },
        summary,
    };
}
