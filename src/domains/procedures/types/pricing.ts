export type ProcedurePricingLocale = 'pl' | 'en' | 'de';

export interface ProcedurePricingLocalizedText {
    pl?: string;
    en?: string;
    de?: string;
}

export type ProcedurePricingComponentType =
    | 'base'
    | 'addon'
    | 'anesthesia'
    | 'accommodation'
    | 'supplementary'
    | 'custom';

export type ProcedurePricingChargeType = 'included' | 'additional';

export type ProcedurePricingRecurrence = 'one_time' | 'per_day' | 'per_unit';

export type ProcedurePricingSelectionMode = 'single' | 'multiple';

export interface ProcedurePricingQuantityConfig {
    default?: number;
    min?: number;
    max?: number;
    step?: number;
}

export interface ProcedurePricingValidity {
    validFrom?: string | null;
    validUntil?: string | null;
}

export interface ProcedurePriceComponent {
    id: string;
    key: string;
    type: ProcedurePricingComponentType;
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    amountPln: number;
    chargeType: ProcedurePricingChargeType;
    recurrence: ProcedurePricingRecurrence;
    billingUnitLabel?: ProcedurePricingLocalizedText;
    defaultSelected?: boolean;
    required?: boolean;
    quantity?: ProcedurePricingQuantityConfig | null;
    validity?: ProcedurePricingValidity;
    sortOrder?: number;
    metadata?: Record<string, unknown>;
}

export interface ProcedurePriceGroup {
    id: string;
    key: string;
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    selectionMode: ProcedurePricingSelectionMode;
    isCollapsible?: boolean;
    sortOrder?: number;
    components: ProcedurePriceComponent[];
}

export interface ProcedurePricingConfig {
    version: 1;
    baseCurrency: 'PLN';
    title?: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    displayMode?: 'from' | 'exact';
    validity?: ProcedurePricingValidity;
    notes?: ProcedurePricingLocalizedText;
    groups: ProcedurePriceGroup[];
    metadata?: Record<string, unknown>;
}

export interface ProcedurePricingSelectionValue {
    selected?: boolean;
    quantity?: number;
}

export type ProcedurePricingSelections = Record<string, ProcedurePricingSelectionValue>;

export interface ProcedurePricingLineItem {
    componentId: string;
    componentKey: string;
    groupKey: string;
    groupLabel: string;
    label: string;
    description?: string;
    componentType: ProcedurePricingComponentType;
    chargeType: ProcedurePricingChargeType;
    recurrence: ProcedurePricingRecurrence;
    billingUnitLabel?: string;
    selected: boolean;
    required: boolean;
    defaultSelected: boolean;
    quantity: number;
    unitPricePln: number;
    totalPricePln: number;
    validFrom?: string | null;
    validUntil?: string | null;
}

export interface ProcedurePricingCalculationTotals {
    includedPln: number;
    additionalPln: number;
    recurringPln: number;
    grandTotalPln: number;
}

export interface ProcedurePricingCalculationSummary {
    startingAtPln: number;
    totalDefaultPln: number;
    includedPln: number;
    additionalPln: number;
    hasAdditionalOptions: boolean;
    hasRecurringCharges: boolean;
    validFrom?: string | null;
    validUntil?: string | null;
}

export interface ProcedurePricingCalculation {
    locale: ProcedurePricingLocale;
    date: string;
    selections: ProcedurePricingSelections;
    groups: Array<{
        groupKey: string;
        groupLabel: string;
        selectionMode: ProcedurePricingSelectionMode;
        items: ProcedurePricingLineItem[];
    }>;
    lineItems: ProcedurePricingLineItem[];
    totals: ProcedurePricingCalculationTotals;
    summary: ProcedurePricingCalculationSummary;
}
