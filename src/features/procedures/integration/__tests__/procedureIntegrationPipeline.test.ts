import { describe, expect, it } from 'vitest';
import { evaluateProcedureIntegration } from '../procedureIntegrationPipeline';
import { PROCEDURE_SEO_RULES } from '@/features/procedures/validation/seoValidation';
import {
    createDefaultProcedureFaqModule,
    normalizeProcedureFaqItems,
} from '@/features/procedures/faqModule';

const longAnswer =
    'Odpowiedz wyjasnia konsultacje, przygotowanie i rekonwalescencje w sposob ogolny, ' +
    'bez obietnic co do wyniku, z naciskiem na indywidualna ocene lekarza oraz plan dalszych krokow ' +
    'po badaniu klinicznym i rozmowie z pacjentem w klinice Art Medical Center.';

const faqModule = (() => {
    const base = createDefaultProcedureFaqModule({
        topic: 'Lifting twarzy',
        locale: 'pl',
        targetPagePath: '/pl/zabiegi/lifting-twarzy',
    });
    const items = normalizeProcedureFaqItems(
        [
            {
                question: 'Jak wyglada konsultacja przed liftingiem twarzy?',
                answer: longAnswer,
                keywords: ['konsultacja'],
                intent: 'informational' as const,
                difficultyScore: 30,
                internalLinks: ['/pl/kontakt'],
                urlSlug: 'konsultacja-lifting',
            },
        ],
        base.generatorInput
    );
    return { ...base, items };
})();

const baseValidation = {
    name: 'Lifting twarzy',
    slug: 'lifting-twarzy',
    seoTitle: 'Lifting twarzy premium Szczecin konsultacja chirurgiczna AMC',
    seoDescription:
        'Opis zabiegu liftingu twarzy z konsultacja, przygotowaniem i rekonwalescencja w klinice Art Medical Center w Szczecinie dla pacjentow lokalnych i zagranicznych.',
    seoKeywords: 'lifting, twarz, szczecin',
    targetStatus: 'draft' as const,
    treatment: {
        about_procedure: new Array(650).fill('pacjent').join(' '),
        structured_sections: [
            {
                id: 'faq-1',
                key: 'faq',
                type: 'faq',
                title: 'FAQ',
                body: 'x',
                bullets: [],
                cta: '',
                faqModule,
            },
        ],
        runtime_field_values: { h1: 'Lifting twarzy' },
    },
};

describe('evaluateProcedureIntegration', () => {
    it('marks AI as skipped when orchestration never ran', () => {
        const r = evaluateProcedureIntegration({
            correlationId: '00000000-0000-4000-8000-000000000001',
            validation: baseValidation,
            seoOverrideJustification: '',
            lastOrchestrationTopicFingerprint: null,
            currentTopicFingerprint: 'abc123',
        });
        const ai = r.modules.find((m) => m.module === 'ai');
        expect(ai?.status).toBe('skipped');
    });

    it('marks AI as ok when fingerprints match', () => {
        const r = evaluateProcedureIntegration({
            correlationId: '00000000-0000-4000-8000-000000000002',
            validation: baseValidation,
            seoOverrideJustification: '',
            lastOrchestrationTopicFingerprint: 'deadbeef',
            currentTopicFingerprint: 'deadbeef',
        });
        const ai = r.modules.find((m) => m.module === 'ai');
        expect(ai?.status).toBe('ok');
    });

    it('blocks end-to-end when orchestration is stale', () => {
        const r = evaluateProcedureIntegration({
            correlationId: '00000000-0000-4000-8000-000000000003',
            validation: baseValidation,
            seoOverrideJustification: '',
            lastOrchestrationTopicFingerprint: 'aaa',
            currentTopicFingerprint: 'bbb',
        });
        expect(r.endToEndReady).toBe(false);
    });

    it('requires override when publishing with low score', () => {
        const r = evaluateProcedureIntegration({
            correlationId: '00000000-0000-4000-8000-000000000004',
            validation: {
                ...baseValidation,
                seoTitle: 'bad',
                seoDescription: 'badbad',
                seoKeywords: '',
                targetStatus: 'published',
            },
            seoOverrideJustification: '',
            lastOrchestrationTopicFingerprint: null,
            currentTopicFingerprint: 'x',
        });
        expect(r.seoReport.score).toBeLessThan(PROCEDURE_SEO_RULES.publishMinScore);
        expect(r.publishingBlockedReasons.some((x) => x.includes(String(PROCEDURE_SEO_RULES.publishMinScore)))).toBe(
            true
        );
        expect(r.modules.find((m) => m.module === 'publishing')?.status).toBe('blocked');
    });
});
