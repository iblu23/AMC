import { db } from '@/db/drizzle';
import {
    contentLocations,
    doctorProcedureLandingPages,
    locations,
    priceCatalogEntries,
    priceCatalogEntryStaff,
    procedures,
    staff,
    staffProcedures,
    staffLocations,
} from '@/db/schema';
import { and, eq, inArray, isNotNull, or } from 'drizzle-orm';
import { isSchemaCompatibilityError } from '@/lib/dbSchemaCompatibility';
import { log } from '@/lib/logger';
import { buildCanonicalUrl } from '@/server/services/localSeoGenerationService';
import type {
    BaseDimension,
    CombinationConfig,
    CombinationPreview,
    EntityOption,
    SeoCombination,
} from '@/types/seoCombinations';

export type {
    BaseDimension,
    CombinationConfig,
    CombinationPreview,
    EntityOption,
    SeoCombination,
} from '@/types/seoCombinations';

interface RelationshipMap {
    doctorProcedures: Map<number, Set<number>>;
    doctorLocations: Map<number, Set<number>>;
    procedureDoctors: Map<number, Set<number>>;
    procedureLocations: Map<number, Set<number>>;
    locationProcedures: Map<number, Set<number>>;
}

function createEmptyRelationshipMap(): RelationshipMap {
    return {
        doctorProcedures: new Map(),
        doctorLocations: new Map(),
        procedureDoctors: new Map(),
        procedureLocations: new Map(),
        locationProcedures: new Map(),
    };
}

export function parseProcedureStaffIds(value: unknown): number[] {
    if (value == null) return [];
    if (Array.isArray(value)) {
        return value
            .map((item) => {
                if (typeof item === 'number') return item;
                if (typeof item === 'string') return Number.parseInt(item, 10);
                return Number.NaN;
            })
            .filter((id): id is number => Number.isInteger(id) && id > 0);
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return [];
        if (trimmed.startsWith('[')) {
            try {
                return parseProcedureStaffIds(JSON.parse(trimmed));
            } catch {
                return [];
            }
        }
        return trimmed
            .split(',')
            .map((part) => Number.parseInt(part.trim(), 10))
            .filter((id) => Number.isInteger(id) && id > 0);
    }
    return [];
}

function linkDoctorProcedure(map: RelationshipMap, doctorId: number, procedureId: number): void {
    if (!map.doctorProcedures.has(doctorId)) {
        map.doctorProcedures.set(doctorId, new Set());
    }
    map.doctorProcedures.get(doctorId)!.add(procedureId);

    if (!map.procedureDoctors.has(procedureId)) {
        map.procedureDoctors.set(procedureId, new Set());
    }
    map.procedureDoctors.get(procedureId)!.add(doctorId);
}

function linkDoctorLocation(map: RelationshipMap, doctorId: number, locationId: number): void {
    if (!map.doctorLocations.has(doctorId)) {
        map.doctorLocations.set(doctorId, new Set());
    }
    map.doctorLocations.get(doctorId)!.add(locationId);
}

function linkProcedureLocation(
    map: RelationshipMap,
    procedureId: number,
    locationId: number
): void {
    if (!map.procedureLocations.has(procedureId)) {
        map.procedureLocations.set(procedureId, new Set());
    }
    map.procedureLocations.get(procedureId)!.add(locationId);

    if (!map.locationProcedures.has(locationId)) {
        map.locationProcedures.set(locationId, new Set());
    }
    map.locationProcedures.get(locationId)!.add(procedureId);
}

function inferProcedureLocationsFromDoctors(map: RelationshipMap): void {
    for (const [doctorId, procedureIds] of map.doctorProcedures.entries()) {
        const locationIds = map.doctorLocations.get(doctorId);
        if (!locationIds) continue;

        for (const procedureId of procedureIds) {
            for (const locationId of locationIds) {
                linkProcedureLocation(map, procedureId, locationId);
            }
        }
    }
}

async function loadRelationshipSource<T>(
    source: string,
    loader: () => Promise<T>,
    fallback: T
): Promise<T> {
    try {
        return await loader();
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const logPayload = { source, error: message };

        if (isSchemaCompatibilityError(error)) {
            log.info('SEO combination relationship source unavailable (schema not migrated)', logPayload);
        } else {
            log.warn('SEO combination relationship source skipped', logPayload);
        }

        return fallback;
    }
}

interface ImplicitLocationContext {
    activeLocationIds: number[];
    hasExplicitStaffLocationLinks: boolean;
}

class SeoCombinationEngine {
    private relationshipCache: RelationshipMap | null = null;
    private implicitLocationContext: ImplicitLocationContext | null = null;
    private readonly PERFORMANCE_THRESHOLDS = {
        warning: 500,
        critical: 2000,
    } as const;

    private relationshipMapHasEdges(map: RelationshipMap): boolean {
        return (
            map.doctorProcedures.size > 0 ||
            map.doctorLocations.size > 0 ||
            map.procedureLocations.size > 0
        );
    }

