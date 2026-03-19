import { describe, expect, it } from 'vitest';
import { convertFromPln, type ExchangeRatesSnapshot } from '@/server/services/exchangeRatesService';

function buildSnapshot(
    overrides?: Omit<Partial<ExchangeRatesSnapshot>, 'settings'> & {
        settings?: Record<
            string,
            {
                marginBps: number;
                roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
                roundingIncrement: number;
            }
        >;
    }
): ExchangeRatesSnapshot {
    const { settings: settingsOverrides, ...restOverrides } = overrides ?? {};

    const defaultSettings: Record<
        string,
        { marginBps: number; roundingMode: 'HALF_UP' | 'UP' | 'DOWN'; roundingIncrement: number }
    > = {
        EUR: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        USD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        GBP: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        CHF: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        CZK: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        SEK: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        NOK: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        DKK: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        JPY: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        CAD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        AUD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
    };

    return {
        baseCurrency: 'PLN',
        rates: { PLN: 1, EUR: 0.25, USD: 0.2 },
        effectiveRates: { PLN: 1, EUR: 0.25, USD: 0.2 },
        settings: {
            ...defaultSettings,
            ...(settingsOverrides ?? {}),
        },
        fetchedAt: new Date().toISOString(),
        source: 'test',
        stale: false,
        ...restOverrides,
    };
}

describe('exchangeRatesService convertFromPln', () => {
    it('returns PLN amount unchanged for PLN target', () => {
        const snapshot = buildSnapshot();
        expect(convertFromPln(123.45, 'PLN', snapshot)).toBe(123.45);
    });

    it('applies effective rate and rounding settings for foreign currency', () => {
        const snapshot = buildSnapshot({
            effectiveRates: { PLN: 1, EUR: 0.2531, USD: 0.2 },
            settings: {
                EUR: { marginBps: 120, roundingMode: 'UP', roundingIncrement: 0.05 },
                USD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
            },
        });

        expect(convertFromPln(100, 'EUR', snapshot)).toBe(25.35);
    });

    it('returns null when target rate is missing', () => {
        const snapshot = buildSnapshot({
            effectiveRates: { PLN: 1, EUR: null, USD: 0.2 },
            rates: { PLN: 1, EUR: null, USD: 0.2 },
        });

        expect(convertFromPln(100, 'EUR', snapshot)).toBeNull();
    });
});
