import { describe, expect, it } from 'vitest';
import type { PriceItem, PricingDoctor } from '@/services/api';
import { groupDuplicateProcedures } from './unifiedProcedureGrouping';

const doctors: PricingDoctor[] = [
    { id: 1, name: 'Dr A' },
    { id: 2, name: 'Dr B' },
];

function createItem(overrides: Partial<PriceItem>): PriceItem {
    return {
        id: 1,
        slug: null,
        name: 'Test Procedure',
        subcategory: null,
        shortDescription: null,
        description: null,
        additionalFields: null,
        additionalCosts: null,
        durationMinutes: 60,
        exactPrice: null,
        priceRangeMin: null,
        priceRangeMax: null,
        price: '1000 PLN',
        pricePln: 1000,
        currency: 'PLN',
        ...overrides,
    };
}

describe('groupDuplicateProcedures', () => {
    it('groups duplicated procedures by slug and merges doctor prices', () => {
        const items: PriceItem[] = [
            createItem({
                id: 101,
                slug: 'lip-lift',
                name: 'Lip Lift',
                availablePrices: [
                    {
                        description: null,
                        price: '1000 PLN',
                        pricePln: 1000,
                        currency: 'PLN',
                        staffNames: ['Dr A'],
                    },
                ],
            }),
            createItem({
                id: 102,
                slug: 'lip-lift',
                name: 'Lip Lift',
                availablePrices: [
                    {
                        description: null,
                        price: '1200 PLN',
                        pricePln: 1200,
                        currency: 'PLN',
                        staffNames: ['Dr B'],
                    },
                ],
            }),
        ];

        const grouped = groupDuplicateProcedures(items, doctors);

        expect(grouped).toHaveLength(1);
        expect(grouped[0].duplicateCount).toBe(2);
        expect(grouped[0].doctorPrices).toHaveLength(2);
        expect(grouped[0].doctorPrices[0].staffName).toBe('Dr A');
        expect(grouped[0].doctorPrices[1].staffName).toBe('Dr B');
        expect(grouped[0].displayPricePln).toBe(1000);
    });

    it('groups duplicates without slug by normalized name', () => {
        const items: PriceItem[] = [
            createItem({
                id: 201,
                slug: null,
                name: 'Botox Face',
                availablePrices: [
                    {
                        description: null,
                        price: '900 PLN',
                        pricePln: 900,
                        currency: 'PLN',
                        staffNames: ['Dr A'],
                    },
                ],
            }),
            createItem({
                id: 202,
                slug: null,
                name: '  botox   face ',
                availablePrices: [
                    {
                        description: null,
                        price: '950 PLN',
                        pricePln: 950,
                        currency: 'PLN',
                        staffNames: ['Dr B'],
                    },
                ],
            }),
        ];

        const grouped = groupDuplicateProcedures(items, doctors);

        expect(grouped).toHaveLength(1);
        expect(grouped[0].duplicateCount).toBe(2);
    });

    it('preserves multiple exact additional costs across duplicates', () => {
        const items: PriceItem[] = [
            createItem({
                id: 301,
                slug: 'blepharoplasty',
                name: 'Blepharoplasty',
                additionalCosts: [
                    {
                        label: 'Znieczulenie',
                        amountPln: 600,
                        amount: 600,
                        amountMode: 'exact',
                        formattedAmount: '600 PLN',
                        currency: 'PLN',
                    },
                ],
            }),
            createItem({
                id: 302,
                slug: 'blepharoplasty',
                name: 'Blepharoplasty',
                additionalCosts: [
                    {
                        label: 'Hospitalizacja',
                        amountPln: 1200,
                        amount: 1200,
                        amountMode: 'exact',
                        formattedAmount: '1200 PLN',
                        currency: 'PLN',
                    },
                ],
            }),
        ];

        const grouped = groupDuplicateProcedures(items, doctors);

        expect(grouped).toHaveLength(1);
        expect(grouped[0].additionalCosts).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ label: 'Znieczulenie', amountPln: 600 }),
                expect.objectContaining({ label: 'Hospitalizacja', amountPln: 1200 }),
            ])
        );
        expect(grouped[0].additionalCosts).toHaveLength(2);
    });

    it('keeps physician price range values when available in payload', () => {
        const items: PriceItem[] = [
            createItem({
                id: 401,
                slug: 'rhino-consult',
                name: 'Rhinoplasty consultation',
                availablePrices: [
                    {
                        description: null,
                        price: '1000 PLN – 1400 PLN',
                        pricePln: 1000,
                        priceRangeMinPln: 1000,
                        priceRangeMaxPln: 1400,
                        currency: 'PLN',
                        staffNames: ['Dr A'],
                    },
                ],
            }),
        ];

        const grouped = groupDuplicateProcedures(items, doctors);

        expect(grouped).toHaveLength(1);
        expect(grouped[0].doctorPrices).toHaveLength(1);
        expect(grouped[0].doctorPrices[0]).toMatchObject({
            staffName: 'Dr A',
            formattedPrice: '1000 PLN – 1400 PLN',
            priceRangeMinPln: 1000,
            priceRangeMaxPln: 1400,
        });
    });
});
