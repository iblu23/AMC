import { db } from '@/db/drizzle';
import { adminUsers, authSessions, authAuditLog, passwordHistory } from '@/db/schema';
import { and, count, desc, eq, gt, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

// ── Helpers ─────────────────────────────────────────────────────────────────

function isMissingTableError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;

    const candidate = error as { code?: string; cause?: unknown };
    if (candidate.code === '42P01') {
        return true;
    }

    if (candidate.cause && typeof candidate.cause === 'object') {
        return (candidate.cause as { code?: string }).code === '42P01';
    }

    return false;
}

// ── Types ───────────────────────────────────────────────────────────────────

export type AuthSessionRecord = {
    id: number;
    admin_user_id: number;
    refresh_token_hash: string;
    device_fingerprint: string | null;
    ip_address: string | null;
    user_agent: string | null;
    expires_at: string;
    revoked_at: string | null;
};

type AuthSessionOverviewRow = {
    id: number;
    ip_address: string | null;
    user_agent: string | null;
    device_fingerprint: string | null;
    expires_at: string;
    revoked_at: string | null;
    last_rotated_at: string | null;
    created_at: string | null;
};

export type AuthSessionOverviewItem = {
    id: number;
    status: 'active' | 'expired' | 'revoked';
    ipAddress: string | null;
    userAgent: string | null;
    deviceFingerprint: string | null;
    expiresAt: string;
    revokedAt: string | null;
    lastRotatedAt: string | null;
    createdAt: string | null;
};

export type AuthSessionOverview = {
    userId: number;
    totalSessions: number;
    activeSessions: number;
    expiredSessions: number;
    revokedSessions: number;
    latestSessionCreatedAt: string | null;
    latestSessionActivityAt: string | null;
    recentTerminationEvents: AuthSessionTerminationAuditItem[];
    sessions: AuthSessionOverviewItem[];
};

type AuthSessionTerminationAuditRow = {
    id: number;
    event_type: string;
    status: 'success' | 'failure' | 'warning';
    request_id: string | null;
    ip_address: string | null;
    created_at: string;
    detail_json: unknown;
    actor_user_id: number | null;
    actor_email: string | null;
};

export type AuthSessionTerminationAuditItem = {
    id: number;
    eventType: string;
    status: 'success' | 'failure' | 'warning';
    requestId: string | null;
    ipAddress: string | null;
    occurredAt: string;
    actorUserId: number | null;
    actorEmail: string | null;
    targetUserId: number | null;
    terminatedSessions: number;
    activeSessionsBefore: number | null;
    activeSessionsAfter: number | null;
};

export type AdminSecurityState = {
    id: number;
    failed_login_attempts: number;
    locked_until: string | null;
    totp_enabled: number;
    totp_secret_encrypted: string | null;
    backup_codes_encrypted: string | null;
    last_login_ip: string | null;
    last_login_fingerprint: string | null;
};

// ── admin_users queries (strict snake_case, no fallbacks) ───────────────────

export async function getAdminSecurityStateById(
    userId: number
): Promise<AdminSecurityState | null> {
    const rows = await db
        .select({
            id: adminUsers.id,
            failed_login_attempts: sql<number>`COALESCE(${adminUsers.failedLoginAttempts}, 0)`,
            locked_until: sql<string | null>`${adminUsers.lockedUntil}::text`,
            totp_enabled: sql<number>`COALESCE(${adminUsers.totpEnabled}, 0)`,
            totp_secret_encrypted: adminUsers.totpSecretEncrypted,
            backup_codes_encrypted: adminUsers.backupCodesEncrypted,
            last_login_ip: adminUsers.lastLoginIp,
            last_login_fingerprint: adminUsers.lastLoginFingerprint,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, userId))
        .limit(1);

    return (rows[0] as AdminSecurityState | undefined) ?? null;
}

