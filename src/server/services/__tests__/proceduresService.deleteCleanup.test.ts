import { describe, it, expect, vi, afterEach } from 'vitest';

const {
    findProcedureBySlugOrIdMock,
    deleteProcedureMock,
    bulkDeleteProceduresMock,
    removeProcedureNameOptionsByProcedureIdsMock,
} = vi.hoisted(() => ({
    findProcedureBySlugOrIdMock: vi.fn(),
    deleteProcedureMock: vi.fn(),
    bulkDeleteProceduresMock: vi.fn(),
    removeProcedureNameOptionsByProcedureIdsMock: vi.fn(),
}));

vi.mock('@/server/repositories/procedures.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/procedures.repository')
    >('@/server/repositories/procedures.repository');

    return {
        ...actual,
        findProcedureBySlugOrId: findProcedureBySlugOrIdMock,
        deleteProcedure: deleteProcedureMock,
        bulkDeleteProcedures: bulkDeleteProceduresMock,
    };
});

vi.mock('@/server/repositories/priceCatalog.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/priceCatalog.repository')
    >('@/server/repositories/priceCatalog.repository');

    return {
        ...actual,
        removePriceManagerProcedureNameOptionsByProcedureIds:
            removeProcedureNameOptionsByProcedureIdsMock,
        upsertPriceManagerCategoryOption: vi.fn(),
        upsertPriceManagerProcedureNameOption: vi.fn(),
    };
});

import {
    bulkDeleteProceduresInService,
    deleteProcedureInService,
} from '@/server/services/proceduresService';

describe('proceduresService delete cleanup', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('removes linked procedure-name dropdown options on single procedure delete', async () => {
        findProcedureBySlugOrIdMock.mockResolvedValue({ id: 77, name: 'Test Procedure' });
        deleteProcedureMock.mockResolvedValue(undefined);
        removeProcedureNameOptionsByProcedureIdsMock.mockResolvedValue(undefined);

        await deleteProcedureInService('77');

        expect(deleteProcedureMock).toHaveBeenCalledWith(77);
        expect(removeProcedureNameOptionsByProcedureIdsMock).toHaveBeenCalledWith([77]);
    });

    it('removes linked procedure-name dropdown options on bulk procedure delete', async () => {
        bulkDeleteProceduresMock.mockResolvedValue(undefined);
        removeProcedureNameOptionsByProcedureIdsMock.mockResolvedValue(undefined);

        await bulkDeleteProceduresInService([11, 22, 33]);

        expect(bulkDeleteProceduresMock).toHaveBeenCalledWith([11, 22, 33]);
        expect(removeProcedureNameOptionsByProcedureIdsMock).toHaveBeenCalledWith([11, 22, 33]);
    });
});
