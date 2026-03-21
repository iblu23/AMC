import { db } from '@/db/drizzle';
import { and, asc, eq, inArray, type SQL } from 'drizzle-orm';
import type { AnyPgColumn, AnyPgTable } from 'drizzle-orm/pg-core';

interface ReorderContext {
    scopeWhere?: SQL<unknown>;
}

export function reorderableEntity(
    table: AnyPgTable,
    idColumn: AnyPgColumn,
    orderColumn: AnyPgColumn
) {
    function normalizeIds(ids: number[]): number[] {
        const normalized = ids
            .map((id) => Number.parseInt(String(id), 10))
            .filter((id) => Number.isInteger(id) && id > 0);

        if (normalized.length !== ids.length) {
            throw new Error('ids must contain only positive integers');
        }

        if (new Set(normalized).size !== normalized.length) {
            throw new Error('ids must be unique');
        }

        return normalized;
    }

    async function listOrdered(context: ReorderContext = {}) {
        const statement = db
            .select()
            .from(table as never)
            .$dynamic();

        if (context.scopeWhere) {
            statement.where(context.scopeWhere);
        }

        return statement.orderBy(asc(orderColumn));
    }

    async function reorder(ids: number[], context: ReorderContext = {}): Promise<void> {
        const normalized = normalizeIds(ids);

        await db.transaction(async (tx) => {
            for (const [index, id] of normalized.entries()) {
                const where = context.scopeWhere
                    ? and(eq(idColumn, id), context.scopeWhere)
                    : eq(idColumn, id);

                await tx
                    .update(table as never)
                    .set({ [orderColumn.name]: index } as never)
                    .where(where);
            }
        });
    }

    async function ensureSameScope(ids: number[], context: ReorderContext = {}): Promise<boolean> {
        const normalized = normalizeIds(ids);

        const statement = db
            .select({ id: idColumn })
            .from(table as never)
            .where(
                context.scopeWhere
                    ? and(inArray(idColumn, normalized), context.scopeWhere)
                    : inArray(idColumn, normalized)
            );

        const rows = await statement;
        return rows.length === normalized.length;
    }

    return {
        listOrdered,
        reorder,
        ensureSameScope,
    };
}