export async function registerFailedLoginAttemptForUser(
    userId: number,
    lockUntil: Date | null
): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            failedLoginAttempts: sql`COALESCE(${adminUsers.failedLoginAttempts}, 0) + 1`,
            lastFailedLoginAt: sql`CURRENT_TIMESTAMP`,
            lockedUntil: sql`COALESCE(${lockUntil}, ${adminUsers.lockedUntil})`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function clearFailedLoginAttemptsForUser(userId: number): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            failedLoginAttempts: 0,
            lastFailedLoginAt: null,
            lockedUntil: null,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function updateAdminLoginContext(input: {
    userId: number;
    ipAddress: string;
    deviceFingerprint: string;
}): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            lastLogin: sql`CURRENT_TIMESTAMP`,
            lastLoginIp: input.ipAddress,
            lastLoginFingerprint: input.deviceFingerprint,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, input.userId));
}

export async function upsertAdminTwoFactorSecrets(input: {
    userId: number;
    totpSecretEncrypted: string;
    backupCodesEncrypted: string;
    enableTotp: boolean;
}): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            totpSecretEncrypted: input.totpSecretEncrypted,
            backupCodesEncrypted: input.backupCodesEncrypted,
            totpEnabled: input.enableTotp ? 1 : 0,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, input.userId));
}

export async function updateBackupCodesForUser(
    userId: number,
    backupCodesEncrypted: string
): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            backupCodesEncrypted: backupCodesEncrypted,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function disableTwoFactorForUser(userId: number): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            totpEnabled: 0,
            totpSecretEncrypted: null,
            backupCodesEncrypted: null,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

// ── auth_sessions queries (graceful fallback only for missing table) ────────

export async function createAuthSession(input: {
    userId: number;
    refreshTokenHash: string;
    sessionExpiresAt: Date;
    ipAddress: string;
    userAgent: string;
    deviceFingerprint: string;
}): Promise<void> {
    try {
        await db.insert(authSessions).values({
            adminUserId: input.userId,
            refreshTokenHash: input.refreshTokenHash,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
            deviceFingerprint: input.deviceFingerprint,
            expiresAt: input.sessionExpiresAt,
        });
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — session not persisted', {
            route: 'authSecurity.repository',
        });
    }
}

export async function getAuthSessionByRefreshHash(
    refreshTokenHash: string
): Promise<AuthSessionRecord | null> {
    try {
        const rows = await db
            .select({
                id: authSessions.id,
                admin_user_id: authSessions.adminUserId,
                refresh_token_hash: authSessions.refreshTokenHash,
                device_fingerprint: authSessions.deviceFingerprint,
                ip_address: authSessions.ipAddress,
                user_agent: authSessions.userAgent,
                expires_at: sql<string>`${authSessions.expiresAt}::text`,
                revoked_at: sql<string | null>`${authSessions.revokedAt}::text`,
            })
            .from(authSessions)
            .where(eq(authSessions.refreshTokenHash, refreshTokenHash))
            .limit(1);

        return (rows[0] as AuthSessionRecord | undefined) ?? null;
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — returning null session', {
            route: 'authSecurity.repository',
        });
        return null;
    }
}

export async function rotateAuthSessionRefreshToken(input: {
    sessionId: number;
    refreshTokenHash: string;
    sessionExpiresAt: Date;
    ipAddress: string;
    userAgent: string;
    deviceFingerprint: string;
}): Promise<void> {
    try {
        await db
            .update(authSessions)
            .set({
                refreshTokenHash: input.refreshTokenHash,
                expiresAt: input.sessionExpiresAt,
                ipAddress: input.ipAddress,
                userAgent: input.userAgent,
                deviceFingerprint: input.deviceFingerprint,
                lastRotatedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(eq(authSessions.id, input.sessionId));
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — rotation skipped', {
            route: 'authSecurity.repository',
        });
    }
}

export async function revokeAuthSessionById(sessionId: number): Promise<void> {
    try {
        await db
            .update(authSessions)
            .set({
                revokedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(eq(authSessions.id, sessionId));
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — revocation skipped', {
            route: 'authSecurity.repository',
        });
    }
}

