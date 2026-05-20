import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { selectMock, queryQueue } = vi.hoisted(() => {
    const queryQueue: unknown[] = [];
    const selectMock = vi.fn();
    return { selectMock, queryQueue };
});

function createQueryableChain<T>(result: T) {
    const chain: Record<string, unknown> = {};
    const passthrough = () => chain;

    for (const method of [
        'from',
        'innerJoin',
        'where',
        'orderBy',
        'limit',
        'offset',
        'leftJoin',
    ]) {
        chain[method] = passthrough;
    }

    chain.then = (
        onFulfilled?: (value: T) => unknown,
        onRejected?: (reason: unknown) => unknown
    ) => {
        const resolved = Promise.resolve(result);
        return onFulfilled || onRejected ? resolved.then(onFulfilled, onRejected) : resolved;
    };

    return chain;
}

selectMock.mockImplementation(() => {
    const result = queryQueue.shift() ?? [];
    if (result instanceof Error) {
        throw result;
    }
    return createQueryableChain(result);
});

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
        selectDistinct: selectMock,
    },
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

import {
    parseProcedureStaffIds,
    seoCombinationEngine,
} from '@/server/services/seoCombinationEngine';

describe('parseProcedureStaffIds', () => {
    it('returns empty array for nullish values', () => {
        expect(parseProcedureStaffIds(null)).toEqual([]);
        expect(parseProcedureStaffIds(undefined)).toEqual([]);
    });

    it('parses numeric arrays and filters invalid entries', () => {
        expect(parseProcedureStaffIds([1, '2', 0, -1, 'x', 3.5])).toEqual([1, 2]);
    });

    it('parses comma-separated strings', () => {
        expect(parseProcedureStaffIds('4, 5 ,6')).toEqual([4, 5, 6]);
    });

    it('parses JSON string arrays', () => {
        expect(parseProcedureStaffIds('[7,8,"9"]')).toEqual([7, 8, 9]);
    });

    it('returns empty array for invalid JSON strings', () => {
        expect(parseProcedureStaffIds('[not-json')).toEqual([]);
    });
});

describe('seoCombinationEngine.getFilteredOptions', () => {
    beforeEach(() => {
        queryQueue.length = 0;
        seoCombinationEngine.clearCache();
    });

    afterEach(() => {
        vi.clearAllMocks();
        seoCombinationEngine.clearCache();
    });

    it('resolves doctor->procedure via DB when the in-memory map has no edges', async () => {
        queryQueue.push(
            [], // staff_procedures (relationship map)
            [], // staff_locations
            [], // price catalog triangle
            [], // procedures.staff_ids
            [], // content_locations
            [], // doctor_procedure_landing_pages
            [{ procedureId: 42 }], // staff_procedures junction for selected doctors
            [], // active procedures scan for procedures.staffIds
            [{ id: 42, name: 'Facelift', slug: 'facelift' }] // entity fetch
        );

        const result = await seoCombinationEngine.getFilteredOptions('procedure', 'doctor', [7]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({
            id: 42,
            name: 'Facelift',
            slug: 'facelift',
            type: 'procedure',
        });
    });

    it('resolves procedures from procedures.staffIds when junction rows are absent', async () => {
        queryQueue.push(
            [],
            [],
            [],
            [],
            [],
            [],
            [],
            [{ procedureId: 55, staffIds: '[7,8]' }],
            [{ id: 55, name: 'Blepharoplasty', slug: 'blepharoplasty' }]
        );

        const result = await seoCombinationEngine.getFilteredOptions('procedure', 'doctor', [7]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ id: 55, type: 'procedure' });
    });

    it('resolves location->procedure when doctor_procedure_landing_pages query fails', async () => {
        queryQueue.push(
            [], // relationship map: staff_procedures
            [], // staff_locations
            [], // price catalog triangle
            [], // procedures.staff_ids
            [], // content_locations
            [], // doctor_procedure_landing_pages (relationship map)
            [], // content_locations.procedure
            [], // location_procedures.staff_bridge
            [], // location_procedures.price_catalog
            new Error('relation "doctor_procedure_landing_pages" does not exist'),
            [{ staffId: 3 }], // staff_locations in queryStaffIdsAtLocations
            [], // content_locations.staff
            [], // staff_procedures junction for staff 3
            [{ procedureId: 88, staffIds: '[3]' }],
            [{ id: 88, name: 'Rhinoplasty', slug: 'rhinoplasty' }]
        );

        const result = await seoCombinationEngine.getFilteredOptions('procedure', 'location', [458]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ id: 88, type: 'procedure' });
    });

    it('infers location->procedure from staff_procedures when no staff-location links exist', async () => {
        queryQueue.push(
            [], // staff_procedures (relationship map)
            [], // staff_locations
            [], // price catalog triangle
            [], // procedures.staff_ids (relationship map)
            [], // content_locations
            [], // doctor_procedure_landing_pages
            [], // content_locations.procedure
            [], // location_procedures.staff_bridge
            [], // location_procedures.price_catalog
            [], // doctor_procedure_landing_pages
            [], // staff_locations in queryStaffIdsAtLocations
            [], // content_locations.staff
            [{ id: 458 }], // active locations (implicit context)
            [], // staff_locations.implicit_probe
            [], // content_locations.staff.implicit_probe
            [{ staffId: 7 }], // implicit.staff_procedures
            [], // implicit.procedures.staff_ids
            [{ procedureId: 42 }], // staff_procedures junction for inferred staff
            [], // active procedures scan for procedures.staffIds
            [{ id: 42, name: 'Facelift', slug: 'facelift' }] // entity fetch
        );

        const result = await seoCombinationEngine.getFilteredOptions('procedure', 'location', [458]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ id: 42, type: 'procedure' });
    });

    it('infers location->doctor from staff_procedures when no staff-location links exist', async () => {
        queryQueue.push(
            [], // staff_procedures (relationship map)
            [], // staff_locations
            [], // price catalog triangle
            [], // procedures.staff_ids (relationship map)
            [], // content_locations
            [], // doctor_procedure_landing_pages
            [], // location_doctors.staff_locations
            [], // location_doctors.content_locations
            [{ id: 458 }], // active locations (implicit context)
            [], // staff_locations.implicit_probe
            [], // content_locations.staff.implicit_probe
            [{ staffId: 7 }], // implicit.staff_procedures
            [], // implicit.procedures.staff_ids
            [{ id: 7 }], // implicit.doctor_filter
            [{ id: 7, name: 'Dr Kowalski', slug: 'dr-kowalski' }] // entity fetch
        );

        const result = await seoCombinationEngine.getFilteredOptions('doctor', 'location', [458]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ id: 7, type: 'doctor' });
    });
});

