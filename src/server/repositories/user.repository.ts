import { query } from '@/db/drizzle';

function isUndefinedColumnError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    return 'code' in error && (error as { code?: string }).code === '42703';
}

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
    last_login: string | null;
    created_at: string;
};

export type AdminUserMe = {
    id: number;
    email: string;
    name: string;
    role: string;
    last_login: string | null;
};

export type AdminUserPassword = {
    id: number;
    password_hash: string;
};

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
                COALESCE(failed_login_attempts, 0) as failed_login_attempts,
                locked_until,
                COALESCE(totp_enabled, 0) as totp_enabled,
                totp_secret_encrypted,
                backup_codes_encrypted,
                last_login_ip,
                last_login_fingerprint
            FROM admin_users
            WHERE email = $1 AND is_active = 1`,
            [email]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        try {
            const { rows } = await query<AdminUserWithPassword>(
                `SELECT
                    id,
                    email,
                    "passwordHash" AS password_hash,
                    name,
                    role,
                    COALESCE("failedLoginAttempts", 0) AS failed_login_attempts,
                    "lockedUntil" AS locked_until,
                    COALESCE("totpEnabled", 0) AS totp_enabled,
                    "totpSecretEncrypted" AS totp_secret_encrypted,
                    "backupCodesEncrypted" AS backup_codes_encrypted,
                    "lastLoginIp" AS last_login_ip,
                    "lastLoginFingerprint" AS last_login_fingerprint
                FROM admin_users
                WHERE email = $1 AND "isActive" = 1`,
                [email]
            );

            return rows[0] ?? null;
        } catch (legacyError) {
            if (!isUndefinedColumnError(legacyError)) {
                throw legacyError;
            }

            const { rows } = await query<AdminUserWithPassword>(
                `SELECT
                    id,
                    email,
                    COALESCE(password_hash, "passwordHash") AS password_hash,
                    name,
                    role,
                    0 AS failed_login_attempts,
                    NULL::timestamp AS locked_until,
                    0 AS totp_enabled,
                    NULL::text AS totp_secret_encrypted,
                    NULL::text AS backup_codes_encrypted,
                    NULL::text AS last_login_ip,
                    NULL::text AS last_login_fingerprint
                FROM admin_users
                WHERE email = $1`,
                [email]
            );

            return rows[0] ?? null;
        }
    }
}

export async function updateAdminLastLogin(userId: number): Promise<void> {
    try {
        await query('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [
            userId,
        ]);
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        await query('UPDATE admin_users SET "lastLogin" = CURRENT_TIMESTAMP WHERE id = $1', [
            userId,
        ]);
    }
}

export async function findAdminUserById(userId: number): Promise<AdminUserMe | null> {
    try {
        const { rows } = await query<AdminUserMe>(
            'SELECT id, email, name, role, last_login FROM admin_users WHERE id = $1',
            [userId]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        const { rows } = await query<AdminUserMe>(
            'SELECT id, email, name, role, "lastLogin" AS last_login FROM admin_users WHERE id = $1',
            [userId]
        );

        return rows[0] ?? null;
    }
}

export async function findAdminUserPasswordById(userId: number): Promise<AdminUserPassword | null> {
    try {
        const { rows } = await query<AdminUserPassword>(
            'SELECT id, password_hash FROM admin_users WHERE id = $1',
            [userId]
        );

        return rows[0] ?? null;
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        const { rows } = await query<AdminUserPassword>(
            'SELECT id, "passwordHash" AS password_hash FROM admin_users WHERE id = $1',
            [userId]
        );

        return rows[0] ?? null;
    }
}

export async function countAdminUsers(): Promise<number> {
    const { rows } = await query<{ count: string }>('SELECT COUNT(*) as count FROM admin_users');
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function findAdminUserByEmail(email: string): Promise<AdminUser | null> {
    const { rows } = await query<AdminUser>(
        'SELECT id, email, name, role FROM admin_users WHERE email = $1',
        [email]
    );

    return rows[0] ?? null;
}

export async function insertAdminUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    role: string;
}): Promise<AdminUser> {
    const { rows } = await query<AdminUser>(
        'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
        [input.email, input.passwordHash, input.name, input.role]
    );

    return rows[0];
}

export async function updateAdminUserPassword(userId: number, passwordHash: string): Promise<void> {
    try {
        await query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [
            passwordHash,
            userId,
        ]);
    } catch (error) {
        if (!isUndefinedColumnError(error)) {
            throw error;
        }

        await query('UPDATE admin_users SET "passwordHash" = $1 WHERE id = $2', [
            passwordHash,
            userId,
        ]);
    }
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

        const { rows } = await query<AdminUserListItem>(
            `SELECT
                id,
                email,
                name,
                role,
                COALESCE("isActive", 1) AS is_active,
                COALESCE("totpEnabled", 0) AS totp_enabled,
                "lastLogin" AS last_login,
                "createdAt" AS created_at
             FROM admin_users
             ORDER BY "createdAt" DESC`
        );

        return rows;
    }
}

export async function deleteAdminUser(userId: number): Promise<void> {
    await query('DELETE FROM admin_users WHERE id = $1', [userId]);
}
