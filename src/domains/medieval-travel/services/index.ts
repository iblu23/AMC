import type {
    AuditArchiveResult,
    AuditDiffEntry,
    AuditOperation,
    AuditSessionMetadata,
    AuditTrailEvent,
    MedievalEntityRecord,
    MedievalEntityType,
} from '../types';
import { areJsonValuesEqual } from '@/lib/objectSerialization';

interface AuditEventInput {
    entityType: MedievalEntityType;
    entityId: number;
    operation: AuditOperation;
    actorAdminUserId?: number | null;
    actorEmail?: string | null;
    actorRole?: string | null;
    ipAddress?: string | null;
    occurredAt?: Date;
    beforeState?: Record<string, unknown> | null;
    afterState?: Record<string, unknown> | null;
    sessionMetadata?: AuditSessionMetadata;
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function flattenObject(input: Record<string, unknown>, prefix = ''): Record<string, unknown> {
    const out: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(input)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (isObject(value)) {
            Object.assign(out, flattenObject(value, path));
            continue;
        }
        out[path] = value;
    }

    return out;
}

export function buildStateDiff(
    beforeState: Record<string, unknown> | null | undefined,
    afterState: Record<string, unknown> | null | undefined
): AuditDiffEntry[] {
    const beforeFlat = flattenObject(beforeState ?? {});
    const afterFlat = flattenObject(afterState ?? {});
    const allPaths = new Set([...Object.keys(beforeFlat), ...Object.keys(afterFlat)]);

    const diffs: AuditDiffEntry[] = [];
    for (const path of allPaths) {
        const before = beforeFlat[path];
        const after = afterFlat[path];
        if (!areJsonValuesEqual(before, after)) {
            diffs.push({ path, before, after });
        }
    }

    return diffs.sort((a, b) => a.path.localeCompare(b.path));
}

export function toAuditInsertRecord(input: AuditEventInput) {
    const beforeState = input.beforeState ?? null;
    const afterState = input.afterState ?? null;
    const stateDiff = buildStateDiff(beforeState, afterState);

    return {
        entityType: input.entityType,
        entityId: input.entityId,
        operation: input.operation,
        actorAdminUserId: input.actorAdminUserId ?? null,
        actorEmail: input.actorEmail ?? null,
        actorRole: input.actorRole ?? null,
        ipAddress: input.ipAddress ?? null,
        occurredAt: input.occurredAt ?? new Date(),
        beforeState,
        afterState,
        stateDiff,
        sessionMetadata: input.sessionMetadata ?? {},
    };
}

export function mapAuditRow(row: Record<string, unknown>): AuditTrailEvent {
    const parseJsonField = <T>(value: unknown, fallback: T): T => {
        if (value === null || value === undefined) return fallback;
        if (typeof value === 'string') {
            try {
                return JSON.parse(value) as T;
            } catch {
                return fallback;
            }
        }
        return value as T;
    };

    return {
        id: Number(row.id),
        entityType: String(row.entity_type) as MedievalEntityType,
        entityId: Number(row.entity_id),
        operation: String(row.operation) as AuditOperation,
        actorAdminUserId:
            row.actor_admin_user_id === null || row.actor_admin_user_id === undefined
                ? null
                : Number(row.actor_admin_user_id),
        actorEmail: (row.actor_email as string | null) ?? null,
        actorRole: (row.actor_role as string | null) ?? null,
        ipAddress: (row.ip_address as string | null) ?? null,
        occurredAt: new Date(String(row.occurred_at)).toISOString(),
        beforeState: parseJsonField<Record<string, unknown> | null>(row.before_state, null),
        afterState: parseJsonField<Record<string, unknown> | null>(row.after_state, null),
        stateDiff: parseJsonField<AuditDiffEntry[]>(row.state_diff, []),
        sessionMetadata: parseJsonField<AuditSessionMetadata>(row.session_metadata, {}),
    };
}

export function mapArchiveResult(
    row: Record<string, unknown>,
    retentionDays: number
): AuditArchiveResult {
    return {
        movedRows: Number(row.moved_rows ?? 0),
        retentionDays,
        archivedAt: new Date().toISOString(),
    };
}

export function mapEntityRow(row: Record<string, unknown>): MedievalEntityRecord {
    const { id, ...rest } = row;
    return {
        id: Number(id),
        ...rest,
    };
}