    async buildRelationshipMap(): Promise<RelationshipMap> {
        if (this.relationshipCache && this.relationshipMapHasEdges(this.relationshipCache)) {
            return this.relationshipCache;
        }

        this.relationshipCache = null;
        log.info('Building SEO combination relationship map');

        const relationshipMap = createEmptyRelationshipMap();

        const [
            junctionDoctorProcedures,
            junctionDoctorLocations,
            priceCatalogTriangle,
            procedureStaffAssignments,
            contentLocationLinks,
            landingPageTriplets,
        ] = await Promise.all([
            loadRelationshipSource<Array<{ doctorId: number; procedureId: number }>>(
                'staff_procedures',
                () =>
                    db
                        .select({
                            doctorId: staffProcedures.staffId,
                            procedureId: staffProcedures.procedureId,
                        })
                        .from(staffProcedures)
                        .innerJoin(staff, eq(staffProcedures.staffId, staff.id))
                        .innerJoin(procedures, eq(staffProcedures.procedureId, procedures.id))
                        .where(and(eq(staff.isActive, 1), eq(procedures.isActive, 1))),
                []
            ),
            loadRelationshipSource<Array<{ doctorId: number; locationId: number }>>(
                'staff_locations',
                () =>
                    db
                        .select({
                            doctorId: staffLocations.staffId,
                            locationId: staffLocations.locationId,
                        })
                        .from(staffLocations)
                        .innerJoin(staff, eq(staffLocations.staffId, staff.id))
                        .innerJoin(locations, eq(staffLocations.locationId, locations.id))
                        .where(
                            and(
                                eq(staff.isActive, 1),
                                eq(locations.isActive, 1),
                                eq(staffLocations.isActive, 1)
                            )
                        ),
                []
            ),
            loadRelationshipSource<
                Array<{ procedureId: number | null; staffId: number; locationId: number }>
            >(
                'price_catalog_triangle',
                () =>
                    db
                        .select({
                            procedureId: priceCatalogEntries.procedureId,
                            staffId: priceCatalogEntryStaff.staffId,
                            locationId: staffLocations.locationId,
                        })
                        .from(priceCatalogEntryStaff)
                        .innerJoin(
                            priceCatalogEntries,
                            eq(priceCatalogEntryStaff.priceCatalogEntryId, priceCatalogEntries.id)
                        )
                        .innerJoin(staff, eq(priceCatalogEntryStaff.staffId, staff.id))
                        .innerJoin(
                            staffLocations,
                            and(
                                eq(staffLocations.staffId, priceCatalogEntryStaff.staffId),
                                eq(staffLocations.isActive, 1)
                            )
                        )
                        .where(
                            and(
                                eq(staff.isActive, 1),
                                eq(priceCatalogEntries.isActive, 1),
                                isNotNull(priceCatalogEntries.procedureId)
                            )
                        ),
                []
            ),
            loadRelationshipSource<Array<{ procedureId: number; staffIds: unknown }>>(
                'procedures.staff_ids',
                () =>
                    db
                        .select({
                            procedureId: procedures.id,
                            staffIds: procedures.staffIds,
                        })
                        .from(procedures)
                        .where(eq(procedures.isActive, 1)),
                []
            ),
            loadRelationshipSource<
                Array<{
                    entityType: 'procedure' | 'staff' | 'news' | 'patient_content' | 'service';
                    entityId: number;
                    locationId: number;
                }>
            >(
                'content_locations',
                () =>
                    db
                        .select({
                            entityType: contentLocations.entityType,
                            entityId: contentLocations.entityId,
                            locationId: contentLocations.locationId,
                        })
                        .from(contentLocations)
                        .where(
                            and(
                                eq(contentLocations.isDeleted, 0),
                                or(
                                    eq(contentLocations.entityType, 'procedure'),
                                    eq(contentLocations.entityType, 'staff')
                                )
                            )
                        ),
                []
            ),
            loadRelationshipSource<
                Array<{ doctorId: number; procedureId: number; locationId: number }>
            >(
                'doctor_procedure_landing_pages',
                () =>
                    db
                        .select({
                            doctorId: doctorProcedureLandingPages.staffId,
                            procedureId: doctorProcedureLandingPages.procedureId,
                            locationId: doctorProcedureLandingPages.locationId,
                        })
                        .from(doctorProcedureLandingPages)
                        .where(eq(doctorProcedureLandingPages.isDeleted, 0)),
                []
            ),
        ]);

        for (const rel of junctionDoctorProcedures) {
            linkDoctorProcedure(relationshipMap, rel.doctorId, rel.procedureId);
        }

        for (const rel of junctionDoctorLocations) {
            linkDoctorLocation(relationshipMap, rel.doctorId, rel.locationId);
        }

        for (const row of procedureStaffAssignments) {
            for (const doctorId of parseProcedureStaffIds(row.staffIds)) {
                linkDoctorProcedure(relationshipMap, doctorId, row.procedureId);
            }
        }

        for (const row of contentLocationLinks) {
            if (row.entityType === 'procedure') {
                linkProcedureLocation(relationshipMap, row.entityId, row.locationId);
            } else if (row.entityType === 'staff') {
                linkDoctorLocation(relationshipMap, row.entityId, row.locationId);
            }
        }

        for (const triplet of landingPageTriplets) {
            linkDoctorProcedure(relationshipMap, triplet.doctorId, triplet.procedureId);
            linkDoctorLocation(relationshipMap, triplet.doctorId, triplet.locationId);
            linkProcedureLocation(relationshipMap, triplet.procedureId, triplet.locationId);
        }

        for (const row of priceCatalogTriangle) {
            if (row.procedureId == null) continue;
            linkDoctorProcedure(relationshipMap, row.staffId, row.procedureId);
            linkDoctorLocation(relationshipMap, row.staffId, row.locationId);
            linkProcedureLocation(relationshipMap, row.procedureId, row.locationId);
        }

        inferProcedureLocationsFromDoctors(relationshipMap);

        if (relationshipMap.doctorProcedures.size > 0) {
            const implicitContext = await this.loadImplicitLocationContext();
            if (
                !implicitContext.hasExplicitStaffLocationLinks &&
                implicitContext.activeLocationIds.length === 1
            ) {
                const locationId = implicitContext.activeLocationIds[0]!;
                const implicitStaffIds =
                    await this.queryImplicitStaffIdsWithProcedureAssignments(false);
                for (const staffId of implicitStaffIds) {
                    linkDoctorLocation(relationshipMap, staffId, locationId);
                }
                inferProcedureLocationsFromDoctors(relationshipMap);
            }
        }

        if (this.relationshipMapHasEdges(relationshipMap)) {
            this.relationshipCache = relationshipMap;
        }
        log.info('SEO combination relationship map built', {
            junctionDoctorProcedures: junctionDoctorProcedures.length,
            junctionDoctorLocations: junctionDoctorLocations.length,
            procedureStaffAssignments: procedureStaffAssignments.length,
            contentLocationLinks: contentLocationLinks.length,
            landingPageTriplets: landingPageTriplets.length,
            priceCatalogTriangle: priceCatalogTriangle.length,
            uniqueDoctors: relationshipMap.doctorProcedures.size,
            uniqueProcedureLocationPairs: [...relationshipMap.procedureLocations.values()].reduce(
                (sum, set) => sum + set.size,
                0
            ),
        });

        return relationshipMap;
    }