export async function revokeAuthSessionByRefreshHash(refreshTokenHash: string): Promise<void> {
    try {
        await db
            .update(authSessions)
            .set({
                revokedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(eq(authSessions.refreshTokenHash, refreshTokenHash));
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — revocation skipped', {
            route: 'authSecurity.repository',
        });
    }
}

export async function revokeAllSessionsForUser(userId: number): Promise<void> {
    try {
        await db
            .update(authSessions)
            .set({
                revokedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(and(eq(authSessions.adminUserId, userId), isNull(authSessions.revokedAt)));
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — revocation skipped', {
            route: 'authSecurity.repository',
        });
    }
}

export async function revokeActiveSessionsForUser(userId: number): Promise<number> {
    try {
        const rows = await db
            .update(authSessions)
            .set({
                revokedAt: sql`CURRENT_TIMESTAMP`,
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(
                and(
                    eq(authSessions.adminUserId, userId),
                    isNull(authSessions.revokedAt),
                    gt(authSessions.expiresAt, sql`CURRENT_TIMESTAMP`)
                )
            )
            .returning({ id: authSessions.id });

        return rows.length;
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — returning 0', { route: 'authSecurity.repository' });
        return 0;
    }
}

export async function getAuthSessionOverviewForUser(userId: number): Promise<AuthSessionOverview> {
    try {
        const rows = await db
            .select({
                id: authSessions.id,
                ip_address: authSessions.ipAddress,
                user_agent: authSessions.userAgent,
                device_fingerprint: authSessions.deviceFingerprint,
                expires_at: sql<string>`${authSessions.expiresAt}::text`,
                revoked_at: sql<string | null>`${authSessions.revokedAt}::text`,
                last_rotated_at: sql<string | null>`${authSessions.lastRotatedAt}::text`,
                created_at: sql<string | null>`${authSessions.createdAt}::text`,
            })
            .from(authSessions)
            .where(eq(authSessions.adminUserId, userId))
            .orderBy(desc(authSessions.createdAt));

        let activeSessions = 0;
        let expiredSessions = 0;
        let revokedSessions = 0;

        const sessions = (rows as AuthSessionOverviewRow[]).map((row) => {
            const expiresAtDate = new Date(row.expires_at);
            const isExpired = Number.isNaN(expiresAtDate.getTime()) || expiresAtDate <= new Date();
            const status: AuthSessionOverviewItem['status'] = row.revoked_at
                ? 'revoked'
                : isExpired
                  ? 'expired'
                  : 'active';

            if (status === 'active') {
                activeSessions += 1;
            } else if (status === 'expired') {
                expiredSessions += 1;
            } else {
                revokedSessions += 1;
            }

            return {
                id: row.id,
                status,
                ipAddress: row.ip_address,
                userAgent: row.user_agent,
                deviceFingerprint: row.device_fingerprint,
                expiresAt: row.expires_at,
                revokedAt: row.revoked_at,
                lastRotatedAt: row.last_rotated_at,
                createdAt: row.created_at,
            };
        });

        return {
            userId,
            totalSessions: sessions.length,
            activeSessions,
            expiredSessions,
            revokedSessions,
            latestSessionCreatedAt: sessions[0]?.createdAt ?? null,
            latestSessionActivityAt: sessions[0]?.lastRotatedAt ?? null,
            recentTerminationEvents: [],
            sessions,
        };
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — returning empty overview', {
            route: 'authSecurity.repository',
        });

        return {
            userId,
            totalSessions: 0,
            activeSessions: 0,
            expiredSessions: 0,
            revokedSessions: 0,
            latestSessionCreatedAt: null,
            latestSessionActivityAt: null,
            recentTerminationEvents: [],
            sessions: [],
        };
    }
}

// ── Audit log helpers ───────────────────────────────────────────────────────

function parseNumericDetailValue(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
        const parsed = Number.parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function parseDetailObject(value: unknown): Record<string, unknown> {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return value as Record<string, unknown>;
    }
    return {};
}

