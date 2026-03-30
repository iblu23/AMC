import { describe, expect, it } from 'vitest';
import type { ProcedurePricingConfig } from '@/domains/procedures/types/pricing';
import { calculateProcedurePricing } from '@/domains/procedures/services/pricing';

function buildConfig(): ProcedurePricingConfig {
    return {
        version: 1,
        baseCurrency: 'PLN',
        displayMode: 'exact',
        groups: [
            {
                id: 'base-group',
                key: 'base-group',
                label: { pl: 'Cena bazowa' },
                selectionMode: 'multiple',
                components: [
                    {
                        id: 'base',
                        key: 'base',
                        type: 'base',
                        label: { pl: 'Zabieg' },
                        amountPln: 100,
                        chargeType: 'included',
                        recurrence: 'one_time',
                        defaultSelected: true,
                        required: true,
                    },
                    {
                        id: 'addon-pack',
                        key: 'addon-pack',
                        type: 'addon',
                        label: { pl: 'Pakiet opieki' },
                        amountPln: 60,
                        chargeType: 'additional',
                        recurrence: 'per_unit',
                        defaultSelected: false,
                        required: false,
                        quantity: { default: 1, min: 0, max: 20, step: 1 },
                        tiers: [
                            {
                                id: 'tier-1',
                                minQuantity: 1,
                                maxQuantity: 2,
                                unitAmountPln: 60,
                            },
                            {
                                id: 'tier-2',
                                minQuantity: 3,
                                unitAmountPln: 45,
                            },
                        ],
                    },
                ],
            },
        ],
        advanced: {
            promotions: [
                {
                    id: 'promo10',
                    label: { pl: 'Promocja 10%' },
                    discountType: 'percentage',
                    value: 10,
                    appliesTo: 'grand_total',
                    stackable: true,
                },
            ],
            dynamicRules: [
                {
                    id: 'weekday-upcharge',
                    label: { pl: 'Dni robocze +5%' },
                    ruleType: 'weekday',
                    adjustmentType: 'percentage',
                    value: 5,
                    applyOn: 'additional',
                },
            ],
            tax: {
                enabled: true,
                rate: 23,
                mode: 'exclusive',
                label: 'VAT',
            },
            cost: {
                baseCostPln: 120,
                overheadCostPln: 30,
            },
        },
    };
}

describe('calculateProcedurePricing advanced options', () => {
    it('applies tiered pricing, promotion discount, tax, and margin', () => {
        const result = calculateProcedurePricing({
            config: buildConfig(),
            locale: 'pl',
            pricingDate: '2026-03-09', // Monday
            selections: {
                'addon-pack': { selected: true, quantity: 3 },
            },
        });

        expect(result.totals.includedPln).toBe(100);
        expect(result.totals.additionalPln).toBe(135);
        expect(result.totals.dynamicAdjustmentsPln).toBe(6.75);
        expect(result.totals.discountsPln).toBeCloseTo(24.18, 2);
        expect(result.totals.netTotalPln).toBeCloseTo(217.57, 2);
        expect(result.totals.taxAmountPln).toBeCloseTo(50.04, 2);
        expect(result.totals.grossTotalPln).toBeCloseTo(267.61, 2);
        expect(result.totals.costTotalPln).toBe(150);
        expect(result.totals.marginAmountPln).toBeCloseTo(67.57, 2);
        expect(result.totals.marginPercent).toBeCloseTo(31.06, 2);
        expect(result.summary.hasPromotions).toBe(true);
    });

    it('skips weekday dynamic rule on weekend', () => {
        const result = calculateProcedurePricing({
            config: buildConfig(),
            locale: 'pl',
            pricingDate: '2026-03-08', // Sunday
            selections: {
                'addon-pack': { selected: true, quantity: 3 },
            },
        });

        expect(result.totals.dynamicAdjustmentsPln).toBe(0);
        expect(result.totals.netTotalPln).toBeLessThan(217.57);
    });
});
