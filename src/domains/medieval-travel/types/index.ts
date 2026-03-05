export const MEDIEVAL_ENTITY_TYPES = [
    'merchant_caravans',
    'pilgrimage_itineraries',
    'feudal_waypoints',
    'trade_routes',
    'seasonal_hazards',
    'currency_exchanges',
    'supply_chains',
    'permit_authorities',
    'traveler_manifests',
] as const;

export type MedievalEntityType = (typeof MEDIEVAL_ENTITY_TYPES)[number];

export const AUDIT_OPERATIONS = ['create', 'read', 'update', 'delete'] as const;
export type AuditOperation = (typeof AUDIT_OPERATIONS)[number];

export interface MedievalEntityRecord {
    id: number;
    [key: string]: unknown;
}

export interface AuditSessionMetadata {
    sessionId?: string;
    userAgent?: string;
    requestId?: string;
    locale?: string;
}

export interface AuditDiffEntry {
    path: string;
    before: unknown;
    after: unknown;
}

export interface AuditTrailEvent {
    id: number;
    entityType: MedievalEntityType;
    entityId: number;
    operation: AuditOperation;
    actorAdminUserId: number | null;
    actorEmail: string | null;
    actorRole: string | null;
    ipAddress: string | null;
    occurredAt: string;
    beforeState: Record<string, unknown> | null;
    afterState: Record<string, unknown> | null;
    stateDiff: AuditDiffEntry[];
    sessionMetadata: AuditSessionMetadata;
}

export interface AuditTrailFilters {
    entityType?: MedievalEntityType;
    operation?: AuditOperation;
    userId?: number;
    from?: string;
    to?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface AuditArchiveResult {
    movedRows: number;
    retentionDays: number;
    archivedAt: string;
}
