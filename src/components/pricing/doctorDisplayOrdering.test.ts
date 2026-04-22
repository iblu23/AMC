import { describe, expect, it } from 'vitest';
import type { DoctorPrice } from '@/lib/pricing/unifiedProcedureGrouping';
import { dedupeDoctorsForDisplay, sortDoctorsForDisplay } from './doctorDisplayOrdering';

function createDoctorPrice(overrides: Partial<DoctorPrice>): DoctorPrice {
    return {
        staffId: 1,
        staffName: 'Dr A',
        formattedPrice: '10 000 PLN',
        pricePln: 10000,
        priceRangeMinPln: 10000,
        priceRangeMaxPln: 10000,
        priceRangeMin: 10000,
        priceRangeMax: 10000,
        currency: 'PLN',
        description: null,
        showFromIndicator: false,
        ...overrides,
    };
}

describe('doctorDisplayOrdering', () => {
    it('deduplicates the same doctor and keeps the lowest priced entry', () => {
        const doctorPrices: DoctorPrice[] = [
            createDoctorPrice({
                staffId: 7,
                staffName: 'dr n. med. Maciej Karaczun',
                formattedPrice: '20 000 PLN',
                pricePln: 20000,
                priceRangeMinPln: 20000,
                priceRangeMaxPln: 20000,
                priceRangeMin: 20000,
                priceRangeMax: 20000,
            }),
            createDoctorPrice({
                staffId: 7,
                staffName: 'dr n. med. Maciej Karaczun',
                formattedPrice: '10 000 PLN',
                pricePln: 10000,
                priceRangeMinPln: 10000,
                priceRangeMaxPln: 10000,
                priceRangeMin: 10000,
                priceRangeMax: 10000,
            }),
            createDoctorPrice({
                staffId: 8,
                staffName: 'Dr B',
                formattedPrice: '12 000 PLN',
                pricePln: 12000,
                priceRangeMinPln: 12000,
                priceRangeMaxPln: 12000,
                priceRangeMin: 12000,
                priceRangeMax: 12000,
            }),
        ];

        const deduped = sortDoctorsForDisplay(dedupeDoctorsForDisplay(doctorPrices));

        expect(deduped).toHaveLength(2);
        expect(deduped[0]).toMatchObject({
            staffId: 7,
            staffName: 'dr n. med. Maciej Karaczun',
            pricePln: 10000,
            formattedPrice: '10 000 PLN',
        });
        expect(deduped[1]).toMatchObject({
            staffId: 8,
            staffName: 'Dr B',
        });
    });
});