    private async loadImplicitLocationContext(): Promise<ImplicitLocationContext> {
        if (this.implicitLocationContext) {
            return this.implicitLocationContext;
        }

        const [activeLocationRows, explicitStaffLocationRows, explicitStaffContentRows] =
            await Promise.all([
                db
                    .select({ id: locations.id })
                    .from(locations)
                    .where(and(eq(locations.isActive, 1), isNotNull(locations.slug))),
                loadRelationshipSource(
                    'staff_locations.implicit_probe',
                    () =>
                        db
                            .select({ id: staffLocations.id })
                            .from(staffLocations)
                            .where(eq(staffLocations.isActive, 1))
                            .limit(1),
                    []
                ),
                loadRelationshipSource(
                    'content_locations.staff.implicit_probe',
                    () =>
                        db
                            .select({ id: contentLocations.id })
                            .from(contentLocations)
                            .where(
                                and(
                                    eq(contentLocations.entityType, 'staff'),
                                    eq(contentLocations.isDeleted, 0)
                                )
                            )
                            .limit(1),
                    []
                ),
            ]);

        this.implicitLocationContext = {
            activeLocationIds: activeLocationRows.map((row) => row.id),
            hasExplicitStaffLocationLinks:
                explicitStaffLocationRows.length > 0 || explicitStaffContentRows.length > 0,
        };

        return this.implicitLocationContext;
    }

    /** When staff_locations/content_locations staff links are absent, infer clinic-wide staff for sole locations. */
    private async canInferStaffAtLocations(locationIds: number[]): Promise<boolean> {
        const context = await this.loadImplicitLocationContext();
        if (context.hasExplicitStaffLocationLinks || context.activeLocationIds.length === 0) {
            return false;
        }
        if (locationIds.length === 0) {
            return false;
        }

        if (context.activeLocationIds.length === 1) {
            return locationIds.includes(context.activeLocationIds[0]!);
        }

        // Single target city selected for marketing pages — clinic-wide staff/procedure inference.
        if (locationIds.length === 1) {
            return true;
        }

        const activeLocationSet = new Set(context.activeLocationIds);
        return (
            locationIds.length === context.activeLocationIds.length &&
            locationIds.every((id) => activeLocationSet.has(id))
        );
    }

    private pairKey(a: number, b: number): string {
        return `${a}:${b}`;
    }

    /** Merges relationship-map edges with live DB resolution (same sources as getFilteredOptions). */
    private async buildValidProcedureLocationPairs(
        procedureIds: number[],
        locationIds: number[],
        relationships: RelationshipMap,
        allowFullCrossProduct: boolean
    ): Promise<Set<string>> {
        const valid = new Set<string>();
        if (procedureIds.length === 0 || locationIds.length === 0) {
            return valid;
        }

        if (allowFullCrossProduct) {
            for (const procedureId of procedureIds) {
                for (const locationId of locationIds) {
                    valid.add(this.pairKey(procedureId, locationId));
                }
            }
            return valid;
        }

        const procedureIdSet = new Set(procedureIds);
        const locationIdSet = new Set(locationIds);

        for (const procedureId of procedureIds) {
            const mappedLocations = relationships.procedureLocations.get(procedureId);
            if (mappedLocations) {
                for (const locationId of mappedLocations) {
                    if (locationIdSet.has(locationId)) {
                        valid.add(this.pairKey(procedureId, locationId));
                    }
                }
            }
        }

        for (const locationId of locationIds) {
            const linkedProcedureIds = await this.queryProcedureIdsLinkedToLocations([locationId]);
            for (const procedureId of linkedProcedureIds) {
                if (procedureIdSet.has(procedureId)) {
                    valid.add(this.pairKey(procedureId, locationId));
                }
            }
        }

        return valid;
    }

    private async buildValidDoctorProcedurePairs(
        doctorIds: number[],
        procedureIds: number[],
        relationships: RelationshipMap
    ): Promise<Set<string>> {
        const valid = new Set<string>();
        if (doctorIds.length === 0 || procedureIds.length === 0) {
            return valid;
        }

        const procedureIdSet = new Set(procedureIds);

        for (const doctorId of doctorIds) {
            const mapped = relationships.doctorProcedures.get(doctorId);
            if (mapped) {
                for (const procedureId of mapped) {
                    if (procedureIdSet.has(procedureId)) {
                        valid.add(this.pairKey(doctorId, procedureId));
                    }
                }
            }
        }

        for (const doctorId of doctorIds) {
            const linked = await this.queryProcedureIdsForDoctors([doctorId]);
            for (const procedureId of linked) {
                if (procedureIdSet.has(procedureId)) {
                    valid.add(this.pairKey(doctorId, procedureId));
                }
            }
        }

        return valid;
    }

    private async buildValidDoctorLocationPairs(
        doctorIds: number[],
        locationIds: number[],
        relationships: RelationshipMap
    ): Promise<Set<string>> {
        const valid = new Set<string>();
        if (doctorIds.length === 0 || locationIds.length === 0) {
            return valid;
        }

        const doctorIdSet = new Set(doctorIds);

        for (const doctorId of doctorIds) {
            const mapped = relationships.doctorLocations.get(doctorId);
            if (mapped) {
                for (const locationId of mapped) {
                    if (locationIds.includes(locationId)) {
                        valid.add(this.pairKey(doctorId, locationId));
                    }
                }
            }
        }

        for (const locationId of locationIds) {
            const linkedDoctorIds = await this.queryDoctorIdsLinkedToLocations([locationId]);
            for (const doctorId of linkedDoctorIds) {
                if (doctorIdSet.has(doctorId)) {
                    valid.add(this.pairKey(doctorId, locationId));
                }
            }
        }

        return valid;
    }

    private combinationPassesRelationshipChecks(
        combination: Partial<SeoCombination>,
        validProcedureLocation: Set<string>,
        validDoctorProcedure: Set<string>,
        validDoctorLocation: Set<string>
    ): boolean {
        const { procedure, location, doctor } = combination;

        if (procedure && location) {
            if (!validProcedureLocation.has(this.pairKey(procedure.id, location.id))) {
                return false;
            }
        }

        if (doctor && procedure) {
            if (!validDoctorProcedure.has(this.pairKey(doctor.id, procedure.id))) {
                return false;
            }
        }

        if (doctor && location) {
            if (!validDoctorLocation.has(this.pairKey(doctor.id, location.id))) {
                return false;
            }
        }

        return true;
    }

