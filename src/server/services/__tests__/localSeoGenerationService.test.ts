import { describe, expect, it } from 'vitest';
import {
    URL_PREFIX_BY_ENTITY,
    buildCanonicalUrl,
} from '@/server/services/localSeoGenerationService';

describe('localSeoGenerationService canonical URL generation', () => {
    it('uses the admin-local-seo canonical path segments for each entity type', () => {
        expect(URL_PREFIX_BY_ENTITY.procedure).toBe('/zabiegi');
        expect(URL_PREFIX_BY_ENTITY.staff).toBe('/zespol');
        expect(URL_PREFIX_BY_ENTITY.news).toBe('/aktualnosci');
        expect(URL_PREFIX_BY_ENTITY.patient_content).toBe('/dla-pacjentow');
    });

    it('builds entity-specific canonical paths correctly', () => {
        expect(buildCanonicalUrl('procedure', 'lifting-twarzy', 'berlin')).toBe(
            '/zabiegi/lifting-twarzy/berlin'
        );
        expect(buildCanonicalUrl('staff', 'dr-jan-kowalski', 'berlin')).toBe(
            '/zespol/dr-jan-kowalski/berlin'
        );
        expect(buildCanonicalUrl('news', 'klinika-implanty', 'berlin')).toBe(
            '/aktualnosci/klinika-implanty/berlin'
        );
        expect(buildCanonicalUrl('patient_content', 'faq-implanty', 'berlin')).toBe(
            '/dla-pacjentow/faq-implanty/berlin'
        );
    });
});
