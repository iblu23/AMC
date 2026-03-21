import { describe, expect, it, vi, beforeEach } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    db: {},
    query: queryMock,
}));

describe('priceCatalog.repository schema compatibility', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.resetModules();
        queryMock.mockResolvedValue({ rows: [], rowCount: 0 });
    });

    it('runs legacy compatibility SQL for price manager option tables', async () => {
        const { ensurePriceCatalogReady } =
            await import('@/server/repositories/priceCatalog.repository');

        await ensurePriceCatalogReady();

        const executedSql = queryMock.mock.calls.map(([sql]) => String(sql));

        expect(
            executedSql.some((sql) => sql.includes('ALTER TABLE price_manager_category_options'))
        ).toBe(true);
        expect(
            executedSql.some((sql) =>
                sql.includes('ALTER TABLE price_manager_procedure_name_options')
            )
        ).toBe(true);
        expect(
            executedSql.some(
                (sql) =>
                    sql.includes('DELETE FROM price_manager_category_options') &&
                    sql.includes('WHERE name IS NULL OR LENGTH(TRIM(name)) = 0')
            )
        ).toBe(true);
        expect(
            executedSql.some(
                (sql) =>
                    sql.includes('PARTITION BY LOWER(name), COALESCE(procedure_id, 0)') &&
                    sql.includes('DELETE FROM price_manager_procedure_name_options')
            )
        ).toBe(true);
    });
});
