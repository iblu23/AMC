import { describe, expect, it } from 'vitest';

import {
    normalizeManagedTaxonomyLabels,
    resolveManagedTaxonomyLabel,
    toTaxonomyTranslationKey,
} from './taxonomyTranslation';

describe('toTaxonomyTranslationKey', () => {
    it('normalizes Polish taxonomy labels to stable translation keys', () => {
        expect(toTaxonomyTranslationKey('GINEKOLOGIA ESTETYCZNA / INTYMNA')).toBe(
            'ginekologia_estetyczna_intymna'
        );
        expect(toTaxonomyTranslationKey('MIĘŚNIAKI I ZMIANY')).toBe('miesniaki_i_zmiany');
    });

    it('removes punctuation and preserves known botox-style labels', () => {
        expect(toTaxonomyTranslationKey('TOKSYNA BOTULINOWA (BOTOX)')).toBe(
            'toksyna_botulinowa_botox'
        );
    });

    it('normalizes managed locale labels by trimming and dropping empty values', () => {
        expect(
            normalizeManagedTaxonomyLabels({
                pl: ' Mezoterapia igłowa ',
                en: ' ',
                de: undefined,
            })
        ).toEqual({ pl: 'Mezoterapia igłowa' });
    });

    it('prefers the requested locale and falls back to other managed labels', () => {
        expect(
            resolveManagedTaxonomyLabel(
                { pl: 'Mezoterapia igłowa', en: 'Needle mesotherapy' },
                'en',
                'Fallback'
            )
        ).toBe('Needle mesotherapy');

        expect(resolveManagedTaxonomyLabel({ pl: 'Mezoterapia igłowa' }, 'de', 'Fallback')).toBe(
            'Fallback'
        );
    });
});
