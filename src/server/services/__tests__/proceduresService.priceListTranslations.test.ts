import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    repoListPriceListMock,
    listProcedureTranslationsMock,
    listPriceCatalogEntryTranslationsMock,
} = vi.hoisted(() => ({
    repoListPriceListMock: vi.fn(),
    listProcedureTranslationsMock: vi.fn(),
    listPriceCatalogEntryTranslationsMock: vi.fn(),
}));

vi.mock('@/server/repositories/procedures.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/procedures.repository')>(
        '@/server/repositories/procedures.repository'
    );

    return {
        ...actual,
        listPriceList: repoListPriceListMock,
        listProcedureTranslations: listProcedureTranslationsMock,
        listPriceCatalogEntryTranslations: listPriceCatalogEntryTranslationsMock,
    };
});

import { listPriceListInService } from '@/server/services/proceduresService';

describe('listPriceListInService supplementary field translations', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('hydrates translated price includes and additional cost note into additional_fields', async () => {
        repoListPriceListMock.mockResolvedValue([
            {
                id: 501,
                procedure_id: 90,
                name: 'Blefaroplastyka',
                price: 1000,
                price_text: null,
                pricing_config: null,
                additional_fields: {
                    price_includes: 'Konsultacja',
                },
                additional_costs: [],
            },
        ]);
        listProcedureTranslationsMock.mockResolvedValue([]);
        listPriceCatalogEntryTranslationsMock.mockResolvedValue([
            {
                entity_id: 501,
                field_name: 'price_includes',
                value: 'Consultation and control visit',
            },
            {
                entity_id: 501,
                field_name: 'additional_cost_note',
                value: 'Anaesthesia billed separately',
            },
        ]);

        const rows = await listPriceListInService('en');
        const translatedEntry = rows[0] as Record<string, unknown>;
        const translatedAdditionalFields = translatedEntry.additional_fields as Record<string, string>;

        expect(translatedAdditionalFields.price_includes).toBe('Consultation and control visit');
        expect(translatedAdditionalFields.additional_cost_note).toBe('Anaesthesia billed separately');
    });
});
