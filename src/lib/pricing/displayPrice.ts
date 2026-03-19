import { formatCurrencyValue, type DisplayCurrency } from '@/lib/currency';

function hasFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

export function formatPriceRangeLabel(input: {
    min: number | null | undefined;
    max: number | null | undefined;
    currency: DisplayCurrency;
}): string | null {
    if (!hasFiniteNumber(input.min) || !hasFiniteNumber(input.max)) {
        return null;
    }

    const min = Math.min(input.min, input.max);
    const max = Math.max(input.min, input.max);

    return `${formatCurrencyValue(min, input.currency)} – ${formatCurrencyValue(max, input.currency)}`;
}

export function resolvePrimaryDisplayPrice(input: {
    displayPrice: string;
    priceRangeMin: number | null | undefined;
    priceRangeMax: number | null | undefined;
    currency: DisplayCurrency;
}): {
    primaryDisplayPrice: string;
    rangeDisplayPrice: string | null;
} {
    const rangeDisplayPrice = formatPriceRangeLabel({
        min: input.priceRangeMin,
        max: input.priceRangeMax,
        currency: input.currency,
    });

    return {
        primaryDisplayPrice: rangeDisplayPrice ?? input.displayPrice,
        rangeDisplayPrice,
    };
}
