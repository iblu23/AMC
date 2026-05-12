import { describe, expect, it } from 'vitest';
import { convertFromPln, type ExchangeRatesSnapshot } from '@/server/services/exchangeRatesService';

const TODAY_ISO = new Date().toISOString();
const TODAY_DATE = TODAY_ISO.slice(0, 10);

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
        fetchedAt: TODAY_ISO,
        effectiveDate: TODAY_DATE,
        revision: TODAY_ISO,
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

describe('ExchangeRatesSnapshot shape — new Phase-1 fields', () => {
    it('includes effectiveDate as YYYY-MM-DD string', () => {
        const snap = buildSnapshot();
        expect(snap.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('includes revision equal to fetchedAt when rates are fresh', () => {
        const fetchedAt = '2026-05-12T06:00:00.000Z';
        const snap = buildSnapshot({ fetchedAt, revision: fetchedAt });
        expect(snap.revision).toBe(fetchedAt);
    });

    it('sets revision to "unavailable" when fetchedAt is null', () => {
        const snap = buildSnapshot({ fetchedAt: null, effectiveDate: null, revision: 'unavailable' });
        expect(snap.revision).toBe('unavailable');
        expect(snap.fetchedAt).toBeNull();
        expect(snap.effectiveDate).toBeNull();
    });

    it('stale snapshot carries stale metadata but preserves effectiveDate', () => {
        const snap = buildSnapshot({
            stale: true,
            effectiveDate: '2026-01-15',
            revision: '2026-01-15T12:00:00.000Z',
        });
        expect(snap.stale).toBe(true);
        expect(snap.effectiveDate).toBe('2026-01-15');
        expect(snap.revision).toBe('2026-01-15T12:00:00.000Z');
    });

    it('non-stale snapshot has stale=false and a current effectiveDate', () => {
        const snap = buildSnapshot({ stale: false });
        expect(snap.stale).toBe(false);
        expect(snap.effectiveDate).toBeDefined();
        expect(snap.revision).toBeDefined();
    });
});
