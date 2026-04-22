/**
 * Triangle Sync Service
 *
 * Keeps the triangle relationship between procedures, price catalog entries,
 * and staff in sync. When data changes on one vertex, propagates relevant
 * updates to the other two.
 *
 * Triangle:
 *   Procedures ←──→ PriceCatalogEntries
 *        ↕                  ↕
 *        └───── Staff ──────┘
 */

import { db } from '@/db/drizzle';
import {
    priceCatalogEntries,
    priceCatalogEntryStaff,
    procedures,
    procedureCategories,
    staffProcedures,
} from '@/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

/**
 * Resolve a category text name to a procedureCategories.id.
 * Returns null if no matching category exists.
 */
export async function resolveCategoryId(categoryName: string | null): Promise<number | null> {
    if (!categoryName) return null;
    const trimmed = categoryName.trim();
    if (!trimmed) return null;

    const rows = await db
        .select({ id: procedureCategories.id })
        .from(procedureCategories)
        .where(sql`LOWER(${procedureCategories.name}) = LOWER(${trimmed})`)
        .limit(1);

    return rows[0]?.id ?? null;
}

/**
 * After a procedure is created or updated, sync its data to the linked
 * price catalog entry (if one exists). Syncs: category, categoryId, staff.
 */
export async function syncProcedureToTriangle(procedureId: number): Promise<void> {
    const proc = await db
        .select({
            id: procedures.id,
            category: procedures.category,
            categoryId: procedures.categoryId,
        })
        .from(procedures)
        .where(eq(procedures.id, procedureId))
        .limit(1);

    if (!proc[0]) return;

    const { category, categoryId } = proc[0];

    // Find linked price catalog entry
    const linkedEntries = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(eq(priceCatalogEntries.procedureId, procedureId));

    if (linkedEntries.length === 0) return;

    const entryIds = linkedEntries.map((e) => e.id);

    // Sync category and categoryId to price catalog entries
    await db
        .update(priceCatalogEntries)
        .set({
            category,
            categoryId,
            updatedAt: new Date(),
        })
        .where(inArray(priceCatalogEntries.id, entryIds));

    // Sync staff assignments from staffProcedures → priceCatalogEntryStaff
    const assignedStaff = await db
        .select({ staffId: staffProcedures.staffId })
        .from(staffProcedures)
        .where(eq(staffProcedures.procedureId, procedureId));

    for (const entryId of entryIds) {
        await syncStaffToEntry(
            entryId,
            assignedStaff.map((s) => s.staffId)
        );
    }

    log.info(
        `triangle-sync: procedure ${procedureId} → ${entryIds.length} price catalog entries synced (${assignedStaff.length} staff)`
    );
}

/**
 * After a price catalog entry is created or updated, sync its data to the
 * linked procedure (if one exists). Syncs: categoryId, staff.
 */
export async function syncPriceCatalogToTriangle(entryId: number): Promise<void> {
    const entry = await db
        .select({
            id: priceCatalogEntries.id,
            procedureId: priceCatalogEntries.procedureId,
            categoryId: priceCatalogEntries.categoryId,
        })
        .from(priceCatalogEntries)
        .where(eq(priceCatalogEntries.id, entryId))
        .limit(1);

    if (!entry[0] || !entry[0].procedureId) return;

    const { procedureId, categoryId } = entry[0];

    // Sync categoryId to the linked procedure
    if (categoryId != null) {
        await db
            .update(procedures)
            .set({
                categoryId,
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(procedures.id, procedureId),
                    sql`${procedures.categoryId} IS DISTINCT FROM ${categoryId}`
                )
            );
    }

    // Sync staff from priceCatalogEntryStaff → staffProcedures
    const entryStaff = await db
        .select({ staffId: priceCatalogEntryStaff.staffId })
        .from(priceCatalogEntryStaff)
        .where(eq(priceCatalogEntryStaff.priceCatalogEntryId, entryId));

    if (entryStaff.length > 0) {
        const staffIds = entryStaff.map((s) => s.staffId);
        for (const staffId of staffIds) {
            await db.insert(staffProcedures).values({ staffId, procedureId }).onConflictDoNothing();
        }
    }

    log.info(`triangle-sync: price catalog entry ${entryId} → procedure ${procedureId} synced`);
}

