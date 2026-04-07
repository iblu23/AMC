/**
 * @file src/features/_TEMPLATE/validation/index.ts
 * @description Zod schemas for this feature.
 *
 * These run at system boundaries (form submission, API input) only.
 * Never validate internal domain objects that are already typed.
 *
 * Shared with the server route via the same import path — keeps client
 * and server validation in sync with zero duplication.
 */

import { z } from 'zod';

// ─── Input schema (create / update form) ─────────────────────────────────────

export const _TEMPLATECreateSchema = z.object({
    slug: z
        .string()
        .min(1, 'Slug is required')
        .max(120)
        .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
});

export const _TEMPLATEUpdateSchema = _TEMPLATECreateSchema.partial();

export type _TEMPLATECreateInput = z.infer<typeof _TEMPLATECreateSchema>;
export type _TEMPLATEUpdateInput = z.infer<typeof _TEMPLATEUpdateSchema>;
