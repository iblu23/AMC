import { z } from 'zod';

export const combinationConfigSchema = z
    .object({
        baseDimension: z.enum(['location', 'procedure', 'doctor']),
        selectedEntities: z.array(z.number()).min(1),
        addProcedures: z.boolean(),
        addLocations: z.boolean(),
        addDoctors: z.boolean(),
        selectedProcedures: z.array(z.number()).default([]),
        selectedDoctors: z.array(z.number()).default([]),
        selectedLocations: z.array(z.number()).default([]),
        allowFullCrossProduct: z.boolean().optional().default(false),
        batchSize: z.number().min(1).max(100).optional(),
    })
    .superRefine((data, ctx) => {
        const needsExtraDimension =
            data.addProcedures || data.addLocations || data.addDoctors;

        if (!needsExtraDimension) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Enable at least one additional dimension to combine',
                path: ['addProcedures'],
            });
        }

        const includesProcedure =
            data.baseDimension === 'procedure' || data.addProcedures;

        if (!includesProcedure) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    'Local SEO intersection pages require a procedure. Choose procedure as the base dimension or enable Add Procedures.',
                path: ['addProcedures'],
            });
        }

        if (
            data.allowFullCrossProduct &&
            data.baseDimension !== 'location' &&
            !(data.addLocations && data.baseDimension === 'procedure')
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    'Full cross-product mode applies to location × procedure generation (location base with procedures, or procedure base with locations).',
                path: ['allowFullCrossProduct'],
            });
        }

        if (
            data.addProcedures &&
            data.baseDimension !== 'procedure' &&
            data.selectedProcedures.length === 0 &&
            !data.allowFullCrossProduct
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Select at least one procedure',
                path: ['selectedProcedures'],
            });
        }

        if (data.addDoctors && data.baseDimension !== 'doctor' && data.selectedDoctors.length === 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Select at least one doctor',
                path: ['selectedDoctors'],
            });
        }

        if (data.addLocations && data.baseDimension !== 'location' && data.selectedLocations.length === 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Select at least one location',
                path: ['selectedLocations'],
            });
        }
    });

export type ParsedCombinationConfig = z.infer<typeof combinationConfigSchema>;
