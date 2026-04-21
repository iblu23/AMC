import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
    assertSchemaReadyMock,
    recordPriceAuditEntryMock,
    invalidateMock,
    upsertCategoryOptionMock,
    upsertProcedureNameOptionMock,
    listPriceManagerCategoriesMock,
    createPriceManagerCategoryMock,
    updatePriceManagerCategoryMock,
    deletePriceManagerCategoryMock,
    reorderPriceManagerCategoriesMock,
    listPriceManagerProcedureNamesMock,
    createPriceManagerProcedureNameMock,
    updatePriceManagerProcedureNameMock,
    deletePriceManagerProcedureNameMock,
    deletePriceManagerSubcategoryMock,
    reorderPriceManagerSubcategoriesMock,
    selectLimitMock,
    updateWhereMock,
    deleteWhereMock,
    selectMock,
    updateMock,
    deleteMock,
} = vi.hoisted(() => ({
    assertSchemaReadyMock: vi.fn(),
    recordPriceAuditEntryMock: vi.fn(),
    invalidateMock: vi.fn(),
    upsertCategoryOptionMock: vi.fn(),
    upsertProcedureNameOptionMock: vi.fn(),
    listPriceManagerCategoriesMock: vi.fn(),
    createPriceManagerCategoryMock: vi.fn(),
    updatePriceManagerCategoryMock: vi.fn(),
    deletePriceManagerCategoryMock: vi.fn(),
    reorderPriceManagerCategoriesMock: vi.fn(),
    listPriceManagerProcedureNamesMock: vi.fn(),
    createPriceManagerProcedureNameMock: vi.fn(),
    updatePriceManagerProcedureNameMock: vi.fn(),
    deletePriceManagerProcedureNameMock: vi.fn(),
    deletePriceManagerSubcategoryMock: vi.fn(),
    reorderPriceManagerSubcategoriesMock: vi.fn(),
    selectLimitMock: vi.fn(),
    updateWhereMock: vi.fn(),
    deleteWhereMock: vi.fn(),
    selectMock: vi.fn(() => ({
        from: vi.fn(() => ({
            where: vi.fn(() => ({
                limit: selectLimitMock,
            })),
        })),
    })),
    updateMock: vi.fn(() => ({
        set: vi.fn(() => ({
            where: updateWhereMock,
        })),
    })),
    deleteMock: vi.fn(() => ({
        where: deleteWhereMock,
    })),
}));

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
        update: updateMock,
        delete: deleteMock,
        insert: vi.fn(),
    },
}));

vi.mock('@/server/repositories/priceCatalog.repository', () => ({
    assertSchemaReady: assertSchemaReadyMock,
    upsertPriceManagerCategoryOption: upsertCategoryOptionMock,
    upsertPriceManagerProcedureNameOption: upsertProcedureNameOptionMock,
    listPriceManagerDropdownOptions: vi.fn(),
    listPriceManagerCategories: listPriceManagerCategoriesMock,
    createPriceManagerCategory: createPriceManagerCategoryMock,
    updatePriceManagerCategory: updatePriceManagerCategoryMock,
    deletePriceManagerCategory: deletePriceManagerCategoryMock,
    reorderPriceManagerCategories: reorderPriceManagerCategoriesMock,
    listPriceManagerProcedureNames: listPriceManagerProcedureNamesMock,
    createPriceManagerProcedureName: createPriceManagerProcedureNameMock,
    updatePriceManagerProcedureName: updatePriceManagerProcedureNameMock,
    deletePriceManagerProcedureName: deletePriceManagerProcedureNameMock,
    deletePriceManagerSubcategory: deletePriceManagerSubcategoryMock,
    reorderPriceManagerSubcategories: reorderPriceManagerSubcategoriesMock,
}));

vi.mock('@/server/services/priceAuditService', () => ({
    recordPriceAuditEntry: recordPriceAuditEntryMock,
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateProceduresContent: invalidateMock,
}));

import {
    PriceManagementError,
    managedCreateCategory,
    managedReorderSubcategories,
    updatePriceEntry,
} from '@/server/services/priceManagementService';

