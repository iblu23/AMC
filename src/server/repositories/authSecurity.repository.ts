import { query } from '@/db/drizzle';

function isUndefinedColumnError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    return 'code' in error && (error as { code?: string }).code === '42703';
}

function isMissingRelationError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    return 'code' in error && (error as { code?: string }).code === '42P01';
}

function isMissingAuthSessionsSchemaError(error: unknown): boolean {
    return isUndefinedColumnError(error) || isMissingRelationError(error);
}

function isMissingTimestampColumnError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    return 'code' in error && (error as { code?: string }).code === '42703';
}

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

export async function getAdminSecurityStateById(
    userId: number
): Promise<AdminSecurityState | null> {
    try {
        const { rows } = await query<AdminSecurityState>(
            `SELECT
                id,
                COALESCE(failed_login_attempts, 0) AS failed_login_attempts,
                locked_until,
                COALESCE(totp_enabled, 0) AS totp_enabled,
                totp_secret_encrypted,
                backup_codes_encrypted,
                last_login_ip,
                last_login_fingerprint
            FROM admin_users
            WHERE id = $1`,
            [userId]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        const { rows } = await query<AdminSecurityState>(
            `SELECT
                id,
                COALESCE("failedLoginAttempts", 0) AS failed_login_attempts,
                "lockedUntil" AS locked_until,
                COALESCE("totpEnabled", 0) AS totp_enabled,
                "totpSecretEncrypted" AS totp_secret_encrypted,
                "backupCodesEncrypted" AS backup_codes_encrypted,
                "lastLoginIp" AS last_login_ip,
                "lastLoginFingerprint" AS last_login_fingerprint
            FROM admin_users
            WHERE id = $1`,
            [userId]
        );

        return rows[0] ?? null;
    }
}

export async function registerFailedLoginAttemptForUser(
    userId: number,
    lockUntil: Date | null
): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1,
                 last_failed_login_at = CURRENT_TIMESTAMP,
                 locked_until = COALESCE($2, locked_until),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [userId, lockUntil]
        );
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        try {
            await query(
                `UPDATE admin_users
                 SET "failedLoginAttempts" = COALESCE("failedLoginAttempts", 0) + 1,
                     "lastFailedLoginAt" = CURRENT_TIMESTAMP,
                     "lockedUntil" = COALESCE($2, "lockedUntil"),
                     "updatedAt" = CURRENT_TIMESTAMP
                 WHERE id = $1`,
                [userId, lockUntil]
            );
        } catch (fallbackError) {
            if (!isMissingTimestampColumnError(fallbackError)) {
                throw fallbackError;
            }

            await query(
                `UPDATE admin_users
                 SET failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1,
                     last_failed_login_at = CURRENT_TIMESTAMP,
                     locked_until = COALESCE($2, locked_until)
                 WHERE id = $1`,
                [userId, lockUntil]
            );
        }
    }
}

export async function clearFailedLoginAttemptsForUser(userId: number): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET failed_login_attempts = 0,
                 last_failed_login_at = NULL,
                 locked_until = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [userId]
        );
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        try {
            await query(
                `UPDATE admin_users
                 SET "failedLoginAttempts" = 0,
                     "lastFailedLoginAt" = NULL,
                     "lockedUntil" = NULL,
                     "updatedAt" = CURRENT_TIMESTAMP
                 WHERE id = $1`,
                [userId]
            );
        } catch (fallbackError) {
            if (!isMissingTimestampColumnError(fallbackError)) {
                throw fallbackError;
            }

            await query(
                `UPDATE admin_users
                 SET failed_login_attempts = 0,
                     last_failed_login_at = NULL,
                     locked_until = NULL
                 WHERE id = $1`,
                [userId]
            );
        }
    }
}

export async function updateAdminLoginContext(input: {
    userId: number;
    ipAddress: string;
    deviceFingerprint: string;
}): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET last_login = CURRENT_TIMESTAMP,
                 last_login_ip = $2,
                 last_login_fingerprint = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [input.userId, input.ipAddress, input.deviceFingerprint]
        );
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        try {
            await query(
                `UPDATE admin_users
                 SET "lastLogin" = CURRENT_TIMESTAMP,
                     "lastLoginIp" = $2,
                     "lastLoginFingerprint" = $3,
                     "updatedAt" = CURRENT_TIMESTAMP
                 WHERE id = $1`,
                [input.userId, input.ipAddress, input.deviceFingerprint]
            );
        } catch (fallbackError) {
            if (!isMissingTimestampColumnError(fallbackError)) {
                throw fallbackError;
            }

            await query(
                `UPDATE admin_users
                 SET last_login = CURRENT_TIMESTAMP,
                     last_login_ip = $2,
                     last_login_fingerprint = $3
                 WHERE id = $1`,
                [input.userId, input.ipAddress, input.deviceFingerprint]
            );
        }
    }
}

