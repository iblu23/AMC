import { describe, expect, it, vi, beforeEach } from 'vitest';

const { selectMock, fromMock, whereMock, logErrorMock } = vi.hoisted(() => ({
    selectMock: vi.fn(),
    fromMock: vi.fn(),
    whereMock: vi.fn(),
    logErrorMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
    },
}));

vi.mock('@/lib/logger', () => ({
    log: {
        error: logErrorMock,
        warn: vi.fn(),
        info: vi.fn(),
        debug: vi.fn(),
    },
}));

const REQUIRED_TABLES = [
    'price_catalog_entries',
    'price_catalog_additional_fields',
    'price_catalog_additional_costs',
    'price_catalog_doctor_overrides',
    'price_manager_category_options',
    'price_manager_procedure_name_options',
] as const;

const REQUIRED_COLUMNS: Record<(typeof REQUIRED_TABLES)[number], string[]> = {
    price_catalog_entries: [
        'id',
        'procedure_id',
        'name',
        'slug',
        'category',
        'is_active',
        'is_archived',
        'display_order',
    ],
    price_catalog_additional_fields: ['id', 'price_catalog_entry_id', 'field_key', 'field_value'],
    price_catalog_additional_costs: [
        'id',
        'price_catalog_entry_id',
        'label',
        'amount',
        'amount_mode',
    ],
    price_catalog_doctor_overrides: ['id', 'price_catalog_entry_id', 'staff_id', 'price'],
    price_manager_category_options: ['id', 'name', 'order_index'],
    price_manager_procedure_name_options: ['id', 'name', 'procedure_id'],
};

const OPTIONAL_TABLES = ['price_manager_additional_cost_label_options'] as const;

const OPTIONAL_COLUMNS: Record<(typeof OPTIONAL_TABLES)[number], string[]> = {
    price_manager_additional_cost_label_options: ['id', 'name', 'order_index'],
};

describe('priceCatalog.repository schema compatibility', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.resetModules();
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ where: whereMock });
    });

    it('validates schema using information_schema queries only', async () => {
        whereMock
            .mockResolvedValueOnce(
                [...REQUIRED_TABLES, ...OPTIONAL_TABLES].map((table_name) => ({ table_name }))
            )
            .mockResolvedValueOnce(
                [...Object.entries(REQUIRED_COLUMNS), ...Object.entries(OPTIONAL_COLUMNS)].flatMap(
                    ([table_name, columns]) =>
                        columns.map((column_name) => ({ table_name, column_name }))
                )
            );

        const { assertSchemaReady } = await import('@/server/repositories/priceCatalog.repository');

        await assertSchemaReady();
        expect(selectMock).toHaveBeenCalledTimes(2);
        expect(fromMock).toHaveBeenCalledTimes(2);
        expect(whereMock).toHaveBeenCalledTimes(2);
    });

    it('fails fast when required schema components are missing', async () => {
        whereMock.mockResolvedValue([]);

        const { assertSchemaReady } = await import('@/server/repositories/priceCatalog.repository');

        await expect(assertSchemaReady()).rejects.toThrow(/Price catalog schema is not ready/);
    });

    it('does not fail readiness when only the additional cost label options table is absent', async () => {
        whereMock
            .mockResolvedValueOnce(REQUIRED_TABLES.map((table_name) => ({ table_name })))
            .mockResolvedValueOnce(
                Object.entries(REQUIRED_COLUMNS).flatMap(([table_name, columns]) =>
                    columns.map((column_name) => ({ table_name, column_name }))
                )
            );

        const { assertSchemaReady } = await import('@/server/repositories/priceCatalog.repository');

        await expect(assertSchemaReady()).resolves.toBeUndefined();
    });
});
