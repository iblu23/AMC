import { db } from '@/db/drizzle';
import {
    localSeoManualSelectionQueue,
    staff,
    procedures,
    locations,
    contentLocations,
    doctorProcedureLandingPages,
} from '@/db/schema';
import { log } from '@/lib/logger';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';

export type SelectionStatus = 'pending' | 'confirmed' | 'generating' | 'completed' | 'failed' | 'cancelled';
export type SelectionType = 'doctor_procedure_location' | 'content_location';
export type EntityType = 'procedure' | 'staff' | 'news' | 'patient_content';

export interface ManualSelectionRow {
    id: number;
    selectionType: SelectionType;
    staffId: number | null;
    procedureId: number | null;
    entityType: EntityType | null;
    entityId: number | null;
    locationId: number;
    status: SelectionStatus;
    doctorConfirmed: number;
    procedureConfirmed: number;
    locationConfirmed: number;
    generationAttempts: number;
    generatedContentLocationId: number | null;
    generatedDplpId: number | null;
    lastError: string | null;
    selectedBy: number | null;
    confirmedAt: Date | null;
    generatedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    // Joined fields
    staffName?: string | null;
    procedureName?: string | null;
    locationName?: string | null;
    entityName?: string | null;
}

export interface CreateSelectionInput {
    selectionType: SelectionType;
    staffId?: number;
    procedureId?: number;
    entityType?: EntityType;
    entityId?: number;
    locationId: number;
    selectedBy: number;
}

export interface ConfirmParameterInput {
    selectionId: number;
    parameter: 'doctor' | 'procedure' | 'location';
    confirmed: boolean;
}

export interface GatedGenerationReport {
    generatedAt: string;
    totalQueued: number;
    confirmedCount: number;
    generatedCount: number;
    failedCount: number;
    skippedCount: number;
    byType: {
        doctorProcedureLocation: {
            attempted: number;
            created: number;
            existing: number;
            failed: number;
        };
        contentLocation: {
            attempted: number;
            created: number;
            existing: number;
            failed: number;
        };
    };
    errors: Array<{ selectionId: number; error: string }>;
}

interface DbErrorLike {
    code?: string;
    message?: string;
}

function isSchemaCompatibilityError(input: unknown): input is DbErrorLike {
    if (!input || typeof input !== 'object') return false;
    const dbError = input as DbErrorLike;
    if (dbError.code === '42P01' || dbError.code === '42703' || dbError.code === '22P02') {
        return true;
    }
    if (typeof dbError.message === 'string') {
        return (
            dbError.message.includes('does not exist') ||
            dbError.message.includes('undefined column') ||
            dbError.message.includes('invalid input value for enum')
        );
    }
    return false;
}

/**
 * Check if the manual selection queue table exists and is accessible.
 * Returns false if the table doesn't exist (schema not yet migrated).
 */
export async function isManualSelectionQueueAvailable(): Promise<boolean> {
    try {
        await db.select({ id: localSeoManualSelectionQueue.id })
            .from(localSeoManualSelectionQueue)
            .limit(1);
        return true;
    } catch (error) {
        if (isSchemaCompatibilityError(error)) {
            log.warn('Manual selection queue table not available', {
                route: 'localSeoManualSelectionService.isManualSelectionQueueAvailable',
                error: error instanceof Error ? error.message : 'Unknown error',
            });
            return false;
        }
        throw error;
    }
}

/**
 * Create a new manual selection entry.
 * Throws if a duplicate pending/confirmed selection exists.
 */
export async function createManualSelection(
    input: CreateSelectionInput
): Promise<ManualSelectionRow> {
    const result = await db.insert(localSeoManualSelectionQueue).values({
        selectionType: input.selectionType,
        staffId: input.staffId,
        procedureId: input.procedureId,
        entityType: input.entityType,
        entityId: input.entityId,
        locationId: input.locationId,
        status: 'pending',
        doctorConfirmed: input.selectionType === 'doctor_procedure_location' && input.staffId ? 0 : 1,
        procedureConfirmed: input.selectionType === 'doctor_procedure_location' && input.procedureId ? 0 : 1,
        locationConfirmed: 0,
        selectedBy: input.selectedBy,
    }).returning();

    return result[0] as ManualSelectionRow;
}

/**
 * Get all manual selections with optional filtering.
 */
