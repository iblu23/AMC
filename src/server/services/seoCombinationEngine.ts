import { db } from '@/db/drizzle';
import {
    locations,
    procedures,
    staff,
    staffProcedures,
    staffLocations,
} from '@/db/schema';
import { and, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

export type BaseDimension = 'location' | 'procedure' | 'doctor';

export interface EntityOption {
    id: number;
    name: string;
    slug: string;
    type: BaseDimension;
}

export interface CombinationConfig {
    baseDimension: BaseDimension;
    selectedEntities: number[];
    addProcedures: boolean;
    addLocations: boolean;
    addDoctors: boolean;
}

export interface SeoCombination {
    location?: EntityOption;
    procedure?: EntityOption;
    doctor?: EntityOption;
    titleTemplate: string;
    descriptionTemplate: string;
    canonicalUrl: string;
}

export interface CombinationPreview {
    totalCombinations: number;
    examples: SeoCombination[];
    warnings: string[];
    performanceThreshold: {
        warning: number;
        critical: number;
    };
}

interface RelationshipMap {
    doctorProcedures: Map<number, Set<number>>; // doctorId -> procedureIds
    doctorLocations: Map<number, Set<number>>; // doctorId -> locationIds
    procedureDoctors: Map<number, Set<number>>; // procedureId -> doctorIds
}

class SeoCombinationEngine {
    private relationshipCache: RelationshipMap | null = null;
    private readonly PERFORMANCE_THRESHOLDS = {
        warning: 500,
        critical: 2000,
    } as const;

    async buildRelationshipMap(): Promise<RelationshipMap> {
        if (this.relationshipCache) {
            return this.relationshipCache;
        }

        log.info('Building SEO combination relationship map');

        // Fetch doctor-procedure relationships
        const doctorProcedures = await db
            .select({
                doctorId: staffProcedures.staffId,
                procedureId: staffProcedures.procedureId,
            })
            .from(staffProcedures)
            .innerJoin(staff, eq(staffProcedures.staffId, staff.id))
            .innerJoin(procedures, eq(staffProcedures.procedureId, procedures.id))
            .where(
                and(
                    eq(staff.isActive, 1),
                    eq(staff.isDoctor, 1),
                    eq(procedures.isActive, 1)
                )
            );

        // Fetch doctor-location relationships
        const doctorLocations = await db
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
                    eq(staff.isDoctor, 1),
                    eq(locations.isActive, 1),
                    eq(staffLocations.isActive, 1)
                )
            );

        // Build relationship maps
        const relationshipMap: RelationshipMap = {
            doctorProcedures: new Map(),
            doctorLocations: new Map(),
            procedureDoctors: new Map(),
        };

        // Populate doctor-procedures map
        for (const rel of doctorProcedures) {
            if (!relationshipMap.doctorProcedures.has(rel.doctorId)) {
                relationshipMap.doctorProcedures.set(rel.doctorId, new Set());
            }
            relationshipMap.doctorProcedures.get(rel.doctorId)!.add(rel.procedureId);

            // Populate reverse procedure-doctors map
            if (!relationshipMap.procedureDoctors.has(rel.procedureId)) {
                relationshipMap.procedureDoctors.set(rel.procedureId, new Set());
            }
            relationshipMap.procedureDoctors.get(rel.procedureId)!.add(rel.doctorId);
        }

        // Populate doctor-locations map
        for (const rel of doctorLocations) {
            if (!relationshipMap.doctorLocations.has(rel.doctorId)) {
                relationshipMap.doctorLocations.set(rel.doctorId, new Set());
            }
            relationshipMap.doctorLocations.get(rel.doctorId)!.add(rel.locationId);
        }

        this.relationshipCache = relationshipMap;
        log.info('SEO combination relationship map built', {
            doctorProceduresCount: doctorProcedures.length,
            doctorLocationsCount: doctorLocations.length,
            uniqueDoctors: relationshipMap.doctorProcedures.size,
        });

        return relationshipMap;
    }

    async getEntityOptions(type: BaseDimension): Promise<EntityOption[]> {
        try {
            switch (type) {
                case 'location':
                    log.info('Fetching location entities for SEO combinations');
                    // Simplified query without complex filtering to isolate the issue
                    const locationRows = await db
                        .select({
                            id: locations.id,
                            name: locations.name,
                            slug: locations.slug,
                        })
                        .from(locations)
                        .limit(50); // Limit to avoid large result sets
                    
                    log.info(`Found ${locationRows.length} location entities`);
                    return locationRows
                        .filter(row => row.slug && row.slug.trim() !== '') // Filter in memory instead
                        .map(row => ({ ...row, slug: row.slug!, type: 'location' as const }));

            case 'procedure':
                    log.info('Fetching procedure entities for SEO combinations');
                    const procedureRows = await db
                        .select({
                            id: procedures.id,
                            name: procedures.name,
                            slug: procedures.slug,
                        })
                        .from(procedures)
                        .limit(50); // Limit to avoid large result sets
                    
                    log.info(`Found ${procedureRows.length} procedure entities`);
                    return procedureRows
                        .filter(row => row.slug && row.slug.trim() !== '') // Filter in memory instead
                        .map(row => ({ ...row, slug: row.slug!, type: 'procedure' as const }));

                case 'doctor':
                    log.info('Fetching doctor entities for SEO combinations');
                    const doctorRows = await db
                        .select({
                            id: staff.id,
                            name: staff.name,
                            slug: staff.slug,
                        })
                        .from(staff)
                        .limit(50); // Limit to avoid large result sets
                    
                    log.info(`Found ${doctorRows.length} doctor entities`);
                    return doctorRows
                        .filter(row => row.slug && row.slug.trim() !== '') // Filter in memory instead
                        .map(row => ({ ...row, slug: row.slug!, type: 'doctor' as const }));

                default:
                    throw new Error(`Unknown entity type: ${type}`);
            }
        } catch (error) {
            log.error('Database error in getEntityOptions', {
                type,
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
            });
            throw new Error(`Failed to fetch ${type} entities: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

        const relationships = await this.buildRelationshipMap();

        switch (`${baseDimension}->${type}`) {
            case 'location->procedure':
                // Get procedures available at selected locations (via doctors)
                const availableProcedureIds = new Set<number>();
                for (const locationId of selectedBaseIds) {
                    // Find doctors at this location
                    for (const [doctorId, locationIds] of relationships.doctorLocations.entries()) {
                        if (locationIds.has(locationId)) {
                            // Add procedures this doctor performs
                            const procedureIds = relationships.doctorProcedures.get(doctorId);
                            if (procedureIds) {
                                procedureIds.forEach(id => availableProcedureIds.add(id));
                            }
                        }
                    }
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'procedure' as const })))
                    : [];

            case 'location->doctor':
                // Get doctors available at selected locations
                const availableDoctorIds = new Set<number>();
                for (const locationId of selectedBaseIds) {
                    for (const [doctorId, locationIds] of relationships.doctorLocations.entries()) {
                        if (locationIds.has(locationId)) {
                            availableDoctorIds.add(doctorId);
                        }
                    }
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'doctor' as const })))
                    : [];

            case 'procedure->doctor':
                // Get doctors who perform selected procedures
                const doctorIdsForProcedures = new Set<number>();
                for (const procedureId of selectedBaseIds) {
                    const doctors = relationships.procedureDoctors.get(procedureId);
                    if (doctors) {
                        doctors.forEach(id => doctorIdsForProcedures.add(id));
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'doctor' as const })))
                    : [];

            case 'procedure->location':
                // Get locations where selected procedures are available (via doctors)
                const locationIdsForProcedures = new Set<number>();
                for (const procedureId of selectedBaseIds) {
                    const doctors = relationships.procedureDoctors.get(procedureId);
                    if (doctors) {
                        for (const doctorId of doctors) {
                            const locations = relationships.doctorLocations.get(doctorId);
                            if (locations) {
                                locations.forEach(id => locationIdsForProcedures.add(id));
                            }
                        }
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'location' as const })))
                    : [];

            case 'doctor->procedure':
                // Get procedures performed by selected doctors
                const procedureIdsForDoctors = new Set<number>();
                for (const doctorId of selectedBaseIds) {
                    const procedures = relationships.doctorProcedures.get(doctorId);
                    if (procedures) {
                        procedures.forEach(id => procedureIdsForDoctors.add(id));
                    }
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'procedure' as const })))
                    : [];

            case 'doctor->location':
                // Get locations where selected doctors practice
                const locationIdsForDoctors = new Set<number>();
                for (const doctorId of selectedBaseIds) {
                    const locations = relationships.doctorLocations.get(doctorId);
                    if (locations) {
                        locations.forEach(id => locationIdsForDoctors.add(id));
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
                        .then(rows => rows.map(row => ({ ...row, slug: row.slug!, type: 'location' as const })))
                    : [];

            default:
                // No filtering needed for same dimension or unsupported combinations
                return this.getEntityOptions(type);
        }
    }

    async generateCombinations(config: CombinationConfig): Promise<SeoCombination[]> {
        const relationships = await this.buildRelationshipMap();
        const combinations: SeoCombination[] = [];

        // Get selected base entities
        const baseEntities = await Promise.all(
            config.selectedEntities.map(async (id) => {
                const options = await this.getEntityOptions(config.baseDimension);
                return options.find(opt => opt.id === id);
            })
        ).then(entities => entities.filter(Boolean) as EntityOption[]);

        if (baseEntities.length === 0) {
            return [];
        }

        // Get additional entities based on configuration
        let procedures: EntityOption[] = [];
        let locations: EntityOption[] = [];
        let doctors: EntityOption[] = [];

        if (config.addProcedures) {
            procedures = config.baseDimension === 'procedure' 
                ? baseEntities 
                : await this.getFilteredOptions('procedure', config.baseDimension, config.selectedEntities);
        }

        if (config.addLocations) {
            locations = config.baseDimension === 'location'
                ? baseEntities
                : await this.getFilteredOptions('location', config.baseDimension, config.selectedEntities);
        }

        if (config.addDoctors) {
            doctors = config.baseDimension === 'doctor'
                ? baseEntities
                : await this.getFilteredOptions('doctor', config.baseDimension, config.selectedEntities);
        }

        // Generate combinations based on available entities
        const entitySets = [];
        if (procedures.length > 0) entitySets.push(procedures);
        if (locations.length > 0) entitySets.push(locations);
        if (doctors.length > 0) entitySets.push(doctors);

        if (entitySets.length === 0) {
            return [];
        }

        // Generate Cartesian product with relationship validation
        const generateCombination = (indices: number[]): SeoCombination | null => {
            const combination: Partial<SeoCombination> = {};

            if (procedures.length > 0) {
                combination.procedure = procedures[indices[0]];
            }
            if (locations.length > 0) {
                combination.location = locations[indices[procedures.length > 0 ? 1 : 0]];
            }
            if (doctors.length > 0) {
                combination.doctor = doctors[indices[
                    (procedures.length > 0 ? 1 : 0) + (locations.length > 0 ? 1 : 0)
                ]];
            }

            // Validate relationships
            if (!this.isValidCombination(combination, relationships)) {
                return null;
            }

            // Generate title and description templates
            const { titleTemplate, descriptionTemplate } = this.generateTemplates(combination);
            
            // Generate canonical URL
            const canonicalUrl = this.generateCanonicalUrl(combination);

            return {
                ...combination,
                titleTemplate,
                descriptionTemplate,
                canonicalUrl,
            } as SeoCombination;
        };

        // Recursive function to generate combinations
        const cartesianProduct = (sets: EntityOption[][], index = 0, current: number[] = []): SeoCombination[] => {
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

    private isValidCombination(
        combination: Partial<SeoCombination>,
        relationships: RelationshipMap
    ): boolean {
        const { procedure, location, doctor } = combination;

        // If no doctor, procedure-location combinations are always valid
        if (!doctor) {
            return true;
        }

        const doctorId = doctor.id;

        // Check doctor-procedure relationship
        if (procedure) {
            const doctorProcedures = relationships.doctorProcedures.get(doctorId);
            if (!doctorProcedures || !doctorProcedures.has(procedure.id)) {
                return false;
            }
        }

        // Check doctor-location relationship
        if (location) {
            const doctorLocations = relationships.doctorLocations.get(doctorId);
            if (!doctorLocations || !doctorLocations.has(location.id)) {
                return false;
            }
        }

        return true;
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
        const parts: string[] = [];

        if (combination.procedure) {
            parts.push('procedures', combination.procedure.slug);
        }

        if (combination.location) {
            parts.push(combination.location.slug);
        }

        if (combination.doctor && !combination.procedure) {
            parts.push('doctors', combination.doctor.slug);
        }

        return '/' + parts.join('/');
    }

    async previewCombinations(config: CombinationConfig): Promise<CombinationPreview> {
        const combinations = await this.generateCombinations(config);
        const total = combinations.length;

        const warnings: string[] = [];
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
    }
}

// Singleton instance
export const seoCombinationEngine = new SeoCombinationEngine();
