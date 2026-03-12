type SupportedForeignCurrency = 'EUR' | 'USD';

type FixedRateSettings = {
    marginBps: number;
    roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
    roundingIncrement: number;
};

export type FixedExchangeRatesSnapshot = {
    baseCurrency: 'PLN';
    rates: {
        PLN: number;
        EUR: number;
        USD: number;
    };
    effectiveRates: {
        PLN: number;
        EUR: number;
        USD: number;
    };
    settings: Record<SupportedForeignCurrency, FixedRateSettings>;
    fetchedAt: string;
    source: string;
    stale: boolean;
};

export const HARDCODED_EXCHANGE_RATES = {
    EUR: 0.25,
    USD: 0.2,
} as const;

const FIXED_RATE_SETTINGS: Record<SupportedForeignCurrency, FixedRateSettings> = {
    EUR: {
        marginBps: 0,
        roundingMode: 'HALF_UP',
        roundingIncrement: 0.01,
    },
    USD: {
        marginBps: 0,
        roundingMode: 'HALF_UP',
        roundingIncrement: 0.01,
    },
};

export function getFixedExchangeRatesSnapshot(): FixedExchangeRatesSnapshot {
    return {
        baseCurrency: 'PLN',
        rates: {
            PLN: 1,
            EUR: HARDCODED_EXCHANGE_RATES.EUR,
            USD: HARDCODED_EXCHANGE_RATES.USD,
        },
        effectiveRates: {
            PLN: 1,
            EUR: HARDCODED_EXCHANGE_RATES.EUR,
            USD: HARDCODED_EXCHANGE_RATES.USD,
        },
        settings: FIXED_RATE_SETTINGS,
        fetchedAt: '2026-03-12T00:00:00.000Z',
        source: 'hardcoded-admin-price-list',
        stale: false,
    };
}