type EngineWithPairHelpers = typeof seoCombinationEngine & {
    buildValidProcedureLocationPairs: (
        procedureIds: number[],
        locationIds: number[],
        relationships: {
            procedureLocations: Map<number, Set<number>>;
        },
        allowFullCrossProduct: boolean
    ) => Promise<Set<string>>;
};

describe('seoCombinationEngine relationship pair validation', () => {
    beforeEach(() => {
        queryQueue.length = 0;
        seoCombinationEngine.clearCache();
    });

    afterEach(() => {
        vi.clearAllMocks();
        seoCombinationEngine.clearCache();
    });

    it('accepts procedure+location pairs from live DB when map only lists other cities', async () => {
        const engine = seoCombinationEngine as EngineWithPairHelpers;
        const relationships = {
            procedureLocations: new Map<number, Set<number>>([[10, new Set([99])]]),
            doctorProcedures: new Map(),
            doctorLocations: new Map(),
            locationProcedures: new Map(),
        };

        queryQueue.push(
            [{ id: 10 }], // content_locations.procedure
            [], // staff_bridge
            [], // price_catalog
            [], // landing_pages
            [], // staff at locations
            [{ procedureId: 10 }] // staff assignments
        );

        const valid = await engine.buildValidProcedureLocationPairs([10], [1], relationships, false);

        expect(valid.has('10:1')).toBe(true);
    });

    it('generates all procedure×location pairs in full cross-product mode', async () => {
        const engine = seoCombinationEngine as EngineWithPairHelpers;
        const relationships = {
            procedureLocations: new Map<number, Set<number>>(),
            doctorProcedures: new Map(),
            doctorLocations: new Map(),
            locationProcedures: new Map(),
        };

        const valid = await engine.buildValidProcedureLocationPairs(
            [10, 11],
            [1, 2],
            relationships,
            true
        );

        expect(valid.size).toBe(4);
        expect(valid.has('10:1')).toBe(true);
        expect(valid.has('11:2')).toBe(true);
    });
});

describe('seoCombinationEngine.generateCombinations', () => {
    beforeEach(() => {
        queryQueue.length = 0;
        seoCombinationEngine.clearCache();
    });

    afterEach(() => {
        vi.clearAllMocks();
        seoCombinationEngine.clearCache();
    });

    it('returns procedure×location combinations in full cross-product mode', async () => {
        queryQueue.push(
            [], // relationship map sources
            [],
            [],
            [],
            [],
            [],
            [
                { id: 10, name: 'Facelift', slug: 'facelift' },
                { id: 11, name: 'Rhinoplasty', slug: 'rhinoplasty' },
            ],
            [
                { id: 10, name: 'Facelift', slug: 'facelift' },
                { id: 11, name: 'Rhinoplasty', slug: 'rhinoplasty' },
            ],
            [{ id: 1, name: 'Berlin', slug: 'berlin' }],
            [{ id: 2, name: 'Munich', slug: 'munich' }],
            [{ id: 1, name: 'Berlin', slug: 'berlin' }],
            [{ id: 2, name: 'Munich', slug: 'munich' }],
        );

        const combinations = await seoCombinationEngine.generateCombinations({
            baseDimension: 'procedure',
            selectedEntities: [10, 11],
            addProcedures: false,
            addLocations: true,
            addDoctors: false,
            selectedProcedures: [],
            selectedDoctors: [],
            selectedLocations: [],
            allowFullCrossProduct: true,
        });

        expect(combinations).toHaveLength(4);
        expect(combinations.every((combo) => combo.procedure && combo.location)).toBe(true);
    });
});