export async function upsertAdminTwoFactorSecrets(input: {
    userId: number;
    totpSecretEncrypted: string;
    backupCodesEncrypted: string;
    enableTotp: boolean;
}): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET totp_secret_encrypted = $2,
                 backup_codes_encrypted = $3,
                 totp_enabled = $4,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [
                input.userId,
                input.totpSecretEncrypted,
                input.backupCodesEncrypted,
                input.enableTotp ? 1 : 0,
            ]
        );
    } catch (error) {
        if (!isMissingTimestampColumnError(error)) {
            throw error;
        }

        await query(
            `UPDATE admin_users
             SET totp_secret_encrypted = $2,
                 backup_codes_encrypted = $3,
                 totp_enabled = $4
             WHERE id = $1`,
            [
                input.userId,
                input.totpSecretEncrypted,
                input.backupCodesEncrypted,
                input.enableTotp ? 1 : 0,
            ]
        );
    }
}

export async function updateBackupCodesForUser(
    userId: number,
    backupCodesEncrypted: string
): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET backup_codes_encrypted = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [userId, backupCodesEncrypted]
        );
    } catch (error) {
        if (!isMissingTimestampColumnError(error)) {
            throw error;
        }

        await query(
            `UPDATE admin_users
             SET backup_codes_encrypted = $2
             WHERE id = $1`,
            [userId, backupCodesEncrypted]
        );
    }
}

export async function disableTwoFactorForUser(userId: number): Promise<void> {
    try {
        await query(
            `UPDATE admin_users
             SET totp_enabled = 0,
                 totp_secret_encrypted = NULL,
                 backup_codes_encrypted = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [userId]
        );
    } catch (error) {
        if (!isMissingTimestampColumnError(error)) {
            throw error;
        }

        await query(
            `UPDATE admin_users
             SET totp_enabled = 0,
                 totp_secret_encrypted = NULL,
                 backup_codes_encrypted = NULL
             WHERE id = $1`,
            [userId]
        );
    }
}

export async function createAuthSession(input: {
    userId: number;
    refreshTokenHash: string;
    sessionExpiresAt: Date;
    ipAddress: string;
    userAgent: string;
    deviceFingerprint: string;
}): Promise<void> {
    try {
        await query(
            `INSERT INTO auth_sessions
                (admin_user_id, refresh_token_hash, ip_address, user_agent, device_fingerprint, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                input.userId,
                input.refreshTokenHash,
                input.ipAddress,
                input.userAgent,
                input.deviceFingerprint,
                input.sessionExpiresAt,
            ]
        );
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }
    }
}

export async function getAuthSessionByRefreshHash(
    refreshTokenHash: string
): Promise<AuthSessionRecord | null> {
    try {
        const { rows } = await query<AuthSessionRecord>(
            `SELECT id, admin_user_id, refresh_token_hash, device_fingerprint, ip_address, user_agent, expires_at, revoked_at
             FROM auth_sessions
             WHERE refresh_token_hash = $1
             LIMIT 1`,
            [refreshTokenHash]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }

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
        await query(
            `UPDATE auth_sessions
             SET refresh_token_hash = $2,
                 expires_at = $3,
                 ip_address = $4,
                 user_agent = $5,
                 device_fingerprint = $6,
                 last_rotated_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [
                input.sessionId,
                input.refreshTokenHash,
                input.sessionExpiresAt,
                input.ipAddress,
                input.userAgent,
                input.deviceFingerprint,
            ]
        );
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }
    }
}

export async function revokeAuthSessionById(sessionId: number): Promise<void> {
    try {
        await query(
            `UPDATE auth_sessions
             SET revoked_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [sessionId]
        );
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }
    }
}

export async function revokeAuthSessionByRefreshHash(refreshTokenHash: string): Promise<void> {
    try {
        await query(
            `UPDATE auth_sessions
             SET revoked_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE refresh_token_hash = $1`,
            [refreshTokenHash]
        );
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }
    }
}

export async function revokeAllSessionsForUser(userId: number): Promise<void> {
    try {
        await query(
            `UPDATE auth_sessions
             SET revoked_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE admin_user_id = $1 AND revoked_at IS NULL`,
            [userId]
        );
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }
    }
}

export async function revokeActiveSessionsForUser(userId: number): Promise<number> {
    try {
        const { rowCount } = await query(
            `UPDATE auth_sessions
             SET revoked_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE admin_user_id = $1
               AND revoked_at IS NULL
               AND expires_at > CURRENT_TIMESTAMP`,
            [userId]
        );

        return rowCount ?? 0;
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }

        return 0;
    }
}

