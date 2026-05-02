import { describe, expect, it } from 'vitest';
import {
    getProcedureModalContentVisibility,
    mapTreatmentToModalState,
    type Treatment,
} from '@/features/procedures/components';

describe('mapTreatmentToModalState', () => {
    it('maps treatment content and falls back by locale: current -> pl -> en', () => {
        const treatment: Treatment = {
            id: 'treatment-1',
            name: {
                pl: 'Nazwa PL',
                en: 'Name EN',
            },
            summary: {
                en: 'Summary EN',
            },
            indications: [
                {
                    de: 'Hinweis DE',
                    en: 'Indication EN',
                },
                {
                    pl: 'Wskazanie PL 2',
                },
            ],
            dosage: {
                pl: 'Dawkowanie PL',
            },
            administrationRoute: {
                en: 'Route EN',
            },
            duration: {
                pl: '30 minut',
            },
            contraindications: [
                {
                    en: 'Contra EN',
                },
            ],
            sideEffects: [
                {
                    pl: 'Skutek uboczny PL',
                },
            ],
            notes: {
                en: 'Note EN',
            },
            media: [
                {
                    id: 'media-1',
                    type: 'image',
                    url: '/images/procedures/general.webp',
                    alt: {
                        pl: 'Alt PL',
                    },
                    caption: {
                        en: 'Caption EN',
                    },
                },
            ],
        };

        const state = mapTreatmentToModalState(treatment, 'de', 'trigger-1');

        expect(state.selectedTreatmentId).toBe('treatment-1');
        expect(state.triggerId).toBe('trigger-1');

        // name: no DE -> PL
        expect(state.content.name).toBe('Nazwa PL');
        // summary: no DE/PL -> EN
        expect(state.content.summary).toBe('Summary EN');
        // indications[0]: DE exists
        expect(state.content.indications[0]).toBe('Hinweis DE');
        // indications[1]: no DE -> PL
        expect(state.content.indications[1]).toBe('Wskazanie PL 2');

        expect(state.content.dosage).toBe('Dawkowanie PL');
        expect(state.content.administrationRoute).toBe('Route EN');
        expect(state.content.duration).toBe('30 minut');
        expect(state.content.contraindications).toEqual(['Contra EN']);
        expect(state.content.sideEffects).toEqual(['Skutek uboczny PL']);
        expect(state.content.notes).toBe('Note EN');

        expect(state.content.media[0]).toMatchObject({
            id: 'media-1',
            alt: 'Alt PL',
            caption: 'Caption EN',
        });
    });
});

describe('getProcedureModalContentVisibility', () => {
    const legacyTreatment: Treatment = {
        id: 'legacy-procedure',
        name: 'Legacy procedure',
        summary: 'Legacy short description',
        indications: ['Legacy requirement'],
        dosage: '',
        administrationRoute: '',
        duration: '',
        contraindications: [],
        sideEffects: ['Legacy adverse event'],
        notes: 'Legacy detailed description',
    };

    it('hides every legacy content block when structured sections are present', () => {
        const state = mapTreatmentToModalState(
            {
                ...legacyTreatment,
                structuredSections: [
                    {
                        id: 'section-about',
                        type: 'about',
                        title: 'O zabiegu',
                        summary: '',
                        body: 'Modern structured body',
                        bullets: [],
                        cta: '',
                        order: 0,
                        isCollapsed: false,
                        media: [],
                    },
                ],
            },
            'pl',
            'trigger-modern'
        );

        const visibility = getProcedureModalContentVisibility(state.content, false, true);

        expect(visibility).toMatchObject({
            showHeaderSummary: false,
            showOverviewSummary: false,
            showLegacyIndicationsColumn: false,
            showOverviewSection: false,
            showStructuredSections: true,
            showLegacySafetySection: false,
            showLegacyNotesArticle: false,
            showAdditionalDetailsSection: false,
            showLoadingSkeleton: false,
        });
    });

    it('shows a loading skeleton instead of optimistic legacy copy while details load', () => {
        const state = mapTreatmentToModalState(legacyTreatment, 'pl', 'trigger-loading');

        const visibility = getProcedureModalContentVisibility(state.content, true, true);

        expect(visibility).toMatchObject({
            showHeaderSummary: false,
            showOverviewSection: false,
            showStructuredSections: false,
            showLegacySafetySection: false,
            showLegacyNotesArticle: false,
            showLoadingSkeleton: true,
        });
    });

    it('keeps legacy content as a fallback only when no structured sections exist', () => {
        const state = mapTreatmentToModalState(legacyTreatment, 'pl', 'trigger-legacy');

        const visibility = getProcedureModalContentVisibility(state.content, false, true);

        expect(visibility).toMatchObject({
            showHeaderSummary: true,
            showOverviewSummary: true,
            showLegacyIndicationsColumn: true,
            showOverviewSection: true,
            showStructuredSections: false,
            showLegacySafetySection: true,
            showLegacyNotesArticle: true,
            showAdditionalDetailsSection: true,
            showLoadingSkeleton: false,
        });
    });
});
