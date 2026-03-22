import { afterEach, describe, expect, it, vi } from 'vitest';

// ── Chainable Drizzle `db` mock ────────────────────────────────────────────
// Each queued entry is either { rows: T[] } for success or { error: Error }
// for rejection. The chain resolves/rejects when awaited.

type QueueEntry = { rows: unknown[] } | { error: Error };
const { resultQueue } = vi.hoisted(() => ({
    resultQueue: [] as QueueEntry[],
}));

function createChain(): Record<string, unknown> {
    const self: Record<string, unknown> = {};
    const chainMethods = [
        'select',
        'from',
        'where',
        'limit',
        'orderBy',
        'set',
        'values',
        'returning',
        'insert',
        'update',
        'delete',
    ];
    for (const m of chainMethods) {
        self[m] = (..._args: unknown[]) => self;
    }
    self['then'] = (resolve: (v: unknown) => void, reject: (e: unknown) => void) => {
        const entry = resultQueue.shift();
        if (!entry) return resolve([]);
        if ('error' in entry) return reject(entry.error);
        return resolve(entry.rows);
    };
    return self;
}

vi.mock('@/db/drizzle', () => ({
    db: {
        select: (..._args: unknown[]) => createChain(),
        insert: (..._args: unknown[]) => createChain(),
        update: (..._args: unknown[]) => createChain(),
        delete: (..._args: unknown[]) => createChain(),
    },
}));

vi.mock('@/db/query', () => ({
    query: async (..._args: unknown[]) => {
        const entry = resultQueue.shift();
        if (!entry) {
            return { rows: [] };
        }

        if ('error' in entry) {
            throw entry.error;
        }

        return { rows: entry.rows };
    },
}));

vi.mock('@/db/schema', () => ({
    adminUsers: {},
    adminEmailVerificationTokens: {},
}));

