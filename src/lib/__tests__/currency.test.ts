import { describe, expect, it } from 'vitest';
import {
    convertPlnAmount,
    formatCurrencyValue,
    normalizeDisplayCurrency,
    resolveCurrencyFromGeo,
} from '@/lib/currency';

describe('currency utilities', () => {
    it('normalizes supported currencies', () => {
        expect(normalizeDisplayCurrency('pln')).toBe('PLN');
        expect(normalizeDisplayCurrency('EUR')).toBe('EUR');
        expect(normalizeDisplayCurrency('usd')).toBe('USD');
        expect(normalizeDisplayCurrency('gbp')).toBe('GBP');
    });

    it('converts PLN to selected currencies when rates are available', () => {
        const rates = { PLN: 1, EUR: 0.23, USD: 0.25 };

        expect(convertPlnAmount(100, 'PLN', rates)).toBe(100);
        expect(convertPlnAmount(100, 'EUR', rates)).toBe(23);
        expect(convertPlnAmount(100, 'USD', rates)).toBe(25);
    });

    it('returns null conversion when target rate is missing', () => {
        const rates = { PLN: 1, EUR: null, USD: null };
        expect(convertPlnAmount(100, 'EUR', rates)).toBeNull();
        expect(convertPlnAmount(100, 'USD', rates)).toBeNull();
    });

    it('formats values with currency-specific locale conventions', () => {
        expect(formatCurrencyValue(1234.56, 'PLN')).toContain('zł');
        expect(formatCurrencyValue(1234.56, 'EUR')).toContain('€');
        expect(formatCurrencyValue(1234.56, 'USD')).toContain('$');
    });

    it('resolves default currency from geo signals with EUR priority', () => {
        expect(resolveCurrencyFromGeo({ region: 'PL', locale: 'pl-PL' })).toBe('PLN');
        expect(resolveCurrencyFromGeo({ region: 'US', locale: 'en-US' })).toBe('USD');
        expect(resolveCurrencyFromGeo({ region: 'DE', locale: 'de-DE' })).toBe('EUR');
        expect(resolveCurrencyFromGeo({ timeZone: 'Europe/Paris', locale: 'en-GB' })).toBe('EUR');
        expect(resolveCurrencyFromGeo({ locale: 'en-GB' })).toBe('EUR');
    });
});
