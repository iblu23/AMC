import { formatCurrencyValue } from '@/lib/currency';
import {
    resolveProcedurePricingConfig,
    syncBaseProcedurePricingConfig,
} from '@/domains/procedures/services/pricing';

export type PriceTextPolicy = 'preserve' | 'regenerate' | 'clear';

export const PROCEDURE_PRICING_FIELD_SEMANTICS = {
    price: 'Authoritative scalar PLN base',
    pricing_config: 'Authoritative detailed pricing structure',
    price_text: 'Editorial note only, never used for calculation',
} as const;

type SyncProcedurePricingInput = {
    existing: {
        price: number | null;
        priceText: string | null;
        pricingConfig: unknown;
    };
    updates: {
        price?: number;
        priceText?: string | null;
        pricingConfig?: unknown;
    };
    priceTextPolicy?: PriceTextPolicy;
};

function normalizeOptionalText(value: string | null | undefined) {
    if (value == null) return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
}

function buildPriceTextFromPrice(price: number) {
    if (!Number.isFinite(price) || price <= 0) {
        return null;
    }

    return formatCurrencyValue(price, 'PLN');
}

function resolvePriceText(input: {
    existingPriceText: string | null;
    nextPrice: number;
    hasExplicitPriceText: boolean;
    explicitPriceText: string | null;
    policy: PriceTextPolicy;
}) {
    if (input.hasExplicitPriceText) {
        return input.explicitPriceText;
    }

    if (input.policy === 'clear') {
        return null;
    }

    if (input.policy === 'regenerate') {
        return buildPriceTextFromPrice(input.nextPrice);
    }

    return input.existingPriceText;
}

export function syncProcedurePricingFields(input: SyncProcedurePricingInput) {
    const hasExplicitPriceText = Object.prototype.hasOwnProperty.call(input.updates, 'priceText');
    const hasExplicitPricingConfig = Object.prototype.hasOwnProperty.call(
        input.updates,
        'pricingConfig'
    );

    const nextPrice =
        input.updates.price !== undefined
            ? input.updates.price
            : Number(input.existing.price ?? 0) || 0;

    const existingPriceText = normalizeOptionalText(input.existing.priceText);
    const explicitPriceText = normalizeOptionalText(input.updates.priceText ?? null);
    const policy = input.priceTextPolicy ?? 'preserve';

    const nextPriceText = resolvePriceText({
        existingPriceText,
        nextPrice,
        hasExplicitPriceText,
        explicitPriceText,
        policy,
    });

    const baseConfigSource = hasExplicitPricingConfig
        ? input.updates.pricingConfig
        : input.existing.pricingConfig;

    const resolvedConfig = resolveProcedurePricingConfig({
        price: nextPrice,
        price_text: nextPriceText,
        pricing_config: baseConfigSource,
    });

    const nextPricingConfig = resolvedConfig
        ? syncBaseProcedurePricingConfig(resolvedConfig, nextPrice, nextPriceText ?? '')
        : resolveProcedurePricingConfig({
              price: nextPrice,
              price_text: nextPriceText,
              pricing_config: null,
          });

    return {
        price: nextPrice,
        priceText: nextPriceText,
        pricingConfig: nextPricingConfig,
    };
}
