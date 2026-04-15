import { describe, expect, it } from 'vitest';
import {
    buildProcedureFaqJsonLd,
    normalizeProcedureFaqItems,
    validateProcedureFaqModule,
} from '@/features/procedures/faqModule';

const generatorInput = {
    topic: 'Breast augmentation',
    locale: 'fr',
    tone: 'Calm, precise, premium, medically safe',
    seedKeywords: ['consultation', 'recovery', 'preparation'],
    existingQuestions: ['How long does recovery take?'],
    targetPagePath: '/en/procedures/breast-augmentation',
    constraints: 'Avoid guarantees and encourage consultation.',
};

describe('faqModule', () => {
    it('normalizes FAQ items and falls back locale to en', () => {
        const items = normalizeProcedureFaqItems(
            [
                {
                    question: 'How should I prepare for treatment',
                    answer: 'Preparation begins with a consultation, a review of your goals, and discussion of timing, recovery, safety, and the steps needed before any decision is made. This helps the clinician assess your individual suitability and explain what may be relevant in your situation.',
                    keywords: ['preparation'],
                    intent: 'informational',
                    difficultyScore: 30,
                    internalLinks: ['/contact'],
                    urlSlug: 'prepare-for-treatment',
                },
            ],
            generatorInput
        );

        expect(items.length).toBeGreaterThanOrEqual(3);
        expect(items[0].question.endsWith('?')).toBe(true);

        const schema = buildProcedureFaqJsonLd({
            items,
            locale: generatorInput.locale,
            targetPagePath: generatorInput.targetPagePath,
        });
        expect(schema.inLanguage).toBe('en-US');
    });

    it('returns a failing validation report for insufficient and invalid raw FAQ data', () => {
        const report = validateProcedureFaqModule({
            prompt10008: '',
            generatorInput,
            items: [
                {
                    question: 'How should I prepare for treatment?',
                    answer: 'Too short.',
                    keywords: ['preparation'],
                    intent: 'informational',
                    difficultyScore: 20,
                    internalLinks: ['https://external.example'],
                    urlSlug: '',
                },
                {
                    question: 'How should I prepare for treatment?',
                    answer: 'Also too short.',
                    keywords: ['preparation'],
                    intent: 'informational',
                    difficultyScore: 25,
                    internalLinks: [],
                    urlSlug: '',
                },
            ],
        });

        expect(report.passed).toBe(false);
        expect(report.criticalCount).toBeGreaterThan(0);
        expect(report.checks.find((check) => check.id === 'faq-count')?.passed).toBe(false);
        expect(report.checks.find((check) => check.id === 'faq-uniqueness')?.passed).toBe(false);
        expect(report.checks.find((check) => check.id === 'faq-answer-length')?.passed).toBe(false);
        expect(report.checks.find((check) => check.id === 'faq-internal-links')?.passed).toBe(
            false
        );
    });
});
