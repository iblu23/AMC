import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    findProcedureBySlugOrIdMock,
    listAssignedStaffForProcedureMock,
    listStepsForProcedureMock,
    getProcedureTreatmentByProcedureIdMock,
    listProcedureFieldTranslationsMock,
    listStepTranslationsMock,
} = vi.hoisted(() => ({
    findProcedureBySlugOrIdMock: vi.fn(),
    listAssignedStaffForProcedureMock: vi.fn(),
    listStepsForProcedureMock: vi.fn(),
    getProcedureTreatmentByProcedureIdMock: vi.fn(),
    listProcedureFieldTranslationsMock: vi.fn(),
    listStepTranslationsMock: vi.fn(),
}));

vi.mock('@/server/repositories/procedures.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/procedures.repository')
    >('@/server/repositories/procedures.repository');

    return {
        ...actual,
        findProcedureBySlugOrId: findProcedureBySlugOrIdMock,
        listAssignedStaffForProcedure: listAssignedStaffForProcedureMock,
        listStepsForProcedure: listStepsForProcedureMock,
        getProcedureTreatmentByProcedureId: getProcedureTreatmentByProcedureIdMock,
        listProcedureFieldTranslations: listProcedureFieldTranslationsMock,
        listStepTranslations: listStepTranslationsMock,
    };
});

import { getProcedureInService } from '@/server/services/proceduresService';

const PROCEDURE_ROW = {
    id: 42,
    name: 'Implanty twarzy',
    slug: 'implanty-twarzy',
    description: 'Polski opis skrócony',
    detailed_description: '',
    requirements: '',
    preparations: '',
    contraindications: '',
    adverse_events: '',
    price: 0,
    price_text: null,
    pricing_config: null,
    image_url: null,
    duration_minutes: 60,
    is_active: 1,
    assigned_staff_ids: '',
    staff_ids: '[]',
};

const PL_STRUCTURED_SECTIONS = [
    {
        id: 'sec-overview',
        type: 'about',
        order: 0,
        key: 'overview',
        title: 'O zabiegu',
        body: 'Polskie wprowadzenie do zabiegu.',
        summary: '',
        bullets: [],
        media: [],
    },
    {
        id: 'sec-effects',
        type: 'effects',
        order: 1,
        key: 'effects',
        title: 'Efekty',
        body: 'Polski opis efektów.',
        summary: '',
        bullets: [],
        media: [],
    },
];

const PL_TREATMENT = {
    procedureId: 42,
    locale: 'pl',
    duration: '60 min',
    objective: null,
    scope: null,
    aboutProcedure: 'Polski opis o zabiegu',
    indications: 'Polskie wskazania',
    effects: 'Polskie efekty',
    procedureCourse: null,
    consultationAndQualification: null,
    preparationForProcedure: null,
    convalescence: null,
    contraindications: null,
    possibleComplications: null,
    prerequisites: null,
    workflowInputs: null,
    workflowOutputs: null,
    workflowSteps: null,
    workflowRoles: null,
    workflowResponsibilities: null,
    workflowApprovals: null,
    workflowDependencies: null,
    workflowAttachments: null,
    customFieldDefinitions: null,
    runtimeFieldSchema: null,
    runtimeFieldValues: { structured_sections: PL_STRUCTURED_SECTIONS },
    workflowVersion: 1,
    richContentBlocks: null,
    editorialStatus: 'published',
    editorialNotes: null,
    contentTags: null,
    contentCategories: null,
    relatedTreatments: null,
    scheduledPublishAt: null,
    publishedAt: null,
    unpublishedAt: null,
};

