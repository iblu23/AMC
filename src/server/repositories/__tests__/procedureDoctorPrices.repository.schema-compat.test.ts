import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    db: {},
    query: queryMock,
}));

describe('procedureDoctorPrices.repository schema compatibility', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.resetModules();
    });

    it('validates only doctor-pricing schema requirements', async () => {
        queryMock.mockImplementation(async (sql: string) => {
            const statement = String(sql);

            if (statement.includes('FROM information_schema.tables')) {
                return {
                    rows: [
                        { table_name: 'staff' },
                        { table_name: 'procedures' },
                        { table_name: 'price_catalog_entries' },
                        { table_name: 'price_catalog_doctor_overrides' },
                        { table_name: 'price_catalog_entry_staff' },
                    ],
                    rowCount: 5,
                };
            }

            if (statement.includes('FROM information_schema.columns')) {
                const rows = [
                    ['staff', 'id'],
                    ['staff', 'name'],
                    ['staff', 'title'],
                    ['staff', 'specialization'],
                    ['staff', 'image_url'],
                    ['staff', 'is_active'],
                    ['staff', 'is_doctor'],
                    ['staff', 'order_index'],
                    ['staff', 'created_at'],
                    ['staff', 'updated_at'],
                    ['procedures', 'id'],
                    ['procedures', 'name'],
                    ['procedures', 'slug'],
                    ['procedures', 'category'],
                    ['price_catalog_entries', 'id'],
                    ['price_catalog_entries', 'procedure_id'],
                    ['price_catalog_entries', 'name'],
                    ['price_catalog_entries', 'slug'],
                    ['price_catalog_entries', 'category'],
                    ['price_catalog_entries', 'is_archived'],
                    ['price_catalog_entries', 'price'],
                    ['price_catalog_entries', 'price_text'],
                    ['price_catalog_entries', 'pricing_config'],
                    ['price_catalog_doctor_overrides', 'id'],
                    ['price_catalog_doctor_overrides', 'price_catalog_entry_id'],
                    ['price_catalog_doctor_overrides', 'procedure_id'],
                    ['price_catalog_doctor_overrides', 'staff_id'],
                    ['price_catalog_doctor_overrides', 'price'],
                    ['price_catalog_doctor_overrides', 'price_text'],
                    ['price_catalog_doctor_overrides', 'pricing_config'],
                    ['price_catalog_entry_staff', 'price_catalog_entry_id'],
                    ['price_catalog_entry_staff', 'staff_id'],
                ].map(([table_name, column_name]) => ({ table_name, column_name }));

                return { rows, rowCount: rows.length };
            }

            throw new Error(`Unexpected SQL executed in schema validation test: ${statement}`);
        });

        const { assertProcedureDoctorPricingSchemaReady } =
            await import('@/server/repositories/procedureDoctorPrices.repository');

        await expect(assertProcedureDoctorPricingSchemaReady()).resolves.toBeUndefined();

        const firstCallParams = queryMock.mock.calls[0]?.[1] as unknown[] | undefined;
        const tableNames = (firstCallParams?.[0] as string[]) ?? [];

        expect(tableNames).toContain('price_catalog_doctor_overrides');
        expect(tableNames).not.toContain('price_manager_category_options');
        expect(tableNames).not.toContain('price_manager_procedure_name_options');
        expect(tableNames).not.toContain('price_manager_additional_cost_label_options');
    });

    it('fails fast when required procedure-doctor pricing schema is missing', async () => {
        queryMock.mockResolvedValue({ rows: [], rowCount: 0 });

        const { assertProcedureDoctorPricingSchemaReady } =
            await import('@/server/repositories/procedureDoctorPrices.repository');

        await expect(assertProcedureDoctorPricingSchemaReady()).rejects.toThrow(
            /Procedure doctor pricing schema is not ready/
        );
    });
});
