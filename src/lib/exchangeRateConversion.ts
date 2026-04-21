import type { ExchangeRatesSnapshot } from '@/services/adminApi';

type SupportedForeignCurrency = 'EUR' | 'USD';
type SupportedCurrency = 'PLN' | SupportedForeignCurrency;
type RoundingMode = 'HALF_UP' | 'UP' | 'DOWN';

function normalizeRoundingIncrement(roundingIncrement: number): number {
    if (!Number.isFinite(roundingIncrement) || roundingIncrement <= 0) {
        return 0.01;
    }

    return roundingIncrement;
}

function roundAmount(amount: number, roundingMode: RoundingMode, roundingIncrement: number): number {
    const increment = normalizeRoundingIncrement(roundingIncrement);
    const scaled = amount / increment;

    if (!Number.isFinite(scaled)) {
        return amount;
    }

    if (roundingMode === 'UP') {
        return Math.ceil(scaled) * increment;
    }

    if (roundingMode === 'DOWN') {
        return Math.floor(scaled) * increment;
    }

    return Math.round(scaled) * increment;
}

export function convertFromPlnWithSettings(
    amountPln: number,
    currency: SupportedCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    if (!Number.isFinite(amountPln)) {
        return null;
    }

    if (currency === 'PLN') {
        return amountPln;
    }

    const rate = rates.effectiveRates[currency] ?? rates.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = rates.settings[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;
    const rounded = roundAmount(amountPln * rate, roundingMode, roundingIncrement);

    return Math.round(rounded * 100) / 100;
}
