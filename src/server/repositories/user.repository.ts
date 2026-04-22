import { db } from '@/db/drizzle';
import { query as executeRawSql } from '@/db/query';
import { adminUsers, adminEmailVerificationTokens } from '@/db/schema';
import { and, count, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

type PgErrorLike = {
    code?: string;
    message?: string;
    cause?: unknown;
};

function resolvePgErrorLike(error: unknown): PgErrorLike | null {
    if (!error || typeof error !== 'object') {
        return null;
    }

    const candidate = error as PgErrorLike;
    if (candidate.cause && typeof candidate.cause === 'object') {
        const nested = resolvePgErrorLike(candidate.cause);
        if (nested) {
            return nested;
        }
    }

    if (typeof candidate.code === 'string' || typeof candidate.message === 'string') {
        return candidate;
    }

    return null;
}

function isUndefinedColumnError(error: unknown): boolean {
    const pgError = resolvePgErrorLike(error);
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
    permissions: string[];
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

// ── Queries (Drizzle ORM) ──────────────────────────────────────────────────

export async function findActiveAdminUserByEmailWithPassword(
    email: string
): Promise<AdminUserWithPassword | null> {
    try {
        const rows = await db
            .select({
                id: adminUsers.id,
                email: adminUsers.email,
                password_hash: adminUsers.passwordHash,
                name: adminUsers.name,
                role: adminUsers.role,
                failed_login_attempts: sql<number>`COALESCE(${adminUsers.failedLoginAttempts}, 0)`,
                locked_until: adminUsers.lockedUntil,
                totp_enabled: sql<number>`COALESCE(${adminUsers.totpEnabled}, 0)`,
                totp_secret_encrypted: adminUsers.totpSecretEncrypted,
                backup_codes_encrypted: adminUsers.backupCodesEncrypted,
                last_login_ip: adminUsers.lastLoginIp,
                last_login_fingerprint: adminUsers.lastLoginFingerprint,
                is_email_verified: sql<number>`COALESCE(${adminUsers.isEmailVerified}, 0)`,
                email_verified_at: adminUsers.emailVerifiedAt,
            })
            .from(adminUsers)
            .where(
                and(sql`LOWER(${adminUsers.email}) = LOWER(${email})`, eq(adminUsers.isActive, 1))
            )
            .limit(1);

        return (rows[0] as AdminUserWithPassword | undefined) ?? null;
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

        const result = await executeRawSql<AdminUserWithPassword>(
            `
                SELECT
                    au.id,
                    au.email,
                    COALESCE(to_jsonb(au)->>'password_hash', to_jsonb(au)->>'passwordHash') AS password_hash,
                    au.name,
                    au.role,
                    COALESCE(
                        NULLIF(to_jsonb(au)->>'failed_login_attempts', '')::integer,
                        NULLIF(to_jsonb(au)->>'failedLoginAttempts', '')::integer,
                        0
                    ) AS failed_login_attempts,
                    COALESCE(to_jsonb(au)->>'locked_until', to_jsonb(au)->>'lockedUntil') AS locked_until,
                    COALESCE(
                        NULLIF(to_jsonb(au)->>'totp_enabled', '')::integer,
                        NULLIF(to_jsonb(au)->>'totpEnabled', '')::integer,
                        0
                    ) AS totp_enabled,
                    COALESCE(to_jsonb(au)->>'totp_secret_encrypted', to_jsonb(au)->>'totpSecretEncrypted') AS totp_secret_encrypted,
                    COALESCE(to_jsonb(au)->>'backup_codes_encrypted', to_jsonb(au)->>'backupCodesEncrypted') AS backup_codes_encrypted,
                    COALESCE(to_jsonb(au)->>'last_login_ip', to_jsonb(au)->>'lastLoginIp') AS last_login_ip,
                    COALESCE(to_jsonb(au)->>'last_login_fingerprint', to_jsonb(au)->>'lastLoginFingerprint') AS last_login_fingerprint,
                    COALESCE(
                        NULLIF(to_jsonb(au)->>'is_email_verified', '')::integer,
                        NULLIF(to_jsonb(au)->>'isEmailVerified', '')::integer,
                        CASE WHEN au.role = 'superadmin' THEN 1 ELSE 0 END
                    ) AS is_email_verified,
                    COALESCE(to_jsonb(au)->>'email_verified_at', to_jsonb(au)->>'emailVerifiedAt') AS email_verified_at
                FROM admin_users au
                WHERE LOWER(au.email) = LOWER($1)
                  AND COALESCE(
                      NULLIF(to_jsonb(au)->>'is_active', '')::integer,
                      NULLIF(to_jsonb(au)->>'isActive', '')::integer,
                      1
                  ) = 1
                  AND COALESCE(to_jsonb(au)->>'password_hash', to_jsonb(au)->>'passwordHash') IS NOT NULL
                LIMIT 1
            `,
            [email]
        );

        return result.rows[0] ?? null;
    }
}

export async function updateAdminLastLogin(userId: number): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            lastLogin: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function findAdminUserById(userId: number): Promise<AdminUserMe | null> {
    try {
        const rows = await db
            .select({
                id: adminUsers.id,
                email: adminUsers.email,
                name: adminUsers.name,
                role: adminUsers.role,
                permissions: adminUsers.permissions,
                is_email_verified: sql<number>`COALESCE(${adminUsers.isEmailVerified}, CASE WHEN ${adminUsers.role} = 'superadmin' THEN 1 ELSE 0 END)`,
                email_verified_at: adminUsers.emailVerifiedAt,
                last_login: adminUsers.lastLogin,
            })
            .from(adminUsers)
            .where(eq(adminUsers.id, userId))
            .limit(1);

        return (rows[0] as AdminUserMe | undefined) ?? null;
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

        const rows = await db
            .select({
                id: adminUsers.id,
                email: adminUsers.email,
                name: adminUsers.name,
                role: adminUsers.role,
                permissions: sql<string[]>`'[]'::json`,
                is_email_verified: sql<number>`CASE WHEN ${adminUsers.role} = 'superadmin' THEN 1 ELSE 0 END`,
                email_verified_at: sql<string | null>`NULL::timestamp`,
                last_login: adminUsers.lastLogin,
            })
            .from(adminUsers)
            .where(eq(adminUsers.id, userId))
            .limit(1);

        return (rows[0] as AdminUserMe | undefined) ?? null;
    }
}

export async function findAdminUserPasswordById(userId: number): Promise<AdminUserPassword | null> {
    const rows = await db
        .select({
            id: adminUsers.id,
            password_hash: adminUsers.passwordHash,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, userId))
        .limit(1);

    return rows[0] ?? null;
}

export async function countAdminUsers(): Promise<number> {
    const rows = await db.select({ count: count() }).from(adminUsers);
    return Number(rows[0]?.count ?? 0);
}

export async function findAdminUserByEmail(email: string): Promise<AdminUser | null> {
    const rows = await db
        .select({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
        })
        .from(adminUsers)
        .where(sql`LOWER(${adminUsers.email}) = LOWER(${email})`)
        .limit(1);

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

    const rows = await db
        .insert(adminUsers)
        .values({
            email: input.email,
            passwordHash: input.passwordHash,
            name: input.name,
            role: input.role,
            isEmailVerified: isEmailVerified,
            emailVerifiedAt: emailVerifiedAt,
        })
        .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
        });

    return rows[0];
}