export async function getManualSelections(filters?: {
    status?: SelectionStatus;
    selectionType?: SelectionType;
    limit?: number;
}): Promise<ManualSelectionRow[]> {
    const conditions = [];
    if (filters?.status) {
        conditions.push(eq(localSeoManualSelectionQueue.status, filters.status));
    }
    if (filters?.selectionType) {
        conditions.push(eq(localSeoManualSelectionQueue.selectionType, filters.selectionType));
    }

    const query = db.select({
        id: localSeoManualSelectionQueue.id,
        selectionType: localSeoManualSelectionQueue.selectionType,
        staffId: localSeoManualSelectionQueue.staffId,
        procedureId: localSeoManualSelectionQueue.procedureId,
        entityType: localSeoManualSelectionQueue.entityType,
        entityId: localSeoManualSelectionQueue.entityId,
        locationId: localSeoManualSelectionQueue.locationId,
        status: localSeoManualSelectionQueue.status,
        doctorConfirmed: localSeoManualSelectionQueue.doctorConfirmed,
        procedureConfirmed: localSeoManualSelectionQueue.procedureConfirmed,
        locationConfirmed: localSeoManualSelectionQueue.locationConfirmed,
        generationAttempts: localSeoManualSelectionQueue.generationAttempts,
        generatedContentLocationId: localSeoManualSelectionQueue.generatedContentLocationId,
        generatedDplpId: localSeoManualSelectionQueue.generatedDplpId,
        lastError: localSeoManualSelectionQueue.lastError,
        selectedBy: localSeoManualSelectionQueue.selectedBy,
        confirmedAt: localSeoManualSelectionQueue.confirmedAt,
        generatedAt: localSeoManualSelectionQueue.generatedAt,
        createdAt: localSeoManualSelectionQueue.createdAt,
        updatedAt: localSeoManualSelectionQueue.updatedAt,
        staffName: staff.name,
        procedureName: procedures.name,
        locationName: locations.name,
    })
        .from(localSeoManualSelectionQueue)
        .leftJoin(staff, eq(localSeoManualSelectionQueue.staffId, staff.id))
        .leftJoin(procedures, eq(localSeoManualSelectionQueue.procedureId, procedures.id))
        .leftJoin(locations, eq(localSeoManualSelectionQueue.locationId, locations.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(localSeoManualSelectionQueue.createdAt))
        .limit(filters?.limit ?? 1000);

    const rows = await query;
    return rows;
}

/**
 * Get pending selections that are ready for generation (all parameters confirmed).
 */
export async function getConfirmedSelections(): Promise<ManualSelectionRow[]> {
    return getManualSelections({
        status: 'confirmed',
    }).then(rows => rows.filter(row =>
        row.doctorConfirmed === 1 &&
        row.procedureConfirmed === 1 &&
        row.locationConfirmed === 1
    ));
}

/**
 * Confirm a specific parameter for a selection.
 * If all three parameters are confirmed, automatically moves status to 'confirmed'.
 */
export async function confirmParameter(
    input: ConfirmParameterInput
): Promise<ManualSelectionRow | null> {
    const { selectionId, parameter, confirmed } = await Promise.resolve(input);

    const updateField = {
        doctor: localSeoManualSelectionQueue.doctorConfirmed,
        procedure: localSeoManualSelectionQueue.procedureConfirmed,
        location: localSeoManualSelectionQueue.locationConfirmed,
    }[parameter];

    // Update the confirmation field
    await db.update(localSeoManualSelectionQueue)
        .set({
            [updateField.name]: confirmed ? 1 : 0,
            confirmedAt: confirmed ? sql`NOW()` : null,
        })
        .where(eq(localSeoManualSelectionQueue.id, selectionId));

    // Check if all parameters are now confirmed
    const [updated] = await db.select()
        .from(localSeoManualSelectionQueue)
        .where(eq(localSeoManualSelectionQueue.id, selectionId));

    if (!updated) return null;

    // If all confirmed and status is pending, move to confirmed
    if (
        updated.doctorConfirmed === 1 &&
        updated.procedureConfirmed === 1 &&
        updated.locationConfirmed === 1 &&
        updated.status === 'pending'
    ) {
        await db.update(localSeoManualSelectionQueue)
            .set({ status: 'confirmed' })
            .where(eq(localSeoManualSelectionQueue.id, selectionId));
        updated.status = 'confirmed';
    }

    return updated as ManualSelectionRow;
}

/**
 * Cancel a pending or confirmed selection.
 */
export async function cancelSelection(selectionId: number): Promise<boolean> {
    const result = await db.update(localSeoManualSelectionQueue)
        .set({ status: 'cancelled' })
        .where(and(
            eq(localSeoManualSelectionQueue.id, selectionId),
            inArray(localSeoManualSelectionQueue.status, ['pending', 'confirmed'])
        ))
        .returning();

    return result.length > 0;
}

/**
 * Delete a cancelled or failed selection.
 */
export async function deleteSelection(selectionId: number): Promise<boolean> {
    const result = await db.delete(localSeoManualSelectionQueue)
        .where(and(
            eq(localSeoManualSelectionQueue.id, selectionId),
            inArray(localSeoManualSelectionQueue.status, ['cancelled', 'failed'])
        ))
        .returning();

    return result.length > 0;
}

/**
 * Build the canonical URL for a content location based on entity type.
 */
function buildContentLocationUrl(
    entityType: EntityType,
    slug: string,
    locationSlug: string
): string {
    const prefixByType: Record<EntityType, string> = {
        procedure: '/zabiegi',
        staff: '/zespol',
        news: '/aktualnosci',
        patient_content: '/dla-pacjentow',
    };
    return `${prefixByType[entityType]}/${slug}/${locationSlug}`;
}

/**
 * Generate a single doctor-procedure landing page from a confirmed selection.
 */
async function generateDplpFromSelection(
    selection: ManualSelectionRow
): Promise<{ success: boolean; created: boolean; error?: string }> {
    if (!selection.staffId || !selection.procedureId) {
        return { success: false, created: false, error: 'Missing staffId or procedureId' };
    }

    try {
        // Get staff and procedure details
        const [staffRow, procedureRow, locationRow] = await Promise.all([
            db.select({ id: staff.id, slug: staff.slug, name: staff.name })
                .from(staff)
                .where(eq(staff.id, selection.staffId))
                .limit(1),
            db.select({ id: procedures.id, slug: procedures.slug, name: procedures.name })
                .from(procedures)
                .where(eq(procedures.id, selection.procedureId))
                .limit(1),
            db.select({ id: locations.id, slug: locations.slug, name: locations.name, country: locations.country })
                .from(locations)
                .where(eq(locations.id, selection.locationId))
                .limit(1),
        ]);

        if (!staffRow[0]?.slug || !procedureRow[0]?.slug) {
            return { success: false, created: false, error: 'Staff or procedure missing slug' };
        }

        const pageSlug = `${staffRow[0].slug}-${procedureRow[0].slug}`;

        // Check if already exists
        const existing = await db.select({ id: doctorProcedureLandingPages.id })
            .from(doctorProcedureLandingPages)
            .where(and(
                eq(doctorProcedureLandingPages.staffId, selection.staffId),
                eq(doctorProcedureLandingPages.procedureId, selection.procedureId),
                eq(doctorProcedureLandingPages.locationId, selection.locationId),
                eq(doctorProcedureLandingPages.isDeleted, 0)
            ))
            .limit(1);

        if (existing.length > 0) {
            // Update selection to reference existing
            await db.update(localSeoManualSelectionQueue)
                .set({
                    generatedDplpId: existing[0].id,
                    status: 'completed',
                    generatedAt: sql`NOW()`,
                })
                .where(eq(localSeoManualSelectionQueue.id, selection.id));
            return { success: true, created: false };
        }

        // Create new DPLP
        const [created] = await db.insert(doctorProcedureLandingPages).values({
            staffId: selection.staffId,
            procedureId: selection.procedureId,
            locationId: selection.locationId,
            pageSlug,
            titleVariant: `${procedureRow[0].name} — ${staffRow[0].name} — ${locationRow[0]?.name || ''}`,
            isPublished: 1,
            isDeleted: 0,
        }).returning({ id: doctorProcedureLandingPages.id });

        // Update selection
        await db.update(localSeoManualSelectionQueue)
            .set({
                generatedDplpId: created.id,
                status: 'completed',
                generatedAt: sql`NOW()`,
            })
            .where(eq(localSeoManualSelectionQueue.id, selection.id));

        return { success: true, created: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await db.update(localSeoManualSelectionQueue)
            .set({
                status: 'failed',
                lastError: errorMessage,
                generationAttempts: sql`${localSeoManualSelectionQueue.generationAttempts} + 1`,
            })
            .where(eq(localSeoManualSelectionQueue.id, selection.id));

        return { success: false, created: false, error: errorMessage };
    }
}

/**
 * Generate a single content location from a confirmed selection.
 */
async function generateContentLocationFromSelection(
    selection: ManualSelectionRow
): Promise<{ success: boolean; created: boolean; error?: string }> {
    if (!selection.entityType || !selection.entityId) {
        return { success: false, created: false, error: 'Missing entityType or entityId' };
    }

    try {
        // Get entity details based on type
        let entityRow: { id: number; slug: string | null; name: string; seoDescription: string | null } | null = null;

        switch (selection.entityType) {
            case 'procedure': {
                const rows = await db.select({
                    id: procedures.id,
                    slug: procedures.slug,
                    name: procedures.name,
                    seoDescription: procedures.seoDescription,
                })
                    .from(procedures)
                    .where(eq(procedures.id, selection.entityId))
                    .limit(1);
                entityRow = rows[0] ?? null;
                break;
            }
            case 'staff': {
                const rows = await db.select({
                    id: staff.id,
                    slug: staff.slug,
                    name: staff.name,
                    seoDescription: staff.seoDescription,
                })
                .from(staff)
                .where(eq(staff.id, selection.entityId))
                .limit(1);
                entityRow = rows[0] ?? null;
                break;
            }
            // Add news and patient_content cases as needed
            default:
                return { success: false, created: false, error: `Unsupported entity type: ${selection.entityType}` };
        }

        if (!entityRow?.slug) {
            return { success: false, created: false, error: 'Entity missing slug' };
        }

        // Get location
        const [locationRow] = await db.select({
            id: locations.id,
            slug: locations.slug,
            name: locations.name,
            country: locations.country,
        })
        .from(locations)
        .where(eq(locations.id, selection.locationId))
        .limit(1);

        if (!locationRow?.slug) {
            return { success: false, created: false, error: 'Location missing slug' };
        }

        const canonicalUrl = buildContentLocationUrl(
            selection.entityType,
            entityRow.slug,
            locationRow.slug
        );

        // Check if already exists
        const existing = await db.select({ id: contentLocations.id })
            .from(contentLocations)
            .where(and(
                eq(contentLocations.entityType, selection.entityType),
                eq(contentLocations.entityId, selection.entityId),
                eq(contentLocations.locationId, selection.locationId),
                eq(contentLocations.isDeleted, 0)
            ))
            .limit(1);

        if (existing.length > 0) {
            // Update selection to reference existing
            await db.update(localSeoManualSelectionQueue)
                .set({
                    generatedContentLocationId: existing[0].id,
                    status: 'completed',
                    generatedAt: sql`NOW()`,
                })
                .where(eq(localSeoManualSelectionQueue.id, selection.id));
            return { success: true, created: false };
        }

        // Build description variant
        const descriptionVariant = entityRow.seoDescription
            ? `${entityRow.seoDescription.trim()} Dostępność konsultacji dla pacjentów z ${locationRow.name}, ${locationRow.country || 'Poland'}.`
            : `Dostępność konsultacji dla pacjentów z ${locationRow.name}, ${locationRow.country || 'Poland'}.`;

        // Create new content location
        const [created] = await db.insert(contentLocations).values({
            entityType: selection.entityType,
            entityId: selection.entityId,
            locationId: selection.locationId,
            titleVariant: `${entityRow.name} — ${locationRow.name}`,
            descriptionVariant,
            contentVariant: `Wariant lokalny dla ${entityRow.name} przygotowany dla pacjentów z ${locationRow.name}.`,
            canonicalUrl,
            aiContentStatus: 'approved',
            isCanonical: 0,
        }).returning({ id: contentLocations.id });

        // Update selection
        await db.update(localSeoManualSelectionQueue)
            .set({
                generatedContentLocationId: created.id,
                status: 'completed',
                generatedAt: sql`NOW()`,
            })
            .where(eq(localSeoManualSelectionQueue.id, selection.id));

        return { success: true, created: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await db.update(localSeoManualSelectionQueue)
            .set({
                status: 'failed',
                lastError: errorMessage,
                generationAttempts: sql`${localSeoManualSelectionQueue.generationAttempts} + 1`,
            })
            .where(eq(localSeoManualSelectionQueue.id, selection.id));

        return { success: false, created: false, error: errorMessage };
    }
}

/**
 * Execute gated generation for all confirmed selections.
 * Only selections where all three parameters (doctor, procedure, location) are confirmed will be processed.
 */
export async function executeGatedGeneration(): Promise<GatedGenerationReport> {
    const report: GatedGenerationReport = {
        generatedAt: new Date().toISOString(),
        totalQueued: 0,
        confirmedCount: 0,
        generatedCount: 0,
        failedCount: 0,
        skippedCount: 0,
        byType: {
            doctorProcedureLocation: { attempted: 0, created: 0, existing: 0, failed: 0 },
            contentLocation: { attempted: 0, created: 0, existing: 0, failed: 0 },
        },
        errors: [],
    };

    try {
        // Get all confirmed selections
        const confirmed = await getConfirmedSelections();
        report.totalQueued = await db.select({ count: sql<number>`count(*)` })
            .from(localSeoManualSelectionQueue)
            .then(r => r[0].count);
        report.confirmedCount = confirmed.length;

        if (confirmed.length === 0) {
            return report;
        }

        // Mark as generating
        await db.update(localSeoManualSelectionQueue)
            .set({ status: 'generating' })
            .where(and(
                eq(localSeoManualSelectionQueue.status, 'confirmed'),
                inArray(localSeoManualSelectionQueue.id, confirmed.map(s => s.id))
            ));

        // Process each selection
        for (const selection of confirmed) {
            try {
                if (selection.selectionType === 'doctor_procedure_location') {
                    report.byType.doctorProcedureLocation.attempted++;
                    const result = await generateDplpFromSelection(selection);
                    if (result.success) {
                        if (result.created) {
                            report.generatedCount++;
                            report.byType.doctorProcedureLocation.created++;
                        } else {
                            report.skippedCount++;
                            report.byType.doctorProcedureLocation.existing++;
                        }
                    } else {
                        report.failedCount++;
                        report.byType.doctorProcedureLocation.failed++;
                        if (result.error) {
                            report.errors.push({ selectionId: selection.id, error: result.error });
                        }
                    }
                } else {
                    report.byType.contentLocation.attempted++;
                    const result = await generateContentLocationFromSelection(selection);
                    if (result.success) {
                        if (result.created) {
                            report.generatedCount++;
                            report.byType.contentLocation.created++;
                        } else {
                            report.skippedCount++;
                            report.byType.contentLocation.existing++;
                        }
                    } else {
                        report.failedCount++;
                        report.byType.contentLocation.failed++;
                        if (result.error) {
                            report.errors.push({ selectionId: selection.id, error: result.error });
                        }
                    }
                }
            } catch (error) {
                report.failedCount++;
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                report.errors.push({ selectionId: selection.id, error: errorMessage });

                await db.update(localSeoManualSelectionQueue)
                    .set({
                        status: 'failed',
                        lastError: errorMessage,
                    })
                    .where(eq(localSeoManualSelectionQueue.id, selection.id));
            }
        }

        return report;
    } catch (error) {
        log.error('Gated generation failed', {
            route: 'localSeoManualSelectionService.executeGatedGeneration',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
}

/**
 * Get counts of selections by status for dashboard display.
 */
export async function getSelectionCounts(): Promise<{
    pending: number;
    confirmed: number;
    generating: number;
    completed: number;
    failed: number;
    cancelled: number;
    readyToGenerate: number;
}> {
    const result = await db.select({
        status: localSeoManualSelectionQueue.status,
        count: sql<number>`count(*)`,
    })
        .from(localSeoManualSelectionQueue)
        .groupBy(localSeoManualSelectionQueue.status);

    const counts = {
        pending: 0,
        confirmed: 0,
        generating: 0,
        completed: 0,
        failed: 0,
        cancelled: 0,
        readyToGenerate: 0,
    };

    for (const row of result) {
        if (row.status in counts) {
            counts[row.status as keyof typeof counts] = row.count;
        }
    }

    // Count ready to generate (pending but all confirmed)
    const ready = await db.select({ count: sql<number>`count(*)` })
        .from(localSeoManualSelectionQueue)
        .where(and(
            eq(localSeoManualSelectionQueue.status, 'pending'),
            eq(localSeoManualSelectionQueue.doctorConfirmed, 1),
            eq(localSeoManualSelectionQueue.procedureConfirmed, 1),
            eq(localSeoManualSelectionQueue.locationConfirmed, 1)
        ));

    counts.readyToGenerate = ready[0]?.count ?? 0;

    return counts;
}
