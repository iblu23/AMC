type DbRow = Record<string, unknown>;

export interface CrudListOptions {
    where?: unknown;
    orderBy?: unknown[];
    limit?: number;
    offset?: number;
}

export function crudFactory(_table: unknown, _idColumn: unknown) {
    return {
        async list(_options: CrudListOptions = {}): Promise<DbRow[]> {
            throw new Error('crudFactory.list is not implemented for this table');
        },
        async byId(_id: number | string): Promise<DbRow | null> {
            throw new Error('crudFactory.byId is not implemented for this table');
        },
        async create(_values: DbRow): Promise<DbRow> {
            throw new Error('crudFactory.create is not implemented for this table');
        },
        async update(_id: number | string, _values: Partial<DbRow>): Promise<DbRow | null> {
            throw new Error('crudFactory.update is not implemented for this table');
        },
        async remove(_id: number | string): Promise<DbRow | null> {
            throw new Error('crudFactory.remove is not implemented for this table');
        },
        async count(_where?: unknown): Promise<number> {
            throw new Error('crudFactory.count is not implemented for this table');
        },
    };
}
