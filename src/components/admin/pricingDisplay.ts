import type { ExchangeRatesSnapshot } from '@/services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';

type SupportedForeignCurrency = 'EUR' | 'USD';

function normalizeRoundingIncrement(roundingIncrement: number): number {
    if (!Number.isFinite(roundingIncrement) || roundingIncrement <= 0) {
        return 0.01;
    }

    return roundingIncrement;
}

function roundAmount(
    amount: number,
    roundingMode: 'HALF_UP' | 'UP' | 'DOWN',
    roundingIncrement: number
): number {
    const increment = normalizeRoundingIncrement(roundingIncrement);
    const scaled = amount / increment;

    if (roundingMode === 'UP') {
        return Math.ceil(scaled) * increment;
    }

    if (roundingMode === 'DOWN') {
        return Math.floor(scaled) * increment;
    }

    return Math.round(scaled) * increment;
}

export function convertFromPlnForDisplay(
    amountPln: number,
    currency: SupportedForeignCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    const rate = rates.effectiveRates[currency] ?? rates.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = rates.settings?.[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;
    const rounded = roundAmount(amountPln * rate, roundingMode, roundingIncrement);
    return Math.round(rounded * 100) / 100;
}

export function buildDisplayPriceText(
    pricePln: number,
    ratesSnapshot: ExchangeRatesSnapshot | null
): string {
    if (!Number.isFinite(pricePln) || pricePln <= 0) {
        return '';
    }

    const parts: string[] = [formatCurrencyValue(pricePln, 'PLN')];

    if (!ratesSnapshot) {
        return parts.join(' • ');
    }

    const eurPrice = convertFromPlnForDisplay(pricePln, 'EUR', ratesSnapshot);
    if (eurPrice != null) {
        parts.push(formatCurrencyValue(eurPrice, 'EUR'));
    }

    const usdPrice = convertFromPlnForDisplay(pricePln, 'USD', ratesSnapshot);
    if (usdPrice != null) {
        parts.push(formatCurrencyValue(usdPrice, 'USD'));
    }

    return parts.join(' • ');
}
