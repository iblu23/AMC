import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
    queryMock,
    ensurePriceCatalogReadyMock,
    recordPriceAuditEntryMock,
    invalidateMock,
    upsertCategoryOptionMock,
    upsertProcedureNameOptionMock,
} = vi.hoisted(() => ({
    queryMock: vi.fn(),
    ensurePriceCatalogReadyMock: vi.fn(),
    recordPriceAuditEntryMock: vi.fn(),
    invalidateMock: vi.fn(),
    upsertCategoryOptionMock: vi.fn(),
    upsertProcedureNameOptionMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('@/server/repositories/priceCatalog.repository', () => ({
    ensurePriceCatalogReady: ensurePriceCatalogReadyMock,
    upsertPriceManagerCategoryOption: upsertCategoryOptionMock,
    upsertPriceManagerProcedureNameOption: upsertProcedureNameOptionMock,
    listPriceManagerDropdownOptions: vi.fn(),
}));

vi.mock('@/server/services/priceAuditService', () => ({
    recordPriceAuditEntry: recordPriceAuditEntryMock,
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateProceduresContent: invalidateMock,
}));

import { updatePriceEntry } from '@/server/services/priceManagementService';

describe('priceManagementService cache invalidation', () => {
    beforeEach(() => {
        ensurePriceCatalogReadyMock.mockResolvedValue(undefined);
        recordPriceAuditEntryMock.mockResolvedValue(undefined);
        upsertCategoryOptionMock.mockResolvedValue(undefined);
        upsertProcedureNameOptionMock.mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('invalidates procedures cache after a successful price update', async () => {
        queryMock
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 101,
                        name: 'Test Entry',
                        price: 1200,
                        price_text: '1 200 PLN',
                        pricing_config: null,
                        is_active: 1,
                        category: 'Test',
                    },
                ],
            })
            .mockResolvedValueOnce({ rows: [] });

        await updatePriceEntry(101, { price: 1300 }, 1, 'admin@example.com', '127.0.0.1');

        expect(invalidateMock).toHaveBeenCalledTimes(1);
        expect(recordPriceAuditEntryMock).toHaveBeenCalledTimes(1);
    });

    it('does not invalidate cache when update payload results in no changes', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    id: 202,
                    name: 'Unchanged Entry',
                    price: 1200,
                    price_text: '1 200 PLN',
                    pricing_config: null,
                    is_active: 1,
                    category: 'Test',
                },
            ],
        });

        await updatePriceEntry(202, {}, 1, 'admin@example.com', '127.0.0.1');

        expect(invalidateMock).not.toHaveBeenCalled();
        expect(recordPriceAuditEntryMock).not.toHaveBeenCalled();
        expect(queryMock).toHaveBeenCalledTimes(1);
    });
});
