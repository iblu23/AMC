import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    findProcedureBySlugMock,
    createProcedureMock,
    findProcedureByIdMock,
    upsertPriceManagerCategoryOptionMock,
    upsertPriceManagerProcedureNameOptionMock,
    resolveCategoryIdMock,
    syncProcedureToTriangleMock,
    logWarnMock,
} = vi.hoisted(() => ({
    findProcedureBySlugMock: vi.fn(),
    createProcedureMock: vi.fn(),
    findProcedureByIdMock: vi.fn(),
    upsertPriceManagerCategoryOptionMock: vi.fn(),
    upsertPriceManagerProcedureNameOptionMock: vi.fn(),
    resolveCategoryIdMock: vi.fn(),
    syncProcedureToTriangleMock: vi.fn(),
    logWarnMock: vi.fn(),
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
    };
});

vi.mock('@/server/repositories/priceCatalog.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/priceCatalog.repository')
    >('@/server/repositories/priceCatalog.repository');

    return {
        ...actual,
        upsertPriceManagerCategoryOption: upsertPriceManagerCategoryOptionMock,
        upsertPriceManagerProcedureNameOption: upsertPriceManagerProcedureNameOptionMock,
    };
});

vi.mock('@/server/services/triangleSyncService', async () => {
    const actual = await vi.importActual<typeof import('@/server/services/triangleSyncService')>(
        '@/server/services/triangleSyncService'
    );

    return {
        ...actual,
        resolveCategoryId: resolveCategoryIdMock,
        syncProcedureToTriangle: syncProcedureToTriangleMock,
    };
});

vi.mock('@/lib/logger', () => ({
    log: {
        error: vi.fn(),
        info: vi.fn(),
        debug: vi.fn(),
        warn: logWarnMock,
    },
}));

import { createProcedureInService } from '@/server/services/proceduresService';

describe('createProcedureInService price-catalog schema fallback', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('does not fail procedure creation when price-catalog schema is not ready', async () => {
        findProcedureBySlugMock.mockResolvedValue(null);
        createProcedureMock.mockResolvedValue(501);
        findProcedureByIdMock.mockResolvedValue({
            id: 501,
            name: 'Test Procedure',
            slug: 'test-procedure',
        });
        upsertPriceManagerCategoryOptionMock.mockRejectedValue(
            new Error(
                'Price catalog schema is not ready. Missing required tables: price_catalog_entries'
            )
        );
        upsertPriceManagerProcedureNameOptionMock.mockResolvedValue(undefined);
        resolveCategoryIdMock.mockResolvedValue(null);
        syncProcedureToTriangleMock.mockResolvedValue(undefined);

        const result = await createProcedureInService(
            {
                name: 'Test Procedure',
                slug: 'test-procedure',
                category: 'Chirurgia Ogólna',
            },
            null
        );

        expect(result).toMatchObject({ id: 501, name: 'Test Procedure' });
        expect(createProcedureMock).toHaveBeenCalledTimes(1);
        expect(logWarnMock).toHaveBeenCalledWith(
            'Skipping price-manager option sync due to schema not ready',
            expect.objectContaining({
                route: 'procedures.service',
                procedureId: 501,
            })
        );
    });
});
