import { describe, expect, it, vi } from 'vitest';
import { convertFromPln, getCurrentExchangeRates } from '@/server/services/exchangeRatesService';

// Mock the fixed exchange rates
vi.mock('@/lib/fixedExchangeRates', () => ({
    getFixedExchangeRatesSnapshot: () => ({
        baseCurrency: 'PLN' as const,
        rates: { PLN: 1, EUR: 0.25, USD: 0.2 },
        effectiveRates: { PLN: 1, EUR: 0.25, USD: 0.2 },
        settings: {
            EUR: { marginBps: 0, roundingMode: 'HALF_UP' as const, roundingIncrement: 0.01 },
            USD: { marginBps: 0, roundingMode: 'HALF_UP' as const, roundingIncrement: 0.01 },
        },
        fetchedAt: new Date().toISOString(),
        source: 'hardcoded-admin-price-list',
        stale: false,
    }),
}));

describe('exchangeRatesService', () => {
    describe('getCurrentExchangeRates', () => {
        it('returns fixed exchange rates snapshot', async () => {
            const rates = await getCurrentExchangeRates();

            expect(rates.baseCurrency).toBe('PLN');
            expect(rates.rates.EUR).toBe(0.25);
            expect(rates.rates.USD).toBe(0.2);
            expect(rates.source).toBe('hardcoded-admin-price-list');
            expect(rates.stale).toBe(false);
        });
    });

    describe('convertFromPln', () => {
        it('returns PLN amount unchanged for PLN target', async () => {
            const result = convertFromPln(123.45, 'PLN', await getCurrentExchangeRates());
            expect(result).toBe(123.45);
        });

        it('converts EUR correctly with fixed rate', async () => {
            const result = convertFromPln(100, 'EUR', await getCurrentExchangeRates());
            expect(result).toBe(25); // 100 * 0.25 = 25
        });

        it('converts USD correctly with fixed rate', async () => {
            const result = convertFromPln(100, 'USD', await getCurrentExchangeRates());
            expect(result).toBe(20); // 100 * 0.2 = 20
        });

        it('applies rounding with HALF_UP mode', async () => {
            // 123.45 * 0.25 = 30.8625 -> rounds to 30.86
            const result = convertFromPln(123.45, 'EUR', await getCurrentExchangeRates());
            expect(result).toBe(30.86);
        });
    });
});