export async function getAuthSessionTerminationAuditForUser(
    userId: number,
    limit = 10
): Promise<AuthSessionTerminationAuditItem[]> {
    try {
        const safeLimit = Math.max(1, Math.min(50, limit));
        const rows = await db
            .select({
                id: authAuditLog.id,
                event_type: authAuditLog.eventType,
                status: authAuditLog.status,
                request_id: authAuditLog.requestId,
                ip_address: authAuditLog.ipAddress,
                created_at: sql<string>`${authAuditLog.createdAt}::text`,
                detail_json: authAuditLog.detailJson,
                actor_user_id: authAuditLog.adminUserId,
                actor_email: adminUsers.email,
            })
            .from(authAuditLog)
            .leftJoin(adminUsers, eq(adminUsers.id, authAuditLog.adminUserId))
            .where(
                and(
                    inArray(authAuditLog.eventType, [
                        'auth.session.remote_termination',
                        'auth.session.remote_termination.noop',
                    ]),
                    sql`${authAuditLog.detailJson} ->> 'targetUserId' = ${String(userId)}`
                )
            )
            .orderBy(desc(authAuditLog.createdAt))
            .limit(safeLimit);

        return (rows as AuthSessionTerminationAuditRow[]).map((row) => {
            const detail = parseDetailObject(row.detail_json);

            return {
                id: row.id,
                eventType: row.event_type,
                status: row.status,
                requestId: row.request_id,
                ipAddress: row.ip_address,
                occurredAt: row.created_at,
                actorUserId: row.actor_user_id,
                actorEmail: row.actor_email,
                targetUserId: parseNumericDetailValue(detail.targetUserId),
                terminatedSessions: parseNumericDetailValue(detail.terminatedSessions) ?? 0,
                activeSessionsBefore: parseNumericDetailValue(detail.activeSessionsBefore),
                activeSessionsAfter: parseNumericDetailValue(detail.activeSessionsAfter),
            };
        });
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_audit_log table missing — returning empty audit', {
            route: 'authSecurity.repository',
        });
        return [];
    }
}

export async function hasKnownDeviceFingerprint(
    userId: number,
    deviceFingerprint: string
): Promise<boolean> {
    try {
        const rows = await db
            .select({ id: authSessions.id })
            .from(authSessions)
            .where(
                and(
                    eq(authSessions.adminUserId, userId),
                    eq(authSessions.deviceFingerprint, deviceFingerprint),
                    isNull(authSessions.revokedAt),
                    gt(authSessions.expiresAt, sql`CURRENT_TIMESTAMP`)
                )
            )
            .limit(1);

        return rows.length > 0;
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('auth_sessions table missing — returning false for device check', {
            route: 'authSecurity.repository',
        });
        return false;
    }
}

export async function insertAuthAuditEvent(input: {
    adminUserId: number | null;
    eventType: string;
    status: 'success' | 'failure' | 'warning';
    requestId: string;
    ipAddress: string;
    userAgent: string;
    detail: Record<string, unknown>;
}): Promise<void> {
    const safeUserAgent = input.userAgent.slice(0, 512);
    await db.insert(authAuditLog).values({
        adminUserId: input.adminUserId,
        eventType: input.eventType,
        status: input.status,
        requestId: input.requestId,
        ipAddress: input.ipAddress,
        userAgent: safeUserAgent,
        detailJson: input.detail,
    });
}

// ── Audit log listing (superadmin-only) ────────────────────────────────────

export type AuditLogRow = {
    id: number;
    admin_user_id: number | null;
    event_type: string;
    status: 'success' | 'failure' | 'warning';
    request_id: string | null;
    ip_address: string | null;
    user_agent: string | null;
    detail_json: unknown;
    created_at: string;
    actor_email: string | null;
};

export type AuditLogItem = {
    id: number;
    adminUserId: number | null;
    actorEmail: string | null;
    eventType: string;
    status: 'success' | 'failure' | 'warning';
    requestId: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    detail: Record<string, unknown>;
    occurredAt: string;
};

