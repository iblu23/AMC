import { afterEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

import {
    findActiveAdminUserByEmailWithPassword,
    findAdminUserByEmail,
    findAdminUserById,
    findAdminUserVerificationStateByEmail,
} from '@/server/repositories/user.repository';

describe('user.repository legacy schema compatibility', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns active admin user when email verification columns are missing', async () => {
        queryMock.mockRejectedValueOnce({ code: '42703' });
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    id: 2,
                    email: 'admin@example.com',
                    password_hash: '$argon2id$dummy',
                    name: 'Admin User',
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

        expect(result).toMatchObject({
            email: 'admin@example.com',
            role: 'admin',
            is_email_verified: 1,
        });
        expect(queryMock).toHaveBeenCalledTimes(2);
    });

    it('returns current admin user when email verification columns are missing', async () => {
        queryMock.mockRejectedValueOnce({ code: '42703' });
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    id: 9,
                    email: 'superadmin@example.com',
                    name: 'Super Admin',
                    role: 'superadmin',
                    is_email_verified: 1,
                    email_verified_at: null,
                    last_login: '2026-03-15T12:00:00.000Z',
                },
            ],
        });

        const result = await findAdminUserById(9);

        expect(result).toMatchObject({
            id: 9,
            role: 'superadmin',
            is_email_verified: 1,
        });
        expect(queryMock).toHaveBeenCalledTimes(2);
    });

    it('returns verification state when email verification columns are missing', async () => {
        queryMock.mockRejectedValueOnce({ code: '42703' });
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    id: 4,
                    email: 'legacy-admin@example.com',
                    name: 'Legacy Admin',
                    role: 'admin',
                    is_active: 1,
                    is_email_verified: 1,
                    email_verified_at: null,
                },
            ],
        });

        const result = await findAdminUserVerificationStateByEmail('legacy-admin@example.com');

        expect(result).toMatchObject({
            email: 'legacy-admin@example.com',
            is_active: 1,
            is_email_verified: 1,
        });
        expect(queryMock).toHaveBeenCalledTimes(2);
    });

    it('uses case-insensitive email lookup for active login queries', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

        await findActiveAdminUserByEmailWithPassword('Admin@Example.com');

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('LOWER(email) = LOWER($1)'),
            ['Admin@Example.com']
        );
    });

    it('uses case-insensitive email lookup for admin identity queries', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

        await findAdminUserByEmail('Admin@Example.com');

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('LOWER(email) = LOWER($1)'),
            ['Admin@Example.com']
        );
    });
});
