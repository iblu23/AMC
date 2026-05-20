import { describe, expect, it } from 'vitest';
import { combinationConfigSchema } from '@/server/services/seoCombinationConfigSchema';

describe('combinationConfigSchema', () => {
    it('requires at least one selected procedure when addProcedures is enabled', () => {
        const result = combinationConfigSchema.safeParse({
            baseDimension: 'location',
            selectedEntities: [1],
            addProcedures: true,
            addLocations: false,
            addDoctors: false,
            selectedProcedures: [],
            selectedDoctors: [],
            selectedLocations: [],
        });

        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues.some((issue) => issue.path.includes('selectedProcedures'))).toBe(
                true
            );
        }
    });

    it('accepts selective doctor and procedure ids on the combine step', () => {
        const result = combinationConfigSchema.safeParse({
            baseDimension: 'location',
            selectedEntities: [1],
            addProcedures: true,
            addDoctors: true,
            addLocations: false,
            selectedProcedures: [10, 11],
            selectedDoctors: [20],
            selectedLocations: [],
        });

        expect(result.success).toBe(true);
    });

    it('rejects configs without a procedure dimension', () => {
        const result = combinationConfigSchema.safeParse({
            baseDimension: 'location',
            selectedEntities: [1],
            addProcedures: false,
            addLocations: false,
            addDoctors: true,
            selectedProcedures: [],
            selectedDoctors: [20],
            selectedLocations: [],
            allowFullCrossProduct: false,
        });

        expect(result.success).toBe(false);
    });

    it('allows full cross-product for location base without selected procedure ids', () => {
        const result = combinationConfigSchema.safeParse({
            baseDimension: 'location',
            selectedEntities: [1],
            addProcedures: true,
            addLocations: false,
            addDoctors: false,
            selectedProcedures: [],
            selectedDoctors: [],
            selectedLocations: [],
            allowFullCrossProduct: true,
        });

        expect(result.success).toBe(true);
    });
});
