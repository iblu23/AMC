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

export interface ProcedurePricingTier {
    id: string;
    minQuantity: number;
    maxQuantity?: number;
    unitAmountPln: number;
}

export interface ProcedurePricingPromotion {
    id: string;
    label: ProcedurePricingLocalizedText;
    discountType: 'percentage' | 'fixed';
    value: number;
    appliesTo?: 'grand_total' | 'included' | 'additional';
    stackable?: boolean;
    validity?: ProcedurePricingValidity;
}

export interface ProcedurePricingDynamicRule {
    id: string;
    label?: ProcedurePricingLocalizedText;
    ruleType: 'weekday' | 'weekend' | 'date_range' | 'quantity_threshold';
    adjustmentType: 'percentage' | 'fixed';
    value: number;
    applyOn?: 'grand_total' | 'additional';
    validity?: ProcedurePricingValidity;
    conditions?: {
        weekdays?: number[];
        minQuantity?: number;
    };
}

export interface ProcedurePricingTaxConfig {
    enabled: boolean;
    rate: number;
    mode: 'exclusive' | 'inclusive';
    label?: string;
}

export interface ProcedurePricingCostConfig {
    baseCostPln?: number;
    overheadCostPln?: number;
    targetMarginPercent?: number;
}

export interface ProcedurePricingAdvancedConfig {
    promotions?: ProcedurePricingPromotion[];
    dynamicRules?: ProcedurePricingDynamicRule[];
    tax?: ProcedurePricingTaxConfig;
    cost?: ProcedurePricingCostConfig;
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
    tiers?: ProcedurePricingTier[];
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
    advanced?: ProcedurePricingAdvancedConfig;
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
    subtotalPln: number;
    includedPln: number;
    additionalPln: number;
    recurringPln: number;
    discountsPln: number;
    dynamicAdjustmentsPln: number;
    taxAmountPln: number;
    netTotalPln: number;
    grossTotalPln: number;
    grandTotalPln: number;
    costTotalPln: number;
    marginAmountPln: number;
    marginPercent: number | null;
}

export interface ProcedurePricingCalculationSummary {
    startingAtPln: number;
    totalDefaultPln: number;
    includedPln: number;
    additionalPln: number;
    discountsPln?: number;
    taxAmountPln?: number;
    netTotalPln?: number;
    grossTotalPln?: number;
    marginPercent?: number | null;
    hasAdditionalOptions: boolean;
    hasRecurringCharges: boolean;
    hasPromotions?: boolean;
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
