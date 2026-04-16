import type { Treatment } from '@/features/procedures/components/TreatmentProcedureModal';

export const mockTreatments: Treatment[] = [
    {
        id: 'tx-hydrating-infusion',
        name: {
            pl: 'Infuzja rewitalizująca',
            en: 'Revitalizing infusion',
            de: 'Revitalisierende Infusion',
        },
        summary: {
            pl: 'Terapia wspierająca nawilżenie i komfort skóry przy zachowaniu naturalnego efektu.',
            en: 'Supportive therapy for skin hydration and comfort while preserving a natural look.',
            de: 'Unterstuetzende Therapie fuer Feuchtigkeit und Hautkomfort bei natuerlichem Ergebnis.',
        },
        indications: [
            {
                pl: 'Przesuszona i matowa skora',
                en: 'Dry and dull skin',
                de: 'Trockene und fahle Haut',
            },
            {
                pl: 'Spadek elastycznosci',
                en: 'Reduced elasticity',
                de: 'Verminderte Elastizitaet',
            },
        ],
        dosage: {
            pl: '1 sesja co 4-6 tygodni',
            en: '1 session every 4-6 weeks',
            de: '1 Sitzung alle 4-6 Wochen',
        },
        administrationRoute: {
            pl: 'Mikroiniekcje srodskorne',
            en: 'Intradermal microinjections',
            de: 'Intradermale Mikroinjektionen',
        },
        duration: {
            pl: '45 minut',
            en: '45 minutes',
            de: '45 Minuten',
        },
        contraindications: [
            {
                pl: 'Aktywna infekcja skory',
                en: 'Active skin infection',
                de: 'Aktive Hautinfektion',
            },
            {
                pl: 'Ciaza i karmienie piersia',
                en: 'Pregnancy and breastfeeding',
                de: 'Schwangerschaft und Stillzeit',
            },
        ],
        sideEffects: [
            {
                pl: 'Przejsciowe zaczerwienienie',
                en: 'Temporary redness',
                de: 'Voruebergehende Roetung',
            },
            {
                pl: 'Delikatna tkliwosc punktowa',
                en: 'Mild tenderness at injection points',
                de: 'Leichte Druckempfindlichkeit an Injektionsstellen',
            },
        ],
        notes: {
            pl: 'Plan terapii jest indywidualnie dopasowywany po konsultacji.',
            en: 'The therapy plan is individually tailored after consultation.',
            de: 'Der Therapieplan wird nach der Beratung individuell angepasst.',
        },
        media: [
            {
                id: 'tx-hydrating-infusion-media-1',
                type: 'image',
                url: '/images/procedures/general.webp',
                alt: {
                    pl: 'Ilustracja zabiegu infuzyjnego',
                    en: 'Infusion treatment illustration',
                    de: 'Illustration der Infusionsbehandlung',
                },
                caption: {
                    pl: 'Widok gabinetu zabiegowego.',
                    en: 'View of the treatment room.',
                    de: 'Ansicht des Behandlungsraums.',
                },
            },
        ],
    },
];
