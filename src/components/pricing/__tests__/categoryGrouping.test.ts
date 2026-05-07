import { describe, expect, it } from 'vitest';

import { groupProceduresBySubcategory } from '../categoryGrouping';
import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';

function createProcedure(
    id: number,
    name: string,
    subcategory: string | null,
    subcategoryCanonical: string | null = subcategory
): UnifiedProcedureRow {
    return {
        id,
        slug: `${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        subcategory,
        subcategoryCanonical,
        shortDescription: null,
        description: null,
        additionalFields: null,
        additionalCosts: null,
        durationMinutes: null,
        exactPrice: null,
        priceRangeMin: null,
        priceRangeMax: null,
        displayPrice: '0 PLN',
        displayPricePln: 0,
        doctorPrices: [],
        raw: {
            id,
            slug: `${name.toLowerCase().replace(/\s+/g, '-')}`,
            name,
            subcategory,
            subcategoryCanonical,
            shortDescription: null,
            description: null,
            additionalFields: null,
            additionalCosts: null,
            durationMinutes: null,
            exactPrice: null,
            priceRangeMin: null,
            priceRangeMax: null,
            price: '0 PLN',
            pricePln: 0,
            currency: 'PLN',
        },
        duplicateCount: 1,
    };
}

describe('groupProceduresBySubcategory', () => {
    it('preserves backend insertion order for concrete subcategories', () => {
        const groups = groupProceduresBySubcategory(
            [
                createProcedure(1, 'Consultation', 'Konsultacje'),
                createProcedure(2, 'Blepharoplasty', 'Twarz'),
                createProcedure(3, 'Follow-up', 'Konsultacje'),
            ],
            'Other procedures',
            'pl-PL'
        );

        expect(groups.map((group) => group.label)).toEqual(['Konsultacje', 'Twarz']);
        expect(groups[0]?.procedures.map((procedure) => procedure.id)).toEqual([1, 3]);
    });

    it('always keeps fallback uncategorized group last', () => {
        const groups = groupProceduresBySubcategory(
            [
                createProcedure(1, 'Consultation', null),
                createProcedure(2, 'Blepharoplasty', 'Twarz'),
                createProcedure(3, 'Liposuction', ''),
            ],
            'Other procedures',
            'pl-PL'
        );

        expect(groups.map((group) => group.label)).toEqual(['Twarz', 'Other procedures']);
        expect(groups[1]?.procedures.map((procedure) => procedure.id)).toEqual([1, 3]);
    });

    it('keeps mixed translated and canonical subcategory rows in one canonical group', () => {
        const groups = groupProceduresBySubcategory(
            [
                createProcedure(1, 'Upper eyelid correction', 'Eyelids', 'POWIEKI'),
                createProcedure(2, 'Lower eyelid correction', 'POWIEKI', 'POWIEKI'),
            ],
            'Other procedures',
            'en-US',
            (procedure, fallbackLabel) => {
                if (procedure.subcategoryCanonical === 'POWIEKI') {
                    return 'Eyelids';
                }

                return fallbackLabel;
            }
        );

        expect(groups).toHaveLength(1);
        expect(groups[0]?.label).toBe('Eyelids');
        expect(groups[0]?.procedures.map((procedure) => procedure.id)).toEqual([1, 2]);
    });
});
