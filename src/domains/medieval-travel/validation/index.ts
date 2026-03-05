import { z } from 'zod';
import { AUDIT_OPERATIONS, MEDIEVAL_ENTITY_TYPES } from '../types';

export const medievalEntityTypeSchema = z.enum(MEDIEVAL_ENTITY_TYPES);
export const auditOperationSchema = z.enum(AUDIT_OPERATIONS);

export const auditFilterSchema = z.object({
    entityType: medievalEntityTypeSchema.optional(),
    operation: auditOperationSchema.optional(),
    userId: z.coerce.number().int().positive().optional(),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    search: z.string().trim().min(1).max(120).optional(),
    limit: z.coerce.number().int().min(1).max(500).default(100),
    offset: z.coerce.number().int().min(0).default(0),
});

export const listEntityQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(120).optional(),
});

export const entityPayloadSchema = z.object({
    payload: z.record(z.string(), z.unknown()),
});

export const archiveRequestSchema = z.object({
    retentionDays: z.coerce.number().int().min(30).max(3650).default(180),
});

/**
 * Unified schema for medieval entity requests.
 *
 * - For list endpoints, callers provide: entity, query, limit, offset
 * - For detail endpoints, callers provide: entity, id
 */
export const entityRequestSchema = z.object({
    entity: medievalEntityTypeSchema,
    id: z.coerce.number().int().positive().optional(),
    query: z.string().trim().max(120).optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

export type AuditFilterInput = z.infer<typeof auditFilterSchema>;
export type ListEntityQueryInput = z.infer<typeof listEntityQuerySchema>;
export type EntityPayloadInput = z.infer<typeof entityPayloadSchema>;
export type ArchiveRequestInput = z.infer<typeof archiveRequestSchema>;
export type EntityRequestInput = z.infer<typeof entityRequestSchema>;