export async function updateAdminUserPassword(userId: number, passwordHash: string): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            passwordHash: passwordHash,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function updateAdminUserEmail(userId: number, newEmail: string): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            email: newEmail,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function updateAdminUserRole(userId: number, newRole: string): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            role: newRole,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
}

export async function listAdminUsers(): Promise<AdminUserListItem[]> {
    try {
        const rows = await db
            .select({
                id: adminUsers.id,
                email: adminUsers.email,
                name: adminUsers.name,
                role: adminUsers.role,
                is_active: adminUsers.isActive,
                totp_enabled: sql<number>`COALESCE(${adminUsers.totpEnabled}, 0)`,
                is_email_verified: sql<number>`COALESCE(${adminUsers.isEmailVerified}, CASE WHEN ${adminUsers.role} = 'superadmin' THEN 1 ELSE 0 END)`,
                email_verified_at: adminUsers.emailVerifiedAt,
                last_login: adminUsers.lastLogin,
                created_at: adminUsers.createdAt,
            })
            .from(adminUsers)
            .orderBy(desc(adminUsers.createdAt));

        return rows as unknown as AdminUserListItem[];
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

        const rows = await db
            .select({
                id: adminUsers.id,
                email: adminUsers.email,
                name: adminUsers.name,
                role: adminUsers.role,
                is_active: sql<number>`1`,
                totp_enabled: sql<number>`0`,
                is_email_verified: sql<number>`CASE WHEN ${adminUsers.role} = 'superadmin' THEN 1 ELSE 0 END`,
                email_verified_at: sql<string | null>`NULL::timestamp`,
                last_login: sql<string | null>`NULL::timestamp`,
                created_at: sql<string>`CURRENT_TIMESTAMP`,
            })
            .from(adminUsers)
            .orderBy(desc(adminUsers.id));

        return rows as unknown as AdminUserListItem[];
    }
}