    private async queryImplicitStaffIdsWithProcedureAssignments(
        requireDoctor: boolean
    ): Promise<number[]> {
        const linked = new Set<number>();

        const staffFilter = requireDoctor
            ? and(eq(staff.isActive, 1), eq(staff.isDoctor, 1), isNotNull(staff.slug))
            : eq(staff.isActive, 1);

        const [fromJunction, activeProcedures] = await Promise.all([
            loadRelationshipSource(
                'implicit.staff_procedures',
                () =>
                    db
                        .selectDistinct({ staffId: staffProcedures.staffId })
                        .from(staffProcedures)
                        .innerJoin(staff, eq(staffProcedures.staffId, staff.id))
                        .where(staffFilter),
                []
            ),
            loadRelationshipSource(
                'implicit.procedures.staff_ids',
                () =>
                    db
                        .select({
                            staffIds: procedures.staffIds,
                        })
                        .from(procedures)
                        .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
                []
            ),
        ]);

        for (const row of fromJunction) {
            linked.add(row.staffId);
        }

        for (const row of activeProcedures) {
            for (const staffId of parseProcedureStaffIds(row.staffIds)) {
                linked.add(staffId);
            }
        }

        if (!requireDoctor || linked.size === 0) {
            return [...linked];
        }

        const doctorRows = await loadRelationshipSource(
            'implicit.doctor_filter',
            () =>
                db
                    .select({ id: staff.id })
                    .from(staff)
                    .where(
                        and(
                            inArray(staff.id, [...linked]),
                            eq(staff.isActive, 1),
                            eq(staff.isDoctor, 1),
                            isNotNull(staff.slug)
                        )
                    ),
            []
        );

        return doctorRows.map((row) => row.id);
    }

    /** Staff at locations via staff_locations junction and content_locations (entityType staff). */
    private async queryStaffIdsAtLocations(locationIds: number[]): Promise<number[]> {
        if (locationIds.length === 0) return [];

        const linked = new Set<number>();

        const [fromStaffLocations, fromContentStaff] = await Promise.all([
            loadRelationshipSource(
                'staff_locations',
                () =>
                    db
                        .selectDistinct({ staffId: staffLocations.staffId })
                        .from(staffLocations)
                        .innerJoin(staff, eq(staffLocations.staffId, staff.id))
                        .where(
                            and(
                                inArray(staffLocations.locationId, locationIds),
                                eq(staffLocations.isActive, 1),
                                eq(staff.isActive, 1)
                            )
                        ),
                []
            ),
            loadRelationshipSource(
                'content_locations.staff',
                () =>
                    db
                        .selectDistinct({ staffId: contentLocations.entityId })
                        .from(contentLocations)
                        .innerJoin(
                            staff,
                            and(eq(contentLocations.entityId, staff.id), eq(staff.isActive, 1))
                        )
                        .where(
                            and(
                                eq(contentLocations.entityType, 'staff'),
                                inArray(contentLocations.locationId, locationIds),
                                eq(contentLocations.isDeleted, 0)
                            )
                        ),
                []
            ),
        ]);

        for (const row of [...fromStaffLocations, ...fromContentStaff]) {
            linked.add(row.staffId);
        }

        if (linked.size === 0 && (await this.canInferStaffAtLocations(locationIds))) {
            for (const staffId of await this.queryImplicitStaffIdsWithProcedureAssignments(false)) {
                linked.add(staffId);
            }
        }

        return [...linked];
    }

    /** Procedures linked to staff via staff_procedures and procedures.staffIds JSON. */
    private async queryProcedureIdsForStaff(staffIds: number[]): Promise<number[]> {
        if (staffIds.length === 0) return [];

        const linked = new Set<number>();
        const staffIdSet = new Set(staffIds);

        const [fromJunction, activeProcedures] = await Promise.all([
            loadRelationshipSource(
                'staff_procedures',
                () =>
                    db
                        .selectDistinct({ procedureId: staffProcedures.procedureId })
                        .from(staffProcedures)
                        .innerJoin(procedures, eq(staffProcedures.procedureId, procedures.id))
                        .innerJoin(staff, eq(staffProcedures.staffId, staff.id))
                        .where(
                            and(
                                inArray(staffProcedures.staffId, staffIds),
                                eq(procedures.isActive, 1),
                                eq(staff.isActive, 1),
                                isNotNull(procedures.slug)
                            )
                        ),
                []
            ),
            loadRelationshipSource(
                'procedures.staff_ids',
                () =>
                    db
                        .select({
                            procedureId: procedures.id,
                            staffIds: procedures.staffIds,
                        })
                        .from(procedures)
                        .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
                []
            ),
        ]);

        for (const row of fromJunction) {
            linked.add(row.procedureId);
        }

        for (const row of activeProcedures) {
            for (const staffId of parseProcedureStaffIds(row.staffIds)) {
                if (staffIdSet.has(staffId)) {
                    linked.add(row.procedureId);
                    break;
                }
            }
        }

        return [...linked];
    }

    private async queryProcedureIdsForDoctors(doctorIds: number[]): Promise<number[]> {
        return this.queryProcedureIdsForStaff(doctorIds);
    }

