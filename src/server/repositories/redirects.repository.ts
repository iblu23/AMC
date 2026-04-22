/**
 * Redirects Repository
 *
 * Comprehensive URL redirect management with hit tracking.
 * Maps redirect types to HTTP status codes:
 * - permanent → 301 (Moved Permanently)
 * - temporary → 302 (Found)
 * - permanent_repost → 308 (Permanent Redirect, preserves method)
 */

import { eq, and, desc, sql, count, gte, lte, isNull, or } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { redirects, redirectTypeEnum } from '@/db/schema';
import { query } from '@/db/query';

export type RedirectType = (typeof redirectTypeEnum.enumValues)[number];

export interface Redirect {
    id: number;
    sourcePath: string;
    destinationPath: string;
    type: RedirectType;
    isActive: number;
    hitCount: number;
    lastHitAt: Date | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateRedirectInput {
    sourcePath: string;
    destinationPath: string;
    type?: RedirectType;
    isActive?: number;
    notes?: string;
}

export interface UpdateRedirectInput {
    sourcePath?: string;
    destinationPath?: string;
    type?: RedirectType;
    isActive?: number;
    notes?: string;
}

export interface RedirectFilters {
    isActive?: number;
    type?: RedirectType;
    search?: string;
    hasHits?: boolean;
    unusedSinceDays?: number;
}

export interface PaginationOptions {
    page: number;
    limit: number;
}

export interface PaginatedRedirects {
    data: Redirect[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

// HTTP status code mapping
export function getRedirectStatusCode(type: RedirectType): number {
    switch (type) {
        case 'permanent':
            return 301;
        case 'temporary':
            return 302;
        case 'permanent_repost':
            return 308;
        default:
            return 301;
    }
}

// Normalize path (remove trailing slash, ensure leading slash)
export function normalizePath(path: string): string {
    let normalized = path.trim();
    if (!normalized.startsWith('/')) {
        normalized = '/' + normalized;
    }
    // Remove trailing slash except for root
    if (normalized.length > 1 && normalized.endsWith('/')) {
        normalized = normalized.slice(0, -1);
    }
    // Remove query strings and hashes for storage
    normalized = normalized.split('?')[0].split('#')[0];
    return normalized.toLowerCase();
}

/**
 * Find active redirect by source path (exact match).
 * Also increments hit count and updates lastHitAt.
 */
export async function findActiveRedirect(sourcePath: string): Promise<Redirect | null> {
    const normalizedPath = normalizePath(sourcePath);

    const rows = await db
        .select()
        .from(redirects)
        .where(and(eq(redirects.sourcePath, normalizedPath), eq(redirects.isActive, 1)))
        .limit(1);

    if (!rows[0]) {
        return null;
    }

    // Increment hit count asynchronously (fire-and-forget, don't block response)
    recordRedirectHit(rows[0].id).catch(() => {
        // Silently fail - tracking is not critical
    });

    return rows[0];
}

/**
 * Record a redirect hit (increment counter, update timestamp).
 */
async function recordRedirectHit(id: number): Promise<void> {
    await db
        .update(redirects)
        .set({
            hitCount: sql`${redirects.hitCount} + 1`,
            lastHitAt: new Date(),
        })
        .where(eq(redirects.id, id));
}

/**
 * Get all active redirects (for middleware caching).
 */
export async function getAllActiveRedirects(): Promise<Redirect[]> {
    return db
        .select()
        .from(redirects)
        .where(eq(redirects.isActive, 1))
        .orderBy(redirects.sourcePath);
}

/**
 * Get paginated list of redirects with optional filters.
 */
export async function getRedirects(
    filters: RedirectFilters = {},
    pagination: PaginationOptions = { page: 1, limit: 50 }
): Promise<PaginatedRedirects> {
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions = [];

    if (filters.isActive !== undefined) {
        conditions.push(eq(redirects.isActive, filters.isActive));
    }

    if (filters.type) {
        conditions.push(eq(redirects.type, filters.type));
    }

    if (filters.search) {
        const searchTerm = `%${filters.search.toLowerCase()}%`;
        conditions.push(
            or(
                sql`LOWER(${redirects.sourcePath}) LIKE ${searchTerm}`,
                sql`LOWER(${redirects.destinationPath}) LIKE ${searchTerm}`,
                sql`LOWER(${redirects.notes}) LIKE ${searchTerm}`
            )
        );
    }

    if (filters.hasHits !== undefined) {
        if (filters.hasHits) {
            conditions.push(gte(redirects.hitCount, 1));
        } else {
            conditions.push(eq(redirects.hitCount, 0));
        }
    }

    if (filters.unusedSinceDays !== undefined && filters.unusedSinceDays > 0) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - filters.unusedSinceDays);
        conditions.push(or(isNull(redirects.lastHitAt), lte(redirects.lastHitAt, cutoffDate)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const [{ total }] = await db
        .select({ total: count() })
        .from(redirects)
        .where(whereClause ?? sql`TRUE`);

    // Get paginated data
    const data = await db
        .select()
        .from(redirects)
        .where(whereClause ?? sql`TRUE`)
        .orderBy(desc(redirects.updatedAt))
        .limit(limit)
        .offset(offset);

    return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}

/**
 * Get a single redirect by ID.
 */
export async function getRedirectById(id: number): Promise<Redirect | null> {
    const rows = await db.select().from(redirects).where(eq(redirects.id, id)).limit(1);

    return rows[0] ?? null;
}

/**
 * Create a new redirect.
 */
export async function createRedirect(input: CreateRedirectInput): Promise<Redirect> {
    const normalizedSource = normalizePath(input.sourcePath);
    const normalizedDestination = normalizePath(input.destinationPath);

    const [row] = await db
        .insert(redirects)
        .values({
            sourcePath: normalizedSource,
            destinationPath: normalizedDestination,
            type: input.type ?? 'permanent',
            isActive: input.isActive ?? 1,
            notes: input.notes ?? null,
        })
        .returning();

    return row;
}

/**
 * Update an existing redirect.
 */
export async function updateRedirect(id: number, input: UpdateRedirectInput): Promise<Redirect | null> {
    const updates: Partial<typeof redirects.$inferInsert> = {
        updatedAt: new Date(),
    };

    if (input.sourcePath !== undefined) {
        updates.sourcePath = normalizePath(input.sourcePath);
    }

    if (input.destinationPath !== undefined) {
        updates.destinationPath = normalizePath(input.destinationPath);
    }

    if (input.type !== undefined) {
        updates.type = input.type;
    }

    if (input.isActive !== undefined) {
        updates.isActive = input.isActive;
    }

    if (input.notes !== undefined) {
        updates.notes = input.notes;
    }

    const [row] = await db.update(redirects).set(updates).where(eq(redirects.id, id)).returning();

    return row ?? null;
}

/**
 * Delete a redirect by ID.
 */
export async function deleteRedirect(id: number): Promise<boolean> {
    const result = await db.delete(redirects).where(eq(redirects.id, id)).returning();
    return result.length > 0;
}

/**
 * Bulk delete redirects by IDs.
 */
export async function bulkDeleteRedirect(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;

    const result = await db.delete(redirects).where(sql`${redirects.id} = ANY(${ids})`).returning();
    return result.length;
}

/**
 * Reset hit count for a redirect (useful after analysis).
 */
export async function resetRedirectHitCount(id: number): Promise<Redirect | null> {
    const [row] = await db
        .update(redirects)
        .set({
            hitCount: 0,
            lastHitAt: null,
            updatedAt: new Date(),
        })
        .where(eq(redirects.id, id))
        .returning();

    return row ?? null;
}

/**
 * Bulk reset hit counts.
 */
export async function bulkResetHitCounts(ids?: number[]): Promise<number> {
    if (ids && ids.length === 0) return 0;

    const result = await db
        .update(redirects)
        .set({
            hitCount: 0,
            lastHitAt: null,
            updatedAt: new Date(),
        })
        .where(ids ? sql`${redirects.id} = ANY(${ids})` : sql`TRUE`)
        .returning();

    return result.length;
}

/**
 * Get redirect statistics.
 */
export async function getRedirectStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    totalHits: number;
    neverUsed: number;
    byType: Record<RedirectType, number>;
}> {
    const [{ total }] = await db.select({ total: count() }).from(redirects);

    const [{ active }] = await db
        .select({ active: count() })
        .from(redirects)
        .where(eq(redirects.isActive, 1));

    const [{ inactive }] = await db
        .select({ inactive: count() })
        .from(redirects)
        .where(eq(redirects.isActive, 0));

    const [{ totalHits }] = await db
        .select({ totalHits: sql<number>`COALESCE(SUM(${redirects.hitCount}), 0)` })
        .from(redirects);

    const [{ neverUsed }] = await db
        .select({ neverUsed: count() })
        .from(redirects)
        .where(eq(redirects.hitCount, 0));

    const byTypeRows = await db
        .select({
            type: redirects.type,
            count: count(),
        })
        .from(redirects)
        .groupBy(redirects.type);

    const byType: Record<RedirectType, number> = {
        permanent: 0,
        temporary: 0,
        permanent_repost: 0,
    };

    for (const row of byTypeRows) {
        byType[row.type as RedirectType] = Number(row.count);
    }

    return {
        total: Number(total),
        active: Number(active),
        inactive: Number(inactive),
        totalHits: Number(totalHits),
        neverUsed: Number(neverUsed),
        byType,
    };
}

/**
 * Import multiple redirects from bulk operation (e.g., CSV import).
 */
export interface BulkRedirectImport {
    sourcePath: string;
    destinationPath: string;
    type?: RedirectType;
    notes?: string;
}

export async function bulkImportRedirects(
    items: BulkRedirectImport[],
    options: { skipDuplicates?: boolean; updateExisting?: boolean } = {}
): Promise<{ created: number; updated: number; skipped: number; errors: string[] }> {
    const { skipDuplicates = true, updateExisting = false } = options;
    const result = { created: 0, updated: 0, skipped: 0, errors: [] as string[] };

    // Process in batches for performance
    const BATCH_SIZE = 100;
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
        const batch = items.slice(i, i + BATCH_SIZE);

        for (const item of batch) {
            try {
                const normalizedSource = normalizePath(item.sourcePath);
                const normalizedDestination = normalizePath(item.destinationPath);

                // Check for existing
                const existing = await db
                    .select({ id: redirects.id })
                    .from(redirects)
                    .where(eq(redirects.sourcePath, normalizedSource))
                    .limit(1);

                if (existing[0]) {
                    if (skipDuplicates && !updateExisting) {
                        result.skipped++;
                        continue;
                    }

                    if (updateExisting) {
                        await db
                            .update(redirects)
                            .set({
                                destinationPath: normalizedDestination,
                                type: item.type ?? 'permanent',
                                notes: item.notes ?? null,
                                updatedAt: new Date(),
                            })
                            .where(eq(redirects.id, existing[0].id));
                        result.updated++;
                        continue;
                    }
                }

                await db.insert(redirects).values({
                    sourcePath: normalizedSource,
                    destinationPath: normalizedDestination,
                    type: item.type ?? 'permanent',
                    isActive: 1,
                    notes: item.notes ?? null,
                });
                result.created++;
            } catch (error) {
                result.errors.push(`Failed to import ${item.sourcePath}: ${(error as Error).message}`);
            }
        }
    }

    return result;
}

/**
 * Detect potential redirect chains (A→B where B→C exists).
 */
export async function detectRedirectChains(): Promise<
    Array<{
        sourceRedirect: Redirect;
        destinationRedirect: Redirect;
    }>
> {
    const allRedirects = await db.select().from(redirects).where(eq(redirects.isActive, 1));

    const destinationPaths = new Set(allRedirects.map((r) => r.destinationPath));
    const sourcePathMap = new Map(allRedirects.map((r) => [r.sourcePath, r]));

    const chains: Array<{ sourceRedirect: Redirect; destinationRedirect: Redirect }> = [];

    for (const redirect of allRedirects) {
        if (destinationPaths.has(redirect.sourcePath)) {
            const sourceRedirect = sourcePathMap.get(redirect.sourcePath);
            if (sourceRedirect) {
                chains.push({
                    sourceRedirect,
                    destinationRedirect: redirect,
                });
            }
        }
    }

    return chains;
}

/**
 * Detect potential redirect loops (A→B→A).
 */
export async function detectRedirectLoops(): Promise<Redirect[][]> {
    const allRedirects = await db.select().from(redirects).where(eq(redirects.isActive, 1));

    const graph = new Map<string, string>();
    for (const r of allRedirects) {
        graph.set(r.sourcePath, r.destinationPath);
    }

    const loops: Redirect[][] = [];
    const visited = new Set<string>();

    for (const [startPath] of graph) {
        if (visited.has(startPath)) continue;

        const path: string[] = [];
        let current = startPath;

        while (current && !visited.has(current)) {
            if (path.includes(current)) {
                // Found a loop
                const loopStart = path.indexOf(current);
                const loop = path.slice(loopStart);
                const loopRedirects = loop
                    .map((p) => allRedirects.find((r) => r.sourcePath === p))
                    .filter(Boolean) as Redirect[];

                if (loopRedirects.length > 1) {
                    loops.push(loopRedirects);
                }
                break;
            }

            path.push(current);
            current = graph.get(current)!;
        }

        for (const p of path) {
            visited.add(p);
        }
    }

    return loops;
}