vi.mock('@/lib/logger', () => ({
    log: {
        warn: vi.fn(),
        info: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

import {
    findActiveAdminUserByEmailWithPassword,
    findAdminUserById,
    listAdminUsers,
} from '@/server/repositories/user.repository';

describe('user.repository Drizzle ORM migration', () => {
    afterEach(() => {
        resultQueue.length = 0;
    });

    it('returns admin user with snake_case columns from single query', async () => {
        resultQueue.push({
            rows: [
                {
                    id: 1,
                    email: 'admin@example.com',
                    password_hash: '$2b$12$hash',
                    name: 'Admin',
                    role: 'admin',
                    failed_login_attempts: 0,
                    locked_until: null,
                    totp_enabled: 0,
                    totp_secret_encrypted: null,
                    backup_codes_encrypted: null,
                    last_login_ip: null,
                    last_login_fingerprint: null,
                    is_email_verified: 1,
                    email_verified_at: null,
                },
            ],
        });

        const result = await findActiveAdminUserByEmailWithPassword('admin@example.com');

        expect(result).toMatchObject({ id: 1, email: 'admin@example.com' });
    });

    it('propagates DB errors without fallback', async () => {
        resultQueue.push({ error: new Error('connection error') });

        await expect(findActiveAdminUserByEmailWithPassword('x@e.com')).rejects.toThrow(
            'connection error'
        );
    });

    it('falls back to compatibility query when auth columns are missing', async () => {
        const missingColumnError = Object.assign(new Error('column "is_active" does not exist'), {
            code: '42703',
        });

        // First query fails with column error, second succeeds (legacy fallback)
        resultQueue.push({ error: missingColumnError });
        resultQueue.push({
            rows: [
                {
                    id: 1,
                    email: 'admin@example.com',
                    password_hash: '$2b$12$hash',
                    name: 'Admin',
                    role: 'superadmin',
                    failed_login_attempts: 0,
                    locked_until: null,
                    totp_enabled: 0,
                    totp_secret_encrypted: null,
                    backup_codes_encrypted: null,
                    last_login_ip: null,
                    last_login_fingerprint: null,
                    is_email_verified: 1,
                    email_verified_at: null,
                },
            ],
        });

        const result = await findActiveAdminUserByEmailWithPassword('admin@example.com');

        expect(result).toMatchObject({
            id: 1,
            email: 'admin@example.com',
            role: 'superadmin',
        });
    });

    it('falls back to compatibility query when password_hash is camelCase only', async () => {
        const missingColumnError = Object.assign(
            new Error('column "password_hash" does not exist'),
            {
                code: '42703',
            }
        );

        resultQueue.push({ error: missingColumnError });
        resultQueue.push({
            rows: [
                {
                    id: 11,
                    email: 'legacy-password@example.com',
                    password_hash: '$2b$12$legacy',
                    name: 'Legacy Password Admin',
                    role: 'admin',
                    failed_login_attempts: 0,
                    locked_until: null,
                    totp_enabled: 0,
                    totp_secret_encrypted: null,
                    backup_codes_encrypted: null,
                    last_login_ip: null,
                    last_login_fingerprint: null,
                    is_email_verified: 1,
                    email_verified_at: null,
                },
            ],
        });

        const result = await findActiveAdminUserByEmailWithPassword('legacy-password@example.com');

        expect(result).toMatchObject({
            id: 11,
            email: 'legacy-password@example.com',
            role: 'admin',
        });
    });

    it('falls back when Drizzle wraps an undefined-column error in cause', async () => {
        const wrappedError = Object.assign(new Error('Failed query: select ...'), {
            cause: Object.assign(new Error('column "is_email_verified" does not exist'), {
                code: '42703',
            }),
        });

        resultQueue.push({ error: wrappedError as Error });
        resultQueue.push({
            rows: [
                {
                    id: 14,
                    email: 'admin@artmedicalcenter.com',
                    password_hash: '$2b$12$hash',
                    name: 'Superadmin',
                    role: 'superadmin',
                    failed_login_attempts: 0,
                    locked_until: null,
                    totp_enabled: 0,
                    totp_secret_encrypted: null,
                    backup_codes_encrypted: null,
                    last_login_ip: null,
                    last_login_fingerprint: null,
                    is_email_verified: 1,
                    email_verified_at: null,
                },
            ],
        });

        const result = await findActiveAdminUserByEmailWithPassword('admin@artmedicalcenter.com');

        expect(result).toMatchObject({
            id: 14,
            email: 'admin@artmedicalcenter.com',
            role: 'superadmin',
        });
    });

    it('returns null when user is not found', async () => {
        resultQueue.push({ rows: [] });

        const result = await findAdminUserById(999);
        expect(result).toBeNull();
    });

    it('falls back when findAdminUserById hits legacy schema columns', async () => {
        const missingColumnError = Object.assign(
            new Error('column "is_email_verified" does not exist'),
            {
                code: '42703',
            }
        );

        resultQueue.push({ error: missingColumnError });
        resultQueue.push({
            rows: [
                {
                    id: 7,
                    email: 'legacy@example.com',
                    name: 'Legacy User',
                    role: 'superadmin',
                    is_email_verified: 1,
                    email_verified_at: null,
                    last_login: null,
                },
            ],
        });

        const result = await findAdminUserById(7);

        expect(result).toMatchObject({
            id: 7,
            email: 'legacy@example.com',
            is_email_verified: 1,
        });
    });

    it('lists admin users without fallback', async () => {
        resultQueue.push({
            rows: [
                {
                    id: 1,
                    email: 'admin@test.com',
                    name: 'Admin',
                    role: 'admin',
                    is_active: 1,
                    totp_enabled: 0,
                    is_email_verified: 1,
                    email_verified_at: null,
                    last_login: null,
                    created_at: '2024-01-01',
                },
            ],
        });

        const result = await listAdminUsers();

        expect(result).toHaveLength(1);
        expect(result[0].email).toBe('admin@test.com');
    });

    it('falls back when listAdminUsers hits legacy schema columns', async () => {
        const missingColumnError = Object.assign(
            new Error('column "totp_enabled" does not exist'),
            {
                code: '42703',
            }
        );

        resultQueue.push({ error: missingColumnError });
        resultQueue.push({
            rows: [
                {
                    id: 9,
                    email: 'legacy-admin@test.com',
                    name: 'Legacy Admin',
                    role: 'superadmin',
                    is_active: 1,
                    totp_enabled: 0,
                    is_email_verified: 1,
                    email_verified_at: null,
                    last_login: null,
                    created_at: '2024-01-01',
                },
            ],
        });

        const result = await listAdminUsers();

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({
            id: 9,
            email: 'legacy-admin@test.com',
            role: 'superadmin',
            totp_enabled: 0,
            is_email_verified: 1,
        });
    });
});
