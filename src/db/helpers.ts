import { db } from './drizzle';
import { SQL, eq, and, desc, asc, inArray } from 'drizzle-orm';
import * as schema from './schema';
import { contentTranslations } from './schema';

type TransactionClient = Parameters<typeof db.transaction>[0] extends (
    tx: infer TTx,
    ...args: unknown[]
) => unknown
    ? TTx
    : never;

/**
 * Type-safe query builder helpers
 */

// Generic pagination helper
export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginationResult<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export async function paginate<T>(
    query: Promise<T[]>,
    countQuery: Promise<number>,
    params: PaginationParams
): Promise<PaginationResult<T>> {
    const page = params.page || 1;
    const limit = params.limit || 10;

    const [data, total] = await Promise.all([query, countQuery]);

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

/**
 * Translation helpers for multilingual content
 */

export interface TranslationRow {
    entity_id: number;
    field_name: string;
    value: string | null;
}

export async function applyTranslations<T extends { id: number }>(
    rows: T[],
    entityType: string,
    lang: string | null | undefined
): Promise<T[]> {
    if (!lang || lang === 'pl' || rows.length === 0) {
        return rows;
    }

    const ids = rows.map((r) => r.id);
    const translations = await db
        .select({
            entity_id: contentTranslations.entityId,
            field_name: contentTranslations.fieldName,
            value: contentTranslations.value,
        })
        .from(contentTranslations)
        .where(
            and(
                eq(contentTranslations.entityType, entityType),
                eq(contentTranslations.lang, lang),
                inArray(contentTranslations.entityId, ids)
            )
        );

    const tMap = new Map<number, Map<string, string>>();
    for (const t of translations) {
        if (!tMap.has(t.entity_id)) {
            tMap.set(t.entity_id, new Map());
        }
        if (t.value) {
            tMap.get(t.entity_id)!.set(t.field_name, t.value);
        }
    }

    return rows.map((row) => {
        const fields = tMap.get(row.id);
        if (!fields) return row;

        const translated: Record<string, unknown> = { ...row };
        for (const [field, value] of fields) {
            translated[field] = value;
        }
        return translated as T;
    });
}

/**
 * Slug generation helper
 */
export function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

/**
 * Boolean conversion helper (for form data compatibility)
 */
export function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

/**
 * Number parsing helper
 */
export function parseNumber(value: unknown): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number(value);
    return 0;
}

/**
 * Route ID parsing helper (handles both numeric IDs and slugs)
 */
export function parseRouteId(value: string): number | null {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? null : parsed;
}

/**
 * Booking reference generator
 */
export function generateBookingReference(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `BK-${timestamp}-${random}`.toUpperCase();
}

/**
 * SQL fragment builders for common patterns
 */

export function buildWhereClause(conditions: (SQL | undefined)[]): SQL | undefined {
    const validConditions = conditions.filter((c): c is SQL => c !== undefined);
    return validConditions.length > 0 ? and(...validConditions) : undefined;
}

export function buildOrderBy(
    sortBy: string,
    sortOrder: 'asc' | 'desc',
    columnMap: Record<string, SQL>
): SQL | undefined {
    const column = columnMap[sortBy];
    if (!column) return undefined;
    return sortOrder === 'asc' ? asc(column) : desc(column);
}

/**
 * Transaction helper with automatic rollback on error
 */
export async function transaction<T>(callback: (tx: TransactionClient) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
        return callback(tx);
    });
}

/**
 * Batch operations helper
 */
export async function batchInsert<T extends keyof typeof schema>(
    table: (typeof schema)[T],
    values: Record<string, unknown>[]
): Promise<void> {
    if (values.length === 0) return;

    // Drizzle automatically batches inserts efficiently
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.insert(table as any).values(values);
}

/**
 * Upsert helper (insert or update on conflict)
 */
export async function upsert<T extends keyof typeof schema>(
    table: (typeof schema)[T],
    values: Record<string, unknown>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    conflictTarget: any,
    updateSet: Record<string, unknown>
): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableAsAny = table as any;
    await db
        .insert(tableAsAny)
        .values(values)
        .onConflictDoUpdate({
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            target: conflictTarget as any,
            set: updateSet,
        });
}

/**
 * Soft delete helper (sets is_active = 0 instead of DELETE)
 */
export async function softDelete<T extends keyof typeof schema>(
    table: (typeof schema)[T],
    id: number
): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableAsAny = table as any;
    await db
        .update(tableAsAny)
        .set({ is_active: 0, updated_at: new Date() })
        .where(eq(tableAsAny.id, id));
}