export async function listAuthAuditLogs(options: {
    page: number;
    limit: number;
    eventType?: string;
    userId?: number;
    status?: 'success' | 'failure' | 'warning';
}): Promise<{ items: AuditLogItem[]; total: number }> {
    const filters = [];

    if (options.eventType) {
        filters.push(eq(authAuditLog.eventType, options.eventType));
    }

    if (options.userId) {
        filters.push(eq(authAuditLog.adminUserId, options.userId));
    }

    if (options.status) {
        filters.push(eq(authAuditLog.status, options.status));
    }

    const whereCondition = filters.length > 0 ? and(...filters) : undefined;

    try {
        const countRows = await db
            .select({ value: count() })
            .from(authAuditLog)
            .where(whereCondition);
        const total = Number(countRows[0]?.value ?? 0);

        const offset = (options.page - 1) * options.limit;

        const rows = await db
            .select({
                id: authAuditLog.id,
                admin_user_id: authAuditLog.adminUserId,
                event_type: authAuditLog.eventType,
                status: authAuditLog.status,
                request_id: authAuditLog.requestId,
                ip_address: authAuditLog.ipAddress,
                user_agent: authAuditLog.userAgent,
                detail_json: authAuditLog.detailJson,
                created_at: sql<string>`${authAuditLog.createdAt}::text`,
                actor_email: adminUsers.email,
            })
            .from(authAuditLog)
            .leftJoin(adminUsers, eq(adminUsers.id, authAuditLog.adminUserId))
            .where(whereCondition)
            .orderBy(desc(authAuditLog.createdAt))
            .limit(options.limit)
            .offset(offset);

        const items: AuditLogItem[] = (rows as AuditLogRow[]).map((row) => ({
            id: row.id,
            adminUserId: row.admin_user_id,
            actorEmail: row.actor_email,
            eventType: row.event_type,
            status: row.status,
            requestId: row.request_id,
            ipAddress: row.ip_address,
            userAgent: row.user_agent,
            detail: parseDetailObject(row.detail_json),
            occurredAt: row.created_at,
        }));

        return { items, total };
    } catch (error) {
        if (isMissingTableError(error)) {
            log.warn('auth_audit_log table missing — returning empty list', {
                route: 'authSecurity.repository',
            });
            return { items: [], total: 0 };
        }
        throw error;
    }
}

export async function countSuperadminUsers(): Promise<number> {
    const rows = await db
        .select({ value: count() })
        .from(adminUsers)
        .where(eq(adminUsers.role, 'superadmin'));
    return Number(rows[0]?.value ?? 0);
}

// ── Password history (reuse prevention) ────────────────────────────────────

export async function getPasswordHistoryForUser(userId: number, depth: number): Promise<string[]> {
    try {
        const rows = await db
            .select({ password_hash: passwordHistory.passwordHash })
            .from(passwordHistory)
            .where(eq(passwordHistory.adminUserId, userId))
            .orderBy(desc(passwordHistory.createdAt))
            .limit(depth);
        return rows.map((row) => row.password_hash);
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('password_history table missing — returning empty history', {
            route: 'authSecurity.repository',
        });
        return [];
    }
}

export async function recordPasswordInHistory(
    userId: number,
    passwordHash: string,
    maxEntries: number
): Promise<void> {
    try {
        await db.insert(passwordHistory).values({
            adminUserId: userId,
            passwordHash,
        });

        const retainedIds = db
            .select({ id: passwordHistory.id })
            .from(passwordHistory)
            .where(eq(passwordHistory.adminUserId, userId))
            .orderBy(desc(passwordHistory.createdAt))
            .limit(maxEntries);

        await db
            .delete(passwordHistory)
            .where(
                and(
                    eq(passwordHistory.adminUserId, userId),
                    notInArray(passwordHistory.id, retainedIds)
                )
            );
    } catch (error) {
        if (!isMissingTableError(error)) throw error;
        log.warn('password_history table missing — skipped recording', {
            route: 'authSecurity.repository',
        });
    }
}
