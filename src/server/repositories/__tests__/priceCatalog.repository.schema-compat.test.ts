import { describe, expect, it, vi, beforeEach } from 'vitest';

const { queryMock, logErrorMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
    logErrorMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    db: {},
    query: queryMock,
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
    'price_manager_additional_cost_label_options',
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
    price_manager_additional_cost_label_options: ['id', 'name', 'order_index'],
};

describe('priceCatalog.repository schema compatibility', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.resetModules();
        queryMock.mockResolvedValue({ rows: [], rowCount: 0 });
    });

    it('validates schema using information_schema queries only', async () => {
        queryMock.mockImplementation(async (sql: string) => {
            const statement = String(sql);

            if (statement.includes('FROM information_schema.tables')) {
                return {
                    rows: REQUIRED_TABLES.map((table_name) => ({ table_name })),
                    rowCount: REQUIRED_TABLES.length,
                };
            }

            if (statement.includes('FROM information_schema.columns')) {
                const rows = Object.entries(REQUIRED_COLUMNS).flatMap(([table_name, columns]) =>
                    columns.map((column_name) => ({ table_name, column_name }))
                );
                return { rows, rowCount: rows.length };
            }

            throw new Error(`Unexpected SQL executed in schema validation test: ${statement}`);
        });

        const { assertSchemaReady } = await import('@/server/repositories/priceCatalog.repository');

        await assertSchemaReady();

        const executedSql = queryMock.mock.calls.map(([sql]) => String(sql));

        expect(
            executedSql.every((sql) => !/CREATE\s+TABLE|ALTER\s+TABLE|CREATE\s+INDEX/i.test(sql))
        ).toBe(true);
    });

    it('fails fast when required schema components are missing', async () => {
        queryMock.mockResolvedValue({ rows: [], rowCount: 0 });

        const { assertSchemaReady } = await import('@/server/repositories/priceCatalog.repository');

        await expect(assertSchemaReady()).rejects.toThrow(/Price catalog schema is not ready/);
    });
});
