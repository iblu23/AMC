import { db } from '@/db/drizzle';
import { superadminActivityLog } from '@/db/schema';
import { log } from '@/lib/logger';
import { sanitizeAuditDetail } from '@/server/security/auditSanitizer';

export const SUPERADMIN_AUDIT_ACTIONS = {
    LOGIN_SUCCESS: 'SUPERADMIN_LOGIN_SUCCESS',
    LOGIN_FAILURE: 'SUPERADMIN_LOGIN_FAILURE',
    LOGOUT: 'SUPERADMIN_LOGOUT',
    DELETE_USER: 'DELETE_USER',
    UPDATE_USER_ROLE: 'UPDATE_USER_ROLE',
    UPDATE_USER_EMAIL: 'UPDATE_USER_EMAIL',
    RESET_USER_PASSWORD: 'RESET_USER_PASSWORD',
    UPDATE_PROCEDURE: 'UPDATE_PROCEDURE',
    DELETE_PROCEDURE: 'DELETE_PROCEDURE',
    UPDATE_NEWS: 'UPDATE_NEWS',
    DELETE_NEWS: 'DELETE_NEWS',
} as const;

export type SuperadminAuditAction =
    (typeof SUPERADMIN_AUDIT_ACTIONS)[keyof typeof SUPERADMIN_AUDIT_ACTIONS];

export type SuperadminAuditContext = {
    requestId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    occurredAt?: Date;
};

export type SuperadminAuditEntry = {
    userId: number | null;
    action: SuperadminAuditAction;
    resourceType: string;
    resourceId: string | number;
    status?: 'success' | 'failure' | 'warning';
    beforeState?: Record<string, unknown> | null;
    afterState?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
} & SuperadminAuditContext;

export function buildSuperadminAuditContext(input: {
    requestId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
}): SuperadminAuditContext {
    return {
        requestId: input.requestId ?? 'unknown',
        ipAddress: input.ipAddress ?? 'unknown',
        userAgent: input.userAgent ?? 'unknown',
    };
}

function sanitizeOptionalObject(
    value: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
    if (!value) {
        return null;
    }

    return sanitizeAuditDetail(value);
}

export async function recordSuperadminAuditEntry(entry: SuperadminAuditEntry): Promise<void> {
    try {
        await db.insert(superadminActivityLog).values({
            userId: entry.userId,
            action: entry.action,
            resourceType: entry.resourceType,
            resourceId: String(entry.resourceId),
            status: entry.status ?? 'success',
            requestId: entry.requestId ?? 'unknown',
            ipAddress: entry.ipAddress ?? 'unknown',
            userAgent: entry.userAgent ?? 'unknown',
            beforeState: sanitizeOptionalObject(entry.beforeState),
            afterState: sanitizeOptionalObject(entry.afterState),
            metadata: sanitizeOptionalObject(entry.metadata),
            occurredAt: entry.occurredAt ?? new Date(),
        });
    } catch (error) {
        log.warn('superadmin_activity_audit_failed', {
            route: 'superadminAuditService',
            action: entry.action,
            resourceType: entry.resourceType,
            resourceId: String(entry.resourceId),
            error,
        });
    }
}