    /** Live DB resolution when the cached map has no edges for selected locations. */
    private async queryProcedureIdsLinkedToLocations(locationIds: number[]): Promise<number[]> {
        if (locationIds.length === 0) return [];

        const linked = new Set<number>();

        const [fromContent, fromStaffBridge, fromPriceCatalog, fromLandingPages, staffAtLocations] =
            await Promise.all([
                loadRelationshipSource(
                    'content_locations.procedure',
                    () =>
                        db
                            .selectDistinct({ id: procedures.id })
                            .from(procedures)
                            .innerJoin(
                                contentLocations,
                                and(
                                    eq(contentLocations.entityType, 'procedure'),
                                    eq(contentLocations.entityId, procedures.id),
                                    inArray(contentLocations.locationId, locationIds),
                                    eq(contentLocations.isDeleted, 0)
                                )
                            )
                            .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
                    []
                ),
                loadRelationshipSource(
                    'location_procedures.staff_bridge',
                    () =>
                        db
                            .selectDistinct({ id: procedures.id })
                            .from(procedures)
                            .innerJoin(staffProcedures, eq(staffProcedures.procedureId, procedures.id))
                            .innerJoin(
                                staffLocations,
                                and(
                                    eq(staffLocations.staffId, staffProcedures.staffId),
                                    inArray(staffLocations.locationId, locationIds),
                                    eq(staffLocations.isActive, 1)
                                )
                            )
                            .innerJoin(staff, eq(staff.id, staffProcedures.staffId))
                            .where(
                                and(
                                    eq(procedures.isActive, 1),
                                    eq(staff.isActive, 1),
                                    isNotNull(procedures.slug)
                                )
                            ),
                    []
                ),
                loadRelationshipSource(
                    'location_procedures.price_catalog',
                    () =>
                        db
                            .selectDistinct({ id: procedures.id })
                            .from(procedures)
                            .innerJoin(
                                priceCatalogEntries,
                                and(
                                    eq(priceCatalogEntries.procedureId, procedures.id),
                                    eq(priceCatalogEntries.isActive, 1)
                                )
                            )
                            .innerJoin(
                                priceCatalogEntryStaff,
                                eq(
                                    priceCatalogEntryStaff.priceCatalogEntryId,
                                    priceCatalogEntries.id
                                )
                            )
                            .innerJoin(
                                staffLocations,
                                and(
                                    eq(staffLocations.staffId, priceCatalogEntryStaff.staffId),
                                    inArray(staffLocations.locationId, locationIds),
                                    eq(staffLocations.isActive, 1)
                                )
                            )
                            .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
                    []
                ),
                loadRelationshipSource(
                    'doctor_procedure_landing_pages',
                    () =>
                        db
                            .selectDistinct({ id: procedures.id })
                            .from(procedures)
                            .innerJoin(
                                doctorProcedureLandingPages,
                                and(
                                    eq(doctorProcedureLandingPages.procedureId, procedures.id),
                                    inArray(doctorProcedureLandingPages.locationId, locationIds),
                                    eq(doctorProcedureLandingPages.isDeleted, 0)
                                )
                            )
                            .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug))),
                    []
                ),
                loadRelationshipSource(
                    'location_staff_ids',
                    () => this.queryStaffIdsAtLocations(locationIds),
                    []
                ),
            ]);

        for (const row of [
            ...fromContent,
            ...fromStaffBridge,
            ...fromPriceCatalog,
            ...fromLandingPages,
        ]) {
            linked.add(row.id);
        }

        const fromStaffAssignments = await loadRelationshipSource(
            'location_procedures.staff_assignments',
            () => this.queryProcedureIdsForStaff(staffAtLocations),
            []
        );
        for (const id of fromStaffAssignments) {
            linked.add(id);
        }

        if (linked.size === 0 && (await this.canInferStaffAtLocations(locationIds))) {
            for (const id of await this.queryProcedureIdsForStaff(
                await this.queryImplicitStaffIdsWithProcedureAssignments(false)
            )) {
                linked.add(id);
            }
        }

        return [...linked];
    }

    private async queryDoctorIdsLinkedToLocations(locationIds: number[]): Promise<number[]> {
        if (locationIds.length === 0) return [];

        const linked = new Set<number>();

        const [fromStaffLocations, fromContentStaff] = await Promise.all([
            loadRelationshipSource(
                'location_doctors.staff_locations',
                () =>
                    db
                        .selectDistinct({ id: staff.id })
                        .from(staff)
                        .innerJoin(
                            staffLocations,
                            and(
                                eq(staffLocations.staffId, staff.id),
                                inArray(staffLocations.locationId, locationIds),
                                eq(staffLocations.isActive, 1)
                            )
                        )
                        .where(
                            and(eq(staff.isActive, 1), eq(staff.isDoctor, 1), isNotNull(staff.slug))
                        ),
                []
            ),
            loadRelationshipSource(
                'location_doctors.content_locations',
                () =>
                    db
                        .selectDistinct({ id: staff.id })
                        .from(staff)
                        .innerJoin(
                            contentLocations,
                            and(
                                eq(contentLocations.entityType, 'staff'),
                                eq(contentLocations.entityId, staff.id),
                                inArray(contentLocations.locationId, locationIds),
                                eq(contentLocations.isDeleted, 0)
                            )
                        )
                        .where(
                            and(eq(staff.isActive, 1), eq(staff.isDoctor, 1), isNotNull(staff.slug))
                        ),
                []
            ),
        ]);

        for (const row of [...fromStaffLocations, ...fromContentStaff]) {
            linked.add(row.id);
        }

        if (linked.size === 0 && (await this.canInferStaffAtLocations(locationIds))) {
            for (const id of await this.queryImplicitStaffIdsWithProcedureAssignments(true)) {
                linked.add(id);
            }
        }

        return [...linked];
    }

    private collectIdsFromMapForLocations(
        relationships: RelationshipMap,
        locationIds: number[],
        type: 'procedure' | 'doctor'
    ): Set<number> {
        const result = new Set<number>();

        for (const locationId of locationIds) {
            if (type === 'procedure') {
                relationships.locationProcedures
                    .get(locationId)
                    ?.forEach((id) => result.add(id));

                for (const [doctorId, doctorLocationIds] of relationships.doctorLocations.entries()) {
                    if (!doctorLocationIds.has(locationId)) continue;
                    relationships.doctorProcedures
                        .get(doctorId)
                        ?.forEach((id) => result.add(id));
                }
            } else {
                for (const [doctorId, doctorLocationIds] of relationships.doctorLocations.entries()) {
                    if (doctorLocationIds.has(locationId)) {
                        result.add(doctorId);
                    }
                }
            }
        }

        return result;
    }

    async getEntityOptions(type: BaseDimension): Promise<EntityOption[]> {
        try {
            switch (type) {
                case 'location': {
                    log.info('Fetching location entities for SEO combinations');
                    const locationRows = await db
                        .select({
                            id: locations.id,
                            name: locations.name,
                            slug: locations.slug,
                        })
                        .from(locations)
                        .where(and(eq(locations.isActive, 1), isNotNull(locations.slug)))
                        .orderBy(locations.orderIndex, locations.name);

                    return locationRows.map((row) => ({
                        ...row,
                        slug: row.slug,
                        type: 'location' as const,
                    }));
                }

                case 'procedure': {
                    log.info('Fetching procedure entities for SEO combinations');
                    const procedureRows = await db
                        .select({
                            id: procedures.id,
                            name: procedures.name,
                            slug: procedures.slug,
                        })
                        .from(procedures)
                        .where(and(eq(procedures.isActive, 1), isNotNull(procedures.slug)))
                        .orderBy(procedures.orderIndex, procedures.name);

                    return procedureRows.map((row) => ({
                        ...row,
                        slug: row.slug,
                        type: 'procedure' as const,
                    }));
                }

                case 'doctor': {
                    log.info('Fetching doctor entities for SEO combinations');
                    const doctorRows = await db
                        .select({
                            id: staff.id,
                            name: staff.name,
                            slug: staff.slug,
                        })
                        .from(staff)
                        .where(
                            and(
                                eq(staff.isActive, 1),
                                eq(staff.isDoctor, 1),
                                isNotNull(staff.slug)
                            )
                        )
                        .orderBy(staff.orderIndex, staff.name);

                    return doctorRows.map((row) => ({
                        ...row,
                        slug: row.slug!,
                        type: 'doctor' as const,
                    }));
                }

                default:
                    throw new Error(`Unknown entity type: ${type}`);
            }
        } catch (error) {
            log.error('Database error in getEntityOptions', {
                type,
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
            });
            throw new Error(
                `Failed to fetch ${type} entities: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    async getFilteredOptions(
        type: BaseDimension,
        baseDimension: BaseDimension,
        selectedBaseIds: number[]
    ): Promise<EntityOption[]> {
        if (selectedBaseIds.length === 0) {
            return this.getEntityOptions(type);
        }

        try {
            return await this.resolveFilteredOptions(type, baseDimension, selectedBaseIds);
        } catch (error) {
            if (isSchemaCompatibilityError(error)) {
                log.info('Filtered SEO entity options unavailable (schema not migrated)', {
                    type,
                    baseDimension,
                    selectedBaseIdsCount: selectedBaseIds.length,
                    error: error instanceof Error ? error.message : String(error),
                });
                return [];
            }

            log.error('Database error in getFilteredOptions', {
                type,
                baseDimension,
                selectedBaseIdsCount: selectedBaseIds.length,
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
            });
            throw new Error(
                `Failed to fetch ${type} entities: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    private async resolveFilteredOptions(
        type: BaseDimension,
        baseDimension: BaseDimension,
        selectedBaseIds: number[]
    ): Promise<EntityOption[]> {
        const relationships = await this.buildRelationshipMap();

        switch (`${baseDimension}->${type}`) {
            case 'location->procedure': {
                const availableProcedureIds = this.collectIdsFromMapForLocations(
                    relationships,
                    selectedBaseIds,
                    'procedure'
                );

                const queriedIds = await this.queryProcedureIdsLinkedToLocations(selectedBaseIds);
                for (const id of queriedIds) {
                    availableProcedureIds.add(id);
                }

                return availableProcedureIds.size > 0
                    ? db
                        .select({
                            id: procedures.id,
                            name: procedures.name,
                            slug: procedures.slug,
                        })
                        .from(procedures)
                        .where(
                            and(
                                eq(procedures.isActive, 1),
                                inArray(procedures.id, Array.from(availableProcedureIds))
                            )
                        )
                        .orderBy(procedures.orderIndex, procedures.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'procedure' as const }))
                        )
                    : [];
            }

            case 'location->doctor': {
                const availableDoctorIds = this.collectIdsFromMapForLocations(
                    relationships,
                    selectedBaseIds,
                    'doctor'
                );

                const queriedDoctorIds = await this.queryDoctorIdsLinkedToLocations(selectedBaseIds);
                for (const id of queriedDoctorIds) {
                    availableDoctorIds.add(id);
                }

                return availableDoctorIds.size > 0
                    ? db
                        .select({
                            id: staff.id,
                            name: staff.name,
                            slug: staff.slug,
                        })
                        .from(staff)
                        .where(
                            and(
                                eq(staff.isActive, 1),
                                eq(staff.isDoctor, 1),
                                inArray(staff.id, Array.from(availableDoctorIds))
                            )
                        )
                        .orderBy(staff.orderIndex, staff.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'doctor' as const }))
                        )
                    : [];
            }

            case 'procedure->doctor': {
                const doctorIdsForProcedures = new Set<number>();
                for (const procedureId of selectedBaseIds) {
                    relationships.procedureDoctors
                        .get(procedureId)
                        ?.forEach((id) => doctorIdsForProcedures.add(id));
                }

                if (doctorIdsForProcedures.size === 0) {
                    const fromStaff = await loadRelationshipSource(
                        'procedure_doctors.staff_procedures',
                        () =>
                            db
                                .selectDistinct({ staffId: staffProcedures.staffId })
                                .from(staffProcedures)
                                .innerJoin(staff, eq(staffProcedures.staffId, staff.id))
                                .where(
                                    and(
                                        inArray(staffProcedures.procedureId, selectedBaseIds),
                                        eq(staff.isActive, 1),
                                        eq(staff.isDoctor, 1)
                                    )
                                ),
                        []
                    );
                    for (const row of fromStaff) {
                        doctorIdsForProcedures.add(row.staffId);
                    }
                }

                return doctorIdsForProcedures.size > 0
                    ? db
                        .select({
                            id: staff.id,
                            name: staff.name,
                            slug: staff.slug,
                        })
                        .from(staff)
                        .where(
                            and(
                                eq(staff.isActive, 1),
                                eq(staff.isDoctor, 1),
                                inArray(staff.id, Array.from(doctorIdsForProcedures))
                            )
                        )
                        .orderBy(staff.orderIndex, staff.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'doctor' as const }))
                        )
                    : [];
            }

            case 'procedure->location': {
                const locationIdsForProcedures = new Set<number>();
                for (const procedureId of selectedBaseIds) {
                    relationships.procedureLocations
                        .get(procedureId)
                        ?.forEach((id) => locationIdsForProcedures.add(id));

                    const doctors = relationships.procedureDoctors.get(procedureId);
                    if (doctors) {
                        for (const doctorId of doctors) {
                            relationships.doctorLocations
                                .get(doctorId)
                                ?.forEach((id) => locationIdsForProcedures.add(id));
                        }
                    }
                }

                if (locationIdsForProcedures.size === 0) {
                    const [fromContent, fromStaffBridge] = await Promise.all([
                        loadRelationshipSource(
                            'procedure_locations.content_locations',
                            () =>
                                db
                                    .selectDistinct({ locationId: contentLocations.locationId })
                                    .from(contentLocations)
                                    .where(
                                        and(
                                            eq(contentLocations.entityType, 'procedure'),
                                            inArray(contentLocations.entityId, selectedBaseIds),
                                            eq(contentLocations.isDeleted, 0)
                                        )
                                    ),
                            []
                        ),
                        loadRelationshipSource(
                            'procedure_locations.staff_bridge',
                            () =>
                                db
                                    .selectDistinct({ locationId: staffLocations.locationId })
                                    .from(staffProcedures)
                                    .innerJoin(
                                        staffLocations,
                                        and(
                                            eq(staffLocations.staffId, staffProcedures.staffId),
                                            eq(staffLocations.isActive, 1)
                                        )
                                    )
                                    .innerJoin(locations, eq(staffLocations.locationId, locations.id))
                                    .where(
                                        and(
                                            inArray(staffProcedures.procedureId, selectedBaseIds),
                                            eq(locations.isActive, 1)
                                        )
                                    ),
                            []
                        ),
                    ]);
                    for (const row of [...fromContent, ...fromStaffBridge]) {
                        locationIdsForProcedures.add(row.locationId);
                    }
                }

                return locationIdsForProcedures.size > 0
                    ? db
                        .select({
                            id: locations.id,
                            name: locations.name,
                            slug: locations.slug,
                        })
                        .from(locations)
                        .where(
                            and(
                                eq(locations.isActive, 1),
                                inArray(locations.id, Array.from(locationIdsForProcedures))
                            )
                        )
                        .orderBy(locations.orderIndex, locations.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'location' as const }))
                        )
                    : [];
            }

            case 'doctor->procedure': {
                const procedureIdsForDoctors = new Set<number>();
                for (const doctorId of selectedBaseIds) {
                    relationships.doctorProcedures
                        .get(doctorId)
                        ?.forEach((id) => procedureIdsForDoctors.add(id));
                }

                const queriedProcedureIds = await this.queryProcedureIdsForDoctors(selectedBaseIds);
                for (const id of queriedProcedureIds) {
                    procedureIdsForDoctors.add(id);
                }

                return procedureIdsForDoctors.size > 0
                    ? db
                        .select({
                            id: procedures.id,
                            name: procedures.name,
                            slug: procedures.slug,
                        })
                        .from(procedures)
                        .where(
                            and(
                                eq(procedures.isActive, 1),
                                inArray(procedures.id, Array.from(procedureIdsForDoctors))
                            )
                        )
                        .orderBy(procedures.orderIndex, procedures.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'procedure' as const }))
                        )
                    : [];
            }

            case 'doctor->location': {
                const locationIdsForDoctors = new Set<number>();
                for (const doctorId of selectedBaseIds) {
                    relationships.doctorLocations
                        .get(doctorId)
                        ?.forEach((id) => locationIdsForDoctors.add(id));
                }

                if (locationIdsForDoctors.size === 0) {
                    const [fromStaffLocations, fromContentStaff] = await Promise.all([
                        loadRelationshipSource(
                            'doctor_locations.staff_locations',
                            () =>
                                db
                                    .selectDistinct({ locationId: staffLocations.locationId })
                                    .from(staffLocations)
                                    .innerJoin(locations, eq(staffLocations.locationId, locations.id))
                                    .where(
                                        and(
                                            inArray(staffLocations.staffId, selectedBaseIds),
                                            eq(staffLocations.isActive, 1),
                                            eq(locations.isActive, 1)
                                        )
                                    ),
                            []
                        ),
                        loadRelationshipSource(
                            'doctor_locations.content_locations',
                            () =>
                                db
                                    .selectDistinct({ locationId: contentLocations.locationId })
                                    .from(contentLocations)
                                    .innerJoin(
                                        locations,
                                        eq(contentLocations.locationId, locations.id)
                                    )
                                    .where(
                                        and(
                                            eq(contentLocations.entityType, 'staff'),
                                            inArray(contentLocations.entityId, selectedBaseIds),
                                            eq(contentLocations.isDeleted, 0),
                                            eq(locations.isActive, 1)
                                        )
                                    ),
                            []
                        ),
                    ]);
                    for (const row of [...fromStaffLocations, ...fromContentStaff]) {
                        locationIdsForDoctors.add(row.locationId);
                    }
                }

                return locationIdsForDoctors.size > 0
                    ? db
                        .select({
                            id: locations.id,
                            name: locations.name,
                            slug: locations.slug,
                        })
                        .from(locations)
                        .where(
                            and(
                                eq(locations.isActive, 1),
                                inArray(locations.id, Array.from(locationIdsForDoctors))
                            )
                        )
                        .orderBy(locations.orderIndex, locations.name)
                        .then((rows) =>
                            rows.map((row) => ({ ...row, slug: row.slug!, type: 'location' as const }))
                        )
                    : [];
            }

            default:
                return this.getEntityOptions(type);
        }
    }

    async generateCombinations(config: CombinationConfig): Promise<SeoCombination[]> {
        const allowFullCrossProduct = config.allowFullCrossProduct === true;
        const relationships = await this.buildRelationshipMap();

        const baseEntities = await Promise.all(
            config.selectedEntities.map(async (id) => {
                const options = await this.getEntityOptions(config.baseDimension);
                return options.find((opt) => opt.id === id);
            })
        ).then((entities) => entities.filter(Boolean) as EntityOption[]);

        if (baseEntities.length === 0) {
            return [];
        }

        let procedures: EntityOption[] = [];
        let locations: EntityOption[] = [];
        let doctors: EntityOption[] = [];

        switch (config.baseDimension) {
            case 'location':
                locations = baseEntities;
                break;
            case 'procedure':
                procedures = baseEntities;
                break;
            case 'doctor':
                doctors = baseEntities;
                break;
        }

        if (config.addProcedures && config.baseDimension !== 'procedure') {
            let linkedProcedures = await this.getFilteredOptions(
                'procedure',
                config.baseDimension,
                config.selectedEntities
            );

            if (linkedProcedures.length === 0 && allowFullCrossProduct) {
                linkedProcedures = await this.getEntityOptions('procedure');
            }

            procedures =
                config.selectedProcedures.length > 0
                    ? this.filterEntitiesBySelection(linkedProcedures, config.selectedProcedures)
                    : linkedProcedures;
        }

        if (config.addLocations && config.baseDimension !== 'location') {
            let linkedLocations = await this.getFilteredOptions(
                'location',
                config.baseDimension,
                config.selectedEntities
            );

            if (linkedLocations.length === 0 && allowFullCrossProduct && config.baseDimension === 'procedure') {
                linkedLocations = await this.getEntityOptions('location');
            }

            locations =
                config.selectedLocations.length > 0
                    ? this.filterEntitiesBySelection(linkedLocations, config.selectedLocations)
                    : linkedLocations;
        }

        if (config.addDoctors && config.baseDimension !== 'doctor') {
            const linkedDoctors = await this.getFilteredOptions(
                'doctor',
                config.baseDimension,
                config.selectedEntities
            );
            doctors = this.filterEntitiesBySelection(linkedDoctors, config.selectedDoctors);
        }

        const entitySets: EntityOption[][] = [];
        if (procedures.length > 0) entitySets.push(procedures);
        if (locations.length > 0) entitySets.push(locations);
        if (doctors.length > 0) entitySets.push(doctors);

        if (entitySets.length === 0) {
            return [];
        }

        const procedureIds = procedures.map((p) => p.id);
        const locationIds = locations.map((l) => l.id);
        const doctorIds = doctors.map((d) => d.id);

        const [validProcedureLocation, validDoctorProcedure, validDoctorLocation] = await Promise.all([
            this.buildValidProcedureLocationPairs(
                procedureIds,
                locationIds,
                relationships,
                allowFullCrossProduct
            ),
            this.buildValidDoctorProcedurePairs(doctorIds, procedureIds, relationships),
            this.buildValidDoctorLocationPairs(doctorIds, locationIds, relationships),
        ]);

        const generateCombination = (indices: number[]): SeoCombination | null => {
            const combination: Partial<SeoCombination> = {};

            if (procedures.length > 0) {
                combination.procedure = procedures[indices[0]];
            }
            if (locations.length > 0) {
                combination.location = locations[indices[procedures.length > 0 ? 1 : 0]];
            }
            if (doctors.length > 0) {
                combination.doctor =
                    doctors[
                        indices[(procedures.length > 0 ? 1 : 0) + (locations.length > 0 ? 1 : 0)]
                    ];
            }

            if (
                !this.combinationPassesRelationshipChecks(
                    combination,
                    validProcedureLocation,
                    validDoctorProcedure,
                    validDoctorLocation
                )
            ) {
                return null;
            }

            const { titleTemplate, descriptionTemplate } = this.generateTemplates(combination);
            const canonicalUrl = this.generateCanonicalUrl(combination);

            return {
                ...combination,
                titleTemplate,
                descriptionTemplate,
                canonicalUrl,
            } as SeoCombination;
        };

        const cartesianProduct = (
            sets: EntityOption[][],
            index = 0,
            current: number[] = []
        ): SeoCombination[] => {
            if (index === sets.length) {
                const combination = generateCombination(current);
                return combination ? [combination] : [];
            }

            const results: SeoCombination[] = [];
            for (let i = 0; i < sets[index].length; i++) {
                results.push(...cartesianProduct(sets, index + 1, [...current, i]));
            }
            return results;
        };

        return cartesianProduct(entitySets);
    }

    private filterEntitiesBySelection(
        entities: EntityOption[],
        selectedIds: number[]
    ): EntityOption[] {
        if (selectedIds.length === 0) {
            return [];
        }

        const selectedIdSet = new Set(selectedIds);
        return entities.filter((entity) => selectedIdSet.has(entity.id));
    }

    private generateTemplates(combination: Partial<SeoCombination>): {
        titleTemplate: string;
        descriptionTemplate: string;
    } {
        const parts: string[] = [];
        const descriptionParts: string[] = [];

        if (combination.procedure) {
            parts.push(combination.procedure.name);
            descriptionParts.push(combination.procedure.name);
        }

        if (combination.location) {
            parts.push(`in ${combination.location.name}`);
            descriptionParts.push(`available in ${combination.location.name}`);
        }

        if (combination.doctor) {
            parts.push(`– ${combination.doctor.name}`);
            descriptionParts.push(`performed by ${combination.doctor.name}`);
        }

        const titleTemplate = parts.join(' ');
        const descriptionTemplate = `${descriptionParts.join('. ')}. Book your consultation today.`;

        return { titleTemplate, descriptionTemplate };
    }

    private generateCanonicalUrl(combination: Partial<SeoCombination>): string {
        const { procedure, location, doctor } = combination;

        if (procedure && location) {
            return buildCanonicalUrl('procedure', procedure.slug, location.slug);
        }

        if (doctor && location) {
            return buildCanonicalUrl('staff', doctor.slug, location.slug);
        }

        if (procedure) {
            return `${buildCanonicalUrl('procedure', procedure.slug, location?.slug ?? '')}`.replace(/\/$/, '');
        }

        return '/';
    }

    async previewCombinations(config: CombinationConfig): Promise<CombinationPreview> {
        const combinations = await this.generateCombinations(config);
        const total = combinations.length;

        const warnings: string[] = [];
        if (config.allowFullCrossProduct) {
            warnings.push(
                'Full cross-product mode: every selected procedure × location pair will be generated (legacy parity). Review volume before confirming.'
            );
        }
        if (total === 0) {
            warnings.push(
                'No valid combinations match the current selection and relationship rules. Enable full cross-product for location × procedure, or link staff/locations in Staff and Procedures settings.'
            );
        }
        if (total > this.PERFORMANCE_THRESHOLDS.critical) {
            warnings.push(`Critical: ${total} pages will be generated. Consider narrowing your filters.`);
        } else if (total > this.PERFORMANCE_THRESHOLDS.warning) {
            warnings.push(`Warning: ${total} pages will be generated. This may impact performance.`);
        }

        // Generate up to 5 examples
        const examples = combinations.slice(0, 5);

        return {
            totalCombinations: total,
            examples,
            warnings,
            performanceThreshold: this.PERFORMANCE_THRESHOLDS,
        };
    }

    clearCache(): void {
        this.relationshipCache = null;
        this.implicitLocationContext = null;
    }
}

// Singleton instance
export const seoCombinationEngine = new SeoCombinationEngine();