export async function getAuthSessionOverviewForUser(userId: number): Promise<AuthSessionOverview> {
    try {
        const { rows } = await query<AuthSessionOverviewRow>(
            `SELECT
                id,
                ip_address,
                user_agent,
                device_fingerprint,
                expires_at,
                revoked_at,
                last_rotated_at,
                created_at
             FROM auth_sessions
             WHERE admin_user_id = $1
             ORDER BY created_at DESC`,
            [userId]
        );

        let activeSessions = 0;
        let expiredSessions = 0;
        let revokedSessions = 0;

        const sessions = rows.map((row) => {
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
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }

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

function parseNumericDetailValue(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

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
        const { rows } = await query<AuthSessionTerminationAuditRow>(
            `SELECT
                aal.id,
                aal.event_type,
                aal.status,
                aal.request_id,
                aal.ip_address,
                aal.created_at,
                aal.detail_json,
                aal.admin_user_id AS actor_user_id,
                actor.email AS actor_email
             FROM auth_audit_log aal
             LEFT JOIN admin_users actor ON actor.id = aal.admin_user_id
             WHERE aal.event_type IN ('auth.session.remote_termination', 'auth.session.remote_termination.noop')
               AND aal.detail_json ->> 'targetUserId' = $1
             ORDER BY aal.created_at DESC
             LIMIT $2`,
            [String(userId), safeLimit]
        );

        return rows.map((row) => {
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
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }

        return [];
    }
}

export async function hasKnownDeviceFingerprint(
    userId: number,
    deviceFingerprint: string
): Promise<boolean> {
    try {
        const { rows } = await query<{ found: number }>(
            `SELECT 1 as found
             FROM auth_sessions
             WHERE admin_user_id = $1
               AND device_fingerprint = $2
               AND revoked_at IS NULL
               AND expires_at > CURRENT_TIMESTAMP
             LIMIT 1`,
            [userId, deviceFingerprint]
        );

        return rows.length > 0;
    } catch (error) {
        if (!isMissingAuthSessionsSchemaError(error)) {
            throw error;
        }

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
    // Defense-in-depth: truncate user-agent to prevent oversized or injected values
    const safeUserAgent = input.userAgent.slice(0, 512);
    await query(
        `INSERT INTO auth_audit_log
            (admin_user_id, event_type, status, request_id, ip_address, user_agent, detail_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
            input.adminUserId,
            input.eventType,
            input.status,
            input.requestId,
            input.ipAddress,
            safeUserAgent,
            JSON.stringify(input.detail),
        ]
    );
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
    const conditions: string[] = [];
    const params: (string | number)[] = [];
    let paramIdx = 1;

    if (options.eventType) {
        conditions.push(`aal.event_type = $${paramIdx++}`);
        params.push(options.eventType);
    }

    if (options.userId) {
        conditions.push(`aal.admin_user_id = $${paramIdx++}`);
        params.push(options.userId);
    }

    if (options.status) {
        conditions.push(`aal.status = $${paramIdx++}`);
        params.push(options.status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const countResult = await query<{ count: string }>(
            `SELECT COUNT(*) AS count FROM auth_audit_log aal ${whereClause}`,
            params
        );
        const total = Number.parseInt(countResult.rows[0]?.count ?? '0', 10);

        const offset = (options.page - 1) * options.limit;
        const dataParams = [...params, options.limit, offset];

        const { rows } = await query<AuditLogRow>(
            `SELECT
                aal.id,
                aal.admin_user_id,
                aal.event_type,
                aal.status,
                aal.request_id,
                aal.ip_address,
                aal.user_agent,
                aal.detail_json,
                aal.created_at,
                au.email AS actor_email
             FROM auth_audit_log aal
             LEFT JOIN admin_users au ON au.id = aal.admin_user_id
             ${whereClause}
             ORDER BY aal.created_at DESC
             LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
            dataParams
        );

        const items: AuditLogItem[] = rows.map((row) => ({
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
        if (isMissingAuthSessionsSchemaError(error)) {
            return { items: [], total: 0 };
        }
        throw error;
    }
}

export async function countSuperadminUsers(): Promise<number> {
    const { rows } = await query<{ count: string }>(
        "SELECT COUNT(*) AS count FROM admin_users WHERE role = 'superadmin'"
    );
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

// ── Password history (reuse prevention) ────────────────────────────────────

/**
 * Retrieves the most recent password hashes for a user.
 * Used to prevent password reuse (NIST 800-63B).
 */
export async function getPasswordHistoryForUser(userId: number, depth: number): Promise<string[]> {
    try {
        const { rows } = await query<{ password_hash: string }>(
            `SELECT password_hash FROM password_history
             WHERE admin_user_id = $1
             ORDER BY created_at DESC
             LIMIT $2`,
            [userId, depth]
        );
        return rows.map((row) => row.password_hash);
    } catch {
        // Table may not exist yet in legacy schemas
        return [];
    }
}

/**
 * Records a password hash in the history table and prunes old entries
 * beyond the configured depth.
 */
export async function recordPasswordInHistory(
    userId: number,
    passwordHash: string,
    maxEntries: number
): Promise<void> {
    try {
        await query('INSERT INTO password_history (admin_user_id, password_hash) VALUES ($1, $2)', [
            userId,
            passwordHash,
        ]);

        // Prune entries beyond the retention window
        await query(
            `DELETE FROM password_history
             WHERE admin_user_id = $1
               AND id NOT IN (
                   SELECT id FROM password_history
                   WHERE admin_user_id = $1
                   ORDER BY created_at DESC
                   LIMIT $2
               )`,
            [userId, maxEntries]
        );
    } catch {
        // Password history is best-effort if table does not exist
    }
}
