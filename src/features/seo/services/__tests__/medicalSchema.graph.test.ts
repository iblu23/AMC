import { describe, expect, it } from 'vitest';
import { combineSchemas } from '@/lib/medicalSchema';

describe('combineSchemas', () => {
    it('flattens nested graphs and strips duplicate contexts', () => {
        const combined = combineSchemas([
            {
                '@context': 'https://schema.org',
                '@type': 'MedicalClinic',
                name: 'Art Medical Center',
            },
            {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@context': 'https://schema.org',
                        '@type': 'FAQPage',
                        name: 'FAQ',
                    },
                ],
            },
        ]);

        expect(combined['@context']).toBe('https://schema.org');
        expect(Array.isArray(combined['@graph'])).toBe(true);

        const graph = combined['@graph'] as Array<Record<string, unknown>>;
        expect(graph).toHaveLength(2);
        expect(graph[0]).not.toHaveProperty('@context');
        expect(graph[1]).not.toHaveProperty('@context');
        expect(graph[0]?.['@type']).toBe('MedicalClinic');
        expect(graph[1]?.['@type']).toBe('FAQPage');
    });
});