describe('priceManagementService cache invalidation', () => {
    beforeEach(() => {
        assertSchemaReadyMock.mockResolvedValue(undefined);
        recordPriceAuditEntryMock.mockResolvedValue(undefined);
        upsertCategoryOptionMock.mockResolvedValue(undefined);
        upsertProcedureNameOptionMock.mockResolvedValue(undefined);
        updateWhereMock.mockResolvedValue(undefined);
        deleteWhereMock.mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('invalidates procedures cache after a successful price update', async () => {
        selectLimitMock.mockResolvedValueOnce([
            {
                id: 101,
                procedure_id: null,
                procedure_name: null,
                name: 'Test Entry',
                price: '1200',
                price_text: '1 200 PLN',
                pricing_config: null,
                is_active: 1,
                category: 'Test',
                subcategory: null,
                short_description: null,
                description: null,
                additional_fields: null,
                additional_costs: null,
                exact_price: null,
                price_range_min: null,
                price_range_max: null,
            },
        ]);

        await updatePriceEntry(101, { price: 1300 }, 1, 'admin@example.com', '127.0.0.1');

        expect(invalidateMock).toHaveBeenCalledTimes(1);
        expect(recordPriceAuditEntryMock).toHaveBeenCalledTimes(1);
        expect(upsertProcedureNameOptionMock).toHaveBeenCalledTimes(1);
        expect(upsertProcedureNameOptionMock).toHaveBeenCalledWith({
            name: 'Test Entry',
            procedureId: null,
        });
    });

    it('does not invalidate cache when update payload results in no changes', async () => {
        selectLimitMock.mockResolvedValueOnce([
            {
                id: 202,
                procedure_id: null,
                procedure_name: null,
                name: 'Unchanged Entry',
                price: '1200',
                price_text: '1 200 PLN',
                pricing_config: null,
                is_active: 1,
                category: 'Test',
                subcategory: null,
                short_description: null,
                description: null,
                additional_fields: null,
                additional_costs: null,
                exact_price: null,
                price_range_min: null,
                price_range_max: null,
            },
        ]);

        await updatePriceEntry(202, {}, 1, 'admin@example.com', '127.0.0.1');

        expect(invalidateMock).not.toHaveBeenCalled();
        expect(recordPriceAuditEntryMock).not.toHaveBeenCalled();
        expect(upsertProcedureNameOptionMock).not.toHaveBeenCalled();
        expect(selectMock).toHaveBeenCalledTimes(1);
        expect(updateMock).not.toHaveBeenCalled();
    });
});

describe('priceManagementService managed category errors', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('maps duplicate category errors to PriceManagementError with 409', async () => {
        createPriceManagerCategoryMock.mockRejectedValueOnce(
            new Error('Category with this name already exists')
        );

        await expect(managedCreateCategory('Konsultacje')).rejects.toMatchObject({
            name: 'PriceManagementError',
            statusCode: 409,
        } satisfies Partial<PriceManagementError>);
    });

    it('maps validation errors to PriceManagementError with 400', async () => {
        createPriceManagerCategoryMock.mockRejectedValueOnce(
            new Error('Category name is required')
        );

        await expect(managedCreateCategory('   ')).rejects.toMatchObject({
            name: 'PriceManagementError',
            statusCode: 400,
        } satisfies Partial<PriceManagementError>);
    });

    it('invalidates procedures cache after subcategory reorder succeeds', async () => {
        reorderPriceManagerSubcategoriesMock.mockResolvedValueOnce([
            {
                id: 1,
                name: 'Twarz',
                slug: 'twarz',
                description: null,
                order_index: 0,
                is_visible: true,
                is_deleted: false,
                created_at: '2026-04-21T10:00:00.000Z',
                updated_at: '2026-04-21T10:00:00.000Z',
            },
        ]);

        await managedReorderSubcategories([1]);

        expect(reorderPriceManagerSubcategoriesMock).toHaveBeenCalledWith([1]);
        expect(invalidateMock).toHaveBeenCalledTimes(1);
    });
});
