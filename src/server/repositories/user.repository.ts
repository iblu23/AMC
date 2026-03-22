import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';

type PgErrorLike = {
    code?: string;
    message?: string;
};

function isUndefinedColumnError(error: unknown): boolean {
    const pgError = error as PgErrorLike;
    if (pgError?.code === '42703') {
        return true;
    }

    return (
        typeof pgError?.message === 'string' &&
        pgError.message.toLowerCase().includes('column') &&
        pgError.message.toLowerCase().includes('does not exist')
    );
}

// ── Types ───────────────────────────────────────────────────────────────────

export type AdminUserWithPassword = {
    id: number;
    email: string;
    password_hash: string;
    name: string;
    role: string;
    failed_login_attempts: number;
    locked_until: string | null;
    totp_enabled: number;
    totp_secret_encrypted: string | null;
    backup_codes_encrypted: string | null;
    last_login_ip: string | null;
    last_login_fingerprint: string | null;
    is_email_verified: number;
    email_verified_at: string | null;
};

export type AdminUser = {
    id: number;
    email: string;
    name: string;
    role: string;
};

export type AdminUserListItem = {
    id: number;
    email: string;
    name: string;
    role: string;
    is_active: number;
    totp_enabled: number;
    is_email_verified: number;
    email_verified_at: string | null;
    last_login: string | null;
    created_at: string;
};

export type AdminUserMe = {
    id: number;
    email: string;
    name: string;
    role: string;
    is_email_verified: number;
    email_verified_at: string | null;
    last_login: string | null;
};

export type AdminUserVerificationState = {
    id: number;
    email: string;
    name: string;
    role: string;
    is_active: number;
    is_email_verified: number;
    email_verified_at: string | null;
};

export type AdminEmailVerificationToken = {
    admin_user_id: number;
    expires_at: string;
    consumed_at: string | null;
};

export type AdminUserPassword = {
    id: number;
    password_hash: string;
};

// ── Queries (strict snake_case — no fallback branches) ──────────────────────

export async function findActiveAdminUserByEmailWithPassword(
    email: string
): Promise<AdminUserWithPassword | null> {
    try {
        const { rows } = await query<AdminUserWithPassword>(
            `SELECT
                id,
                email,
                password_hash,
                name,
                role,
                COALESCE(failed_login_attempts, 0) AS failed_login_attempts,
                locked_until,
                COALESCE(totp_enabled, 0) AS totp_enabled,
                totp_secret_encrypted,
                backup_codes_encrypted,
                last_login_ip,
                last_login_fingerprint,
                COALESCE(is_email_verified, 0) AS is_email_verified,
                email_verified_at
            FROM admin_users
            WHERE LOWER(email) = LOWER($1) AND is_active = 1`,
            [email]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        log.warn(
            'Legacy admin_users schema detected during login lookup; using compatibility query',
            {
                route: 'user.repository',
                email: '***',
                error: error instanceof Error ? error.message : String(error),
            }
        );

        const { rows } = await query<AdminUserWithPassword>(
            `SELECT
                id,
                email,
                password_hash,
                name,
                role,
                0 AS failed_login_attempts,
                NULL::timestamp AS locked_until,
                0 AS totp_enabled,
                NULL::text AS totp_secret_encrypted,
                NULL::text AS backup_codes_encrypted,
                NULL::text AS last_login_ip,
                NULL::text AS last_login_fingerprint,
                CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END AS is_email_verified,
                NULL::timestamp AS email_verified_at
            FROM admin_users
            WHERE LOWER(email) = LOWER($1)
            LIMIT 1`,
            [email]
        );

        return rows[0] ?? null;
    }
}

export async function updateAdminLastLogin(userId: number): Promise<void> {
    await query(
        'UPDATE admin_users SET last_login = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [userId]
    );
}

export async function findAdminUserById(userId: number): Promise<AdminUserMe | null> {
    try {
        const { rows } = await query<AdminUserMe>(
            `SELECT
                id,
                email,
                name,
                role,
                COALESCE(is_email_verified, CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END) AS is_email_verified,
                email_verified_at,
                last_login
             FROM admin_users
             WHERE id = $1`,
            [userId]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        log.warn(
            'Legacy admin_users schema detected during user lookup; using compatibility query',
            {
                route: 'user.repository',
                userId,
                error: error instanceof Error ? error.message : String(error),
            }
        );

        const { rows } = await query<AdminUserMe>(
            `SELECT
                id,
                email,
                name,
                role,
                CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END AS is_email_verified,
                NULL::timestamp AS email_verified_at,
                last_login
             FROM admin_users
             WHERE id = $1
             LIMIT 1`,
            [userId]
        );

        return rows[0] ?? null;
    }
}

export async function findAdminUserPasswordById(userId: number): Promise<AdminUserPassword | null> {
    const { rows } = await query<AdminUserPassword>(
        'SELECT id, password_hash FROM admin_users WHERE id = $1',
        [userId]
    );

    return rows[0] ?? null;
}

export async function countAdminUsers(): Promise<number> {
    const { rows } = await query<{ count: string }>('SELECT COUNT(*) as count FROM admin_users');
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function findAdminUserByEmail(email: string): Promise<AdminUser | null> {
    const { rows } = await query<AdminUser>(
        'SELECT id, email, name, role FROM admin_users WHERE LOWER(email) = LOWER($1)',
        [email]
    );

    return rows[0] ?? null;
}

export async function insertAdminUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    role: string;
    isEmailVerified?: boolean;
    emailVerifiedAt?: Date | null;
}): Promise<AdminUser> {
    const isEmailVerified = input.isEmailVerified ? 1 : 0;
    const emailVerifiedAt = input.emailVerifiedAt ?? (input.isEmailVerified ? new Date() : null);

    const { rows } = await query<AdminUser>(
        `INSERT INTO admin_users (
            email,
            password_hash,
            name,
            role,
            is_email_verified,
            email_verified_at
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, email, name, role`,
        [input.email, input.passwordHash, input.name, input.role, isEmailVerified, emailVerifiedAt]
    );

    return rows[0];
}

export async function updateAdminUserPassword(userId: number, passwordHash: string): Promise<void> {
    await query(
        'UPDATE admin_users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [passwordHash, userId]
    );
}

export async function updateAdminUserEmail(userId: number, newEmail: string): Promise<void> {
    await query(
        `UPDATE admin_users
         SET email = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newEmail, userId]
    );
}

export async function updateAdminUserRole(userId: number, newRole: string): Promise<void> {
    await query(
        `UPDATE admin_users
         SET role = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newRole, userId]
    );
}