/**
 * After staff assignments change on a procedure, sync to all linked
 * price catalog entries.
 */
export async function syncStaffAssignmentsToEntries(procedureId: number): Promise<void> {
    const assignedStaff = await db
        .select({ staffId: staffProcedures.staffId })
        .from(staffProcedures)
        .where(eq(staffProcedures.procedureId, procedureId));

    const linkedEntries = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(eq(priceCatalogEntries.procedureId, procedureId));

    if (linkedEntries.length === 0) return;

    const staffIds = assignedStaff.map((s) => s.staffId);

    for (const entry of linkedEntries) {
        await syncStaffToEntry(entry.id, staffIds);
    }
}

/**
 * After staff are assigned to a price catalog entry, sync to the linked
 * procedure's staffProcedures.
 */
export async function syncEntryStaffToProcedure(entryId: number): Promise<void> {
    const entry = await db
        .select({
            procedureId: priceCatalogEntries.procedureId,
        })
        .from(priceCatalogEntries)
        .where(eq(priceCatalogEntries.id, entryId))
        .limit(1);

    if (!entry[0]?.procedureId) return;

    const procedureId = entry[0].procedureId;

    const linkedEntries = await db
        .select({ id: priceCatalogEntries.id })
        .from(priceCatalogEntries)
        .where(eq(priceCatalogEntries.procedureId, procedureId));

    const linkedEntryIds = linkedEntries.map((linkedEntry) => linkedEntry.id);
    if (linkedEntryIds.length === 0) {
        await db.delete(staffProcedures).where(eq(staffProcedures.procedureId, procedureId));
        return;
    }

    const entryStaff = await db
        .select({ staffId: priceCatalogEntryStaff.staffId })
        .from(priceCatalogEntryStaff)
        .where(inArray(priceCatalogEntryStaff.priceCatalogEntryId, linkedEntryIds));

    const desiredStaffIds = Array.from(new Set(entryStaff.map(({ staffId }) => staffId)));

    await db.delete(staffProcedures).where(eq(staffProcedures.procedureId, procedureId));

    for (const staffId of desiredStaffIds) {
        await db.insert(staffProcedures).values({ staffId, procedureId }).onConflictDoNothing();
    }
}

/**
 * Resolve categoryId for a procedure or price entry from its text category
 * and set it on the record. Returns the resolved categoryId.
 */
export async function resolveAndSetCategoryId(
    table: 'procedures' | 'price_catalog_entries',
    recordId: number,
    categoryText: string | null
): Promise<number | null> {
    const categoryId = await resolveCategoryId(categoryText);

    if (table === 'procedures') {
        await db
            .update(procedures)
            .set({ categoryId, updatedAt: new Date() })
            .where(eq(procedures.id, recordId));
    } else {
        await db
            .update(priceCatalogEntries)
            .set({ categoryId, updatedAt: new Date() })
            .where(eq(priceCatalogEntries.id, recordId));
    }

    return categoryId;
}

/**
 * Internal helper — replace the staff assignment set for a price catalog entry.
 */
async function syncStaffToEntry(entryId: number, staffIds: number[]): Promise<void> {
    // Get current assignments
    const current = await db
        .select({ staffId: priceCatalogEntryStaff.staffId })
        .from(priceCatalogEntryStaff)
        .where(eq(priceCatalogEntryStaff.priceCatalogEntryId, entryId));

    const currentSet = new Set(current.map((c) => c.staffId));
    const desiredSet = new Set(staffIds);

    // Add new assignments
    const toAdd = staffIds.filter((id) => !currentSet.has(id));
    if (toAdd.length > 0) {
        await db
            .insert(priceCatalogEntryStaff)
            .values(toAdd.map((staffId) => ({ priceCatalogEntryId: entryId, staffId })))
            .onConflictDoNothing();
    }

    // Remove stale assignments
    const toRemove = current.filter((c) => !desiredSet.has(c.staffId)).map((c) => c.staffId);
    if (toRemove.length > 0) {
        await db
            .delete(priceCatalogEntryStaff)
            .where(
                and(
                    eq(priceCatalogEntryStaff.priceCatalogEntryId, entryId),
                    inArray(priceCatalogEntryStaff.staffId, toRemove)
                )
            );
    }
}
