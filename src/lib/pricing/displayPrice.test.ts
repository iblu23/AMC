import { describe, expect, it } from 'vitest';
import { formatPriceRangeLabel, resolvePrimaryDisplayPrice } from './displayPrice';
import { formatCurrencyValue } from '@/lib/currency';

describe('displayPrice helpers', () => {
    const expectedRange = `${formatCurrencyValue(1200, 'PLN')} – ${formatCurrencyValue(1800, 'PLN')}`;

    it('returns range label when both range bounds are present', () => {
        expect(formatPriceRangeLabel({ min: 1200, max: 1800, currency: 'PLN' })).toBe(
            expectedRange
        );
    });

    it('normalizes reversed range bounds', () => {
        expect(formatPriceRangeLabel({ min: 1800, max: 1200, currency: 'PLN' })).toBe(
            expectedRange
        );
    });

    it('uses range label as primary display price', () => {
        const result = resolvePrimaryDisplayPrice({
            displayPrice: 'od 1 200,00 zł',
            priceRangeMin: 1200,
            priceRangeMax: 1800,
            currency: 'PLN',
        });

        expect(result.rangeDisplayPrice).toBe(expectedRange);
        expect(result.primaryDisplayPrice).toBe(expectedRange);
    });

    it('falls back to displayPrice when range bounds are missing', () => {
        const result = resolvePrimaryDisplayPrice({
            displayPrice: 'od 1 200,00 zł',
            priceRangeMin: 1200,
            priceRangeMax: null,
            currency: 'PLN',
        });

        expect(result.rangeDisplayPrice).toBeNull();
        expect(result.primaryDisplayPrice).toBe('od 1 200,00 zł');
    });
});