export async function deleteAdminUser(userId: number): Promise<void> {
    await db.delete(adminUsers).where(eq(adminUsers.id, userId));
}

export async function findAdminUserVerificationStateByEmail(
    email: string
): Promise<AdminUserVerificationState | null> {
    const rows = await db
        .select({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
            is_active: sql<number>`COALESCE(${adminUsers.isActive}, 1)`,
            is_email_verified: sql<number>`COALESCE(${adminUsers.isEmailVerified}, CASE WHEN ${adminUsers.role} = 'superadmin' THEN 1 ELSE 0 END)`,
            email_verified_at: adminUsers.emailVerifiedAt,
        })
        .from(adminUsers)
        .where(sql`LOWER(${adminUsers.email}) = LOWER(${email})`)
        .limit(1);

    return (rows[0] as AdminUserVerificationState | undefined) ?? null;
}

export async function markAdminEmailVerified(userId: number): Promise<void> {
    await db
        .update(adminUsers)
        .set({
            isEmailVerified: 1,
            emailVerifiedAt: sql`COALESCE(${adminUsers.emailVerifiedAt}, CURRENT_TIMESTAMP)`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, userId));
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

    await db
        .update(adminUsers)
        .set({
            role: 'superadmin',
            passwordHash: input.passwordHash,
            isActive: 1,
            isEmailVerified: 1,
            emailVerifiedAt: sql`COALESCE(${adminUsers.emailVerifiedAt}, CURRENT_TIMESTAMP)`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(adminUsers.id, existing.id));
}

export async function createAdminEmailVerificationToken(input: {
    adminUserId: number;
    tokenHash: string;
    expiresAt: Date;
}): Promise<void> {
    await db
        .update(adminEmailVerificationTokens)
        .set({ consumedAt: sql`CURRENT_TIMESTAMP` })
        .where(
            and(
                eq(adminEmailVerificationTokens.adminUserId, input.adminUserId),
                isNull(adminEmailVerificationTokens.consumedAt)
            )
        );

    await db.insert(adminEmailVerificationTokens).values({
        adminUserId: input.adminUserId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
    });
}

export async function consumeAdminEmailVerificationToken(
    tokenHash: string
): Promise<AdminEmailVerificationToken | null> {
    const rows = await db
        .update(adminEmailVerificationTokens)
        .set({ consumedAt: sql`CURRENT_TIMESTAMP` })
        .where(
            and(
                eq(adminEmailVerificationTokens.tokenHash, tokenHash),
                isNull(adminEmailVerificationTokens.consumedAt),
                gt(adminEmailVerificationTokens.expiresAt, sql`CURRENT_TIMESTAMP`)
            )
        )
        .returning({
            admin_user_id: adminEmailVerificationTokens.adminUserId,
            expires_at: adminEmailVerificationTokens.expiresAt,
            consumed_at: adminEmailVerificationTokens.consumedAt,
        });

    return (rows[0] as unknown as AdminEmailVerificationToken | undefined) ?? null;
}