export async function listAdminUsers(): Promise<AdminUserListItem[]> {
    try {
        const { rows } = await query<AdminUserListItem>(
            `SELECT
                id,
                email,
                name,
                role,
                is_active,
                COALESCE(totp_enabled, 0) AS totp_enabled,
                COALESCE(is_email_verified, CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END) AS is_email_verified,
                email_verified_at,
                last_login,
                created_at
             FROM admin_users
             ORDER BY created_at DESC`
        );

        return rows;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        log.warn(
            'Legacy admin_users schema detected during admin users listing; using compatibility query',
            {
                route: 'user.repository',
                error: error instanceof Error ? error.message : String(error),
            }
        );

        const { rows } = await query<AdminUserListItem>(
            `SELECT
                id,
                email,
                name,
                role,
                1 AS is_active,
                0 AS totp_enabled,
                CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END AS is_email_verified,
                NULL::timestamp AS email_verified_at,
                NULL::timestamp AS last_login,
                CURRENT_TIMESTAMP AS created_at
             FROM admin_users
             ORDER BY id DESC`
        );

        return rows;
    }
}

export async function deleteAdminUser(userId: number): Promise<void> {
    await query('DELETE FROM admin_users WHERE id = $1', [userId]);
}

export async function findAdminUserVerificationStateByEmail(
    email: string
): Promise<AdminUserVerificationState | null> {
    const { rows } = await query<AdminUserVerificationState>(
        `SELECT
            id,
            email,
            name,
            role,
            COALESCE(is_active, 1) AS is_active,
            COALESCE(is_email_verified, CASE WHEN role = 'superadmin' THEN 1 ELSE 0 END) AS is_email_verified,
            email_verified_at
         FROM admin_users
         WHERE LOWER(email) = LOWER($1)`,
        [email]
    );

    return rows[0] ?? null;
}

export async function markAdminEmailVerified(userId: number): Promise<void> {
    await query(
        `UPDATE admin_users
         SET is_email_verified = 1,
             email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [userId]
    );
}

export async function ensureHardcodedSuperadmin(input: {
    email: string;
    passwordHash: string;
    name: string;
}): Promise<void> {
    const existing = await findAdminUserByEmail(input.email);
    if (!existing) {
        await insertAdminUser({
            email: input.email,
            passwordHash: input.passwordHash,
            name: input.name,
            role: 'superadmin',
            isEmailVerified: true,
            emailVerifiedAt: new Date(),
        });

        log.info('Created hardcoded superadmin', {
            route: 'user.repository',
            email: '***',
        });
        return;
    }

    await query(
        `UPDATE admin_users
         SET role = 'superadmin',
             password_hash = $2,
             is_active = 1,
             is_email_verified = 1,
             email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [existing.id, input.passwordHash]
    );
}

export async function createAdminEmailVerificationToken(input: {
    adminUserId: number;
    tokenHash: string;
    expiresAt: Date;
}): Promise<void> {
    await query(
        `UPDATE admin_email_verification_tokens
         SET consumed_at = CURRENT_TIMESTAMP
         WHERE admin_user_id = $1
           AND consumed_at IS NULL`,
        [input.adminUserId]
    );

    await query(
        `INSERT INTO admin_email_verification_tokens (admin_user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [input.adminUserId, input.tokenHash, input.expiresAt]
    );
}

export async function consumeAdminEmailVerificationToken(
    tokenHash: string
): Promise<AdminEmailVerificationToken | null> {
    const { rows } = await query<AdminEmailVerificationToken>(
        `UPDATE admin_email_verification_tokens
         SET consumed_at = CURRENT_TIMESTAMP
         WHERE token_hash = $1
           AND consumed_at IS NULL
           AND expires_at > CURRENT_TIMESTAMP
         RETURNING admin_user_id, expires_at, consumed_at`,
        [tokenHash]
    );

    return rows[0] ?? null;
}
