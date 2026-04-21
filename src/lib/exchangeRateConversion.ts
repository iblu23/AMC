export type ExchangeRateRoundingMode = 'HALF_UP' | 'UP' | 'DOWN';

export interface ExchangeRateSettings {
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
}

export interface ExchangeRatesForConversion {
    rates: Record<string, number | null>;
    effectiveRates?: Record<string, number | null>;
    settings?: Record<string, ExchangeRateSettings | undefined>;
}

function normalizeRoundingIncrement(roundingIncrement: number): number {
    if (!Number.isFinite(roundingIncrement) || roundingIncrement <= 0) {
        return 0.01;
    }

    return roundingIncrement;
}

export function roundAmount(
    amount: number,
    roundingMode: ExchangeRateRoundingMode,
    roundingIncrement: number
): number {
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
    currency: string,
    ratesSnapshot: ExchangeRatesForConversion
): number | null {
    if (currency === 'PLN') return amountPln;

    const rate = ratesSnapshot.effectiveRates?.[currency] ?? ratesSnapshot.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = ratesSnapshot.settings?.[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;
    const rounded = roundAmount(amountPln * rate, roundingMode, roundingIncrement);
    return Math.round(rounded * 100) / 100;
}