describe('getProcedureInService — localized structured sections fallback', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('falls back to PL structured_sections and applies sec__* translations for EN locale', async () => {
        findProcedureBySlugOrIdMock.mockResolvedValue(PROCEDURE_ROW);
        listAssignedStaffForProcedureMock.mockResolvedValue([]);
        listStepsForProcedureMock.mockResolvedValue([]);
        // No EN row in procedure_treatments — PL row exists with structured_sections.
        getProcedureTreatmentByProcedureIdMock.mockImplementation(
            (_procedureId: number, locale: string) =>
                locale === 'pl' ? Promise.resolve(PL_TREATMENT) : Promise.resolve(null)
        );
        listProcedureFieldTranslationsMock.mockResolvedValue([
            { field_name: 'description', value: 'English short description' },
            { field_name: 'sec__overview__title', value: 'About the procedure' },
            { field_name: 'sec__overview__body', value: 'English overview body.' },
            { field_name: 'sec__effects__title', value: 'Effects' },
            { field_name: 'sec__effects__body', value: 'English effects body.' },
        ]);
        listStepTranslationsMock.mockResolvedValue([]);

        const result = (await getProcedureInService('implanty-twarzy', 'en')) as unknown as Record<
            string,
            unknown
        > & {
            description: string;
            treatment?: { locale?: string; structured_sections?: Array<Record<string, unknown>> };
        };

        expect(result.description).toBe('English short description');
        expect(result.treatment).toBeDefined();
        expect(result.treatment?.locale).toBe('en');
        const sections = result.treatment?.structured_sections ?? [];
        expect(sections).toHaveLength(2);
        expect(sections[0]).toMatchObject({
            id: 'sec-overview',
            type: 'about',
            title: 'About the procedure',
            body: 'English overview body.',
        });
        expect(sections[1]).toMatchObject({
            id: 'sec-effects',
            type: 'effects',
            title: 'Effects',
            body: 'English effects body.',
        });
    });

    it('returns PL structured sections untouched for PL requests', async () => {
        findProcedureBySlugOrIdMock.mockResolvedValue(PROCEDURE_ROW);
        listAssignedStaffForProcedureMock.mockResolvedValue([]);
        listStepsForProcedureMock.mockResolvedValue([]);
        getProcedureTreatmentByProcedureIdMock.mockResolvedValue(PL_TREATMENT);

        const result = (await getProcedureInService('implanty-twarzy', 'pl')) as Record<
            string,
            unknown
        > & {
            treatment?: { locale?: string; structured_sections?: Array<Record<string, unknown>> };
        };

        expect(result.treatment?.locale).toBe('pl');
        expect(result.treatment?.structured_sections).toHaveLength(2);
        expect(result.treatment?.structured_sections?.[0]).toMatchObject({
            title: 'O zabiegu',
            body: 'Polskie wprowadzenie do zabiegu.',
        });
        // PL path must not consult listProcedureFieldTranslations.
        expect(listProcedureFieldTranslationsMock).not.toHaveBeenCalled();
    });

    it('does not call PL fallback if EN treatment row already has structured_sections', async () => {
        findProcedureBySlugOrIdMock.mockResolvedValue(PROCEDURE_ROW);
        listAssignedStaffForProcedureMock.mockResolvedValue([]);
        listStepsForProcedureMock.mockResolvedValue([]);
        const enTreatment = {
            ...PL_TREATMENT,
            locale: 'en',
            runtimeFieldValues: {
                structured_sections: [
                    {
                        id: 'sec-overview',
                        type: 'about',
                        order: 0,
                        key: 'overview',
                        title: 'About the procedure (EN row)',
                        body: 'EN row body.',
                        summary: '',
                        bullets: [],
                        media: [],
                    },
                ],
            },
        };
        getProcedureTreatmentByProcedureIdMock.mockImplementation(
            (_procedureId: number, locale: string) =>
                locale === 'en' ? Promise.resolve(enTreatment) : Promise.resolve(PL_TREATMENT)
        );
        listProcedureFieldTranslationsMock.mockResolvedValue([]);
        listStepTranslationsMock.mockResolvedValue([]);

        await getProcedureInService('implanty-twarzy', 'en');

        // Only the EN row should be fetched — PL fallback is unnecessary.
        const localesQueried = getProcedureTreatmentByProcedureIdMock.mock.calls.map(
            (call) => call[1]
        );
        expect(localesQueried).toEqual(['en']);
    });
});
