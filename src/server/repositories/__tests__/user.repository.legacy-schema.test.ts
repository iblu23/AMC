import { afterEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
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

describe('user.repository strict snake_case schema', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns admin user with snake_case columns from single query', async () => {
        queryMock.mockResolvedValueOnce({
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

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({ id: 1, email: 'admin@example.com' });
    });

    it('propagates DB errors without fallback', async () => {
        queryMock.mockRejectedValueOnce(new Error('connection error'));

        await expect(findActiveAdminUserByEmailWithPassword('x@e.com')).rejects.toThrow(
            'connection error'
        );
        expect(queryMock).toHaveBeenCalledTimes(1);
    });

    it('falls back to compatibility query when auth columns are missing', async () => {
        const missingColumnError = Object.assign(new Error('column "is_active" does not exist'), {
            code: '42703',
        });

        queryMock.mockRejectedValueOnce(missingColumnError).mockResolvedValueOnce({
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

        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(result).toMatchObject({
            id: 1,
            email: 'admin@example.com',
            role: 'superadmin',
        });
    });

    it('returns null when user is not found', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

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

        queryMock.mockRejectedValueOnce(missingColumnError).mockResolvedValueOnce({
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

        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(result).toMatchObject({
            id: 7,
            email: 'legacy@example.com',
            is_email_verified: 1,
        });
    });

    it('lists admin users without fallback', async () => {
        queryMock.mockResolvedValueOnce({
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

        expect(queryMock).toHaveBeenCalledTimes(1);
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

        queryMock.mockRejectedValueOnce(missingColumnError).mockResolvedValueOnce({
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

        expect(queryMock).toHaveBeenCalledTimes(2);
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
