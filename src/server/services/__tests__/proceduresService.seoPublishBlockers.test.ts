import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    findProcedureBySlugMock,
    createProcedureMock,
    findProcedureByIdMock,
    upsertProcedureTreatmentMock,
    listProceduresMock,
} = vi.hoisted(() => ({
    findProcedureBySlugMock: vi.fn(),
    createProcedureMock: vi.fn(),
    findProcedureByIdMock: vi.fn(),
    upsertProcedureTreatmentMock: vi.fn(),
    listProceduresMock: vi.fn(),
}));

vi.mock('@/server/repositories/procedures.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/procedures.repository')
    >('@/server/repositories/procedures.repository');

    return {
        ...actual,
        findProcedureBySlug: findProcedureBySlugMock,
        createProcedure: createProcedureMock,
        findProcedureById: findProcedureByIdMock,
        upsertProcedureTreatment: upsertProcedureTreatmentMock,
        listProcedures: listProceduresMock,
    };
});

vi.mock('@/server/repositories/priceCatalog.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/priceCatalog.repository')
    >('@/server/repositories/priceCatalog.repository');

    return {
        ...actual,
        upsertPriceManagerCategoryOption: vi.fn(),
        upsertPriceManagerProcedureNameOption: vi.fn(),
    };
});

vi.mock('@/server/services/triangleSyncService', async () => ({
    resolveCategoryId: vi.fn().mockResolvedValue(null),
    syncProcedureToTriangle: vi.fn().mockResolvedValue(undefined),
}));

import { createProcedureInService } from '@/server/services/proceduresService';

describe('createProcedureInService SEO publish blockers', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('blocks publishing when FAQ is missing', async () => {
        findProcedureBySlugMock.mockResolvedValue(null);
        listProceduresMock.mockResolvedValue([]);
        createProcedureMock.mockResolvedValue(321);
        findProcedureByIdMock.mockResolvedValue({
            id: 321,
            name: 'Lifting twarzy',
            slug: 'lifting-twarzy',
        });

        await expect(
            createProcedureInService(
                {
                    name: 'Lifting twarzy',
                    seo_title: 'Lifting twarzy premium Szczecin konsultacja chirurgiczna AMC',
                    seo_description:
                        'Opis zabiegu liftingu twarzy z konsultacja, przygotowaniem i rekonwalescencja w klinice Art Medical Center w Szczecinie dla pacjentow lokalnych i zagranicznych.',
                    treatment: {
                        editorial_status: 'published',
                        about_procedure: new Array(650).fill('pacjent').join(' '),
                        rich_content_blocks: [],
                        runtime_field_values: {
                            h1: 'Lifting twarzy',
                        },
                    },
                },
                null
            )
        ).rejects.toMatchObject({
            statusCode: 400,
            message: 'Publish blocked by critical SEO requirements',
        });

        expect(upsertProcedureTreatmentMock).not.toHaveBeenCalled();
    });
});
