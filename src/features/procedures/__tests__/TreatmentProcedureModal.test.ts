import { describe, expect, it } from 'vitest';
import { mapTreatmentToModalState, type Treatment } from '@/features/procedures/components';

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
