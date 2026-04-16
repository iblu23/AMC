import { describe, expect, it } from 'vitest';
import { validateProcedureSeo } from '@/features/procedures/validation/seoValidation';

describe('validateProcedureSeo', () => {
    it('returns critical blockers for publish when required foundations are missing', () => {
        const report = validateProcedureSeo({
            name: '',
            slug: '',
            seoTitle: '',
            seoDescription: '',
            seoKeywords: 'lift, face, surgery',
            targetStatus: 'published',
            treatment: {
                about_procedure: 'Short content only',
                runtime_field_values: {},
            },
        });

        const blockerCodes = report.criticalBlockers.map((item) => item.code);
        expect(blockerCodes).toContain('missing_h1');
        expect(blockerCodes).toContain('missing_slug');
        expect(blockerCodes).toContain('missing_meta_title');
        expect(blockerCodes).toContain('missing_meta_description');
        expect(blockerCodes).toContain('missing_faq');
        expect(report.canPublish).toBe(false);
    });

    it('passes publish checks with complete metadata and FAQ section', () => {
        const report = validateProcedureSeo({
            name: 'Lifting Twarzy Deep Plane',
            slug: 'lifting-twarzy-deep-plane',
            seoTitle: 'Lifting twarzy deep plane w Szczecinie | Art Medical Center',
            seoDescription:
                'Lifting twarzy deep plane w Art Medical Center: przebieg, przygotowanie, rekonwalescencja i konsultacja kwalifikacyjna z zespołem chirurgicznym AMC.',
            seoKeywords: 'lifting twarzy, deep plane, chirurgia twarzy',
            targetStatus: 'published',
            treatment: {
                about_procedure: `${new Array(650).fill('pacjent').join(' ')} /zabiegi/lifting-twarzy`,
                structured_sections: [
                    {
                        id: 'faq-1',
                        key: 'faq',
                        type: 'faq',
                        title: 'FAQ',
                        faqModule: {
                            generatorInput: {
                                targetPagePath: '/zabiegi/test',
                                locale: 'pl',
                                pageTopic: 'Test',
                            },
                            items: [
                                {
                                    question: 'Czy zabieg wymaga konsultacji?',
                                    answer: 'Tak, konsultacja jest wymagana.',
                                },
                            ],
                        },
                    },
                ],
                runtime_field_values: {
                    h1: 'Lifting twarzy deep plane',
                },
            },
        });

        expect(report.criticalBlockers).toHaveLength(0);
        expect(report.canPublish).toBe(true);
        expect(report.score).toBeGreaterThanOrEqual(70);
    });
});
