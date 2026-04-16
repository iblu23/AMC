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
                                    answer: 'Tak, konsultacja kwalifikacyjna jest wymagana przed każdym zabiegiem chirurgicznym w Art Medical Center. Podczas wizyty lekarz oceni stan zdrowia pacjenta, omówi oczekiwania i możliwości, przedstawi plan leczenia oraz szczegółowo wyjaśni przebieg zabiegu i przygotowanie do operacji. Konsultacja obejmuje także omówienie okresu rekonwalescencji, zaleceń pooperacyjnych, harmonogramu wizyt kontrolnych oraz indywidualnych przeciwwskazań i potencjalnych ryzyk związanych z zabiegiem liftingu twarzy deep plane.',
                                    urlSlug: 'czy-zabieg-wymaga-konsultacji',
                                    internalLinks: ['/zabiegi/lifting-twarzy-deep-plane'],
                                    keywords: ['konsultacja', 'kwalifikacja'],
                                    intent: 'informational' as const,
                                    difficultyScore: 1,
                                },
                                {
                                    question: 'Jak długo trwa rekonwalescencja?',
                                    answer: 'Okres rekonwalescencji jest indywidualny i zależy od zakresu zabiegu. Zwykle pacjenci wracają do normalnej aktywności po kilku tygodniach od operacji. Szczegółowy plan rekonwalescencji, w tym zalecenia dotyczące odpoczynku, pielęgnacji rany, unikania wysiłku fizycznego i wizyt kontrolnych, jest omawiany podczas konsultacji kwalifikacyjnej z chirurgiem prowadzącym. Każdy pacjent otrzymuje indywidualnie dostosowany harmonogram wizyt kontrolnych uwzględniający specyfikę zabiegu.',
                                    urlSlug: 'jak-dlugo-trwa-rekonwalescencja',
                                    internalLinks: ['/zabiegi/lifting-twarzy-deep-plane'],
                                    keywords: ['rekonwalescencja', 'powrót do zdrowia'],
                                    intent: 'informational' as const,
                                    difficultyScore: 2,
                                },
                                {
                                    question: 'Czy zabieg jest bezpieczny?',
                                    answer: 'Zabieg jest wykonywany przez doświadczony zespół chirurgiczny z zachowaniem najwyższych standardów bezpieczeństwa klinicznego w Art Medical Center. Klinika stosuje nowoczesne techniki operacyjne i zaplecze medyczne spełniające rygorystyczne normy sanitarne i medyczne. Każdy pacjent przechodzi dokładną kwalifikację obejmującą badania i wywiad medyczny, co pozwala zminimalizować ryzyko powikłań i zapewnić optymalne warunki leczenia oraz bezpieczeństwo podczas całego procesu operacyjnego.',
                                    urlSlug: 'czy-zabieg-jest-bezpieczny',
                                    internalLinks: ['/zabiegi/lifting-twarzy-deep-plane'],
                                    keywords: ['bezpieczeństwo', 'standardy'],
                                    intent: 'informational' as const,
                                    difficultyScore: 1,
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
