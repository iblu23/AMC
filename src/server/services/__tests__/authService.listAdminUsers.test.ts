import { afterEach, describe, expect, it, vi } from 'vitest';

const { listAdminUsersMock, authSecurityRepositoryMock, authWebauthnRepositoryMock } = vi.hoisted(
    () => ({
        listAdminUsersMock: vi.fn(),
        authSecurityRepositoryMock: {
            clearFailedLoginAttemptsForUser: vi.fn(),
            createAuthSession: vi.fn(),
            disableTwoFactorForUser: vi.fn(),
            getAdminSecurityStateById: vi.fn(),
            getAuthSessionByRefreshHash: vi.fn(),
            hasKnownDeviceFingerprint: vi.fn(),
            insertAuthAuditEvent: vi.fn(),
            revokeAllSessionsForUser: vi.fn(),
            revokeAuthSessionByRefreshHash: vi.fn(),
            rotateAuthSessionRefreshToken: vi.fn(),
            updateAdminLoginContext: vi.fn(),
            upsertAdminTwoFactorSecrets: vi.fn(),
            updateBackupCodesForUser: vi.fn(),
            registerFailedLoginAttemptForUser: vi.fn(),
        },
        authWebauthnRepositoryMock: {
            consumeWebauthnChallenge: vi.fn(),
            createWebauthnChallenge: vi.fn(),
            getActiveWebauthnCredentialByCredentialId: vi.fn(),
            insertWebauthnCredential: vi.fn(),
            listActiveWebauthnCredentialsByUser: vi.fn(),
            pruneExpiredWebauthnChallenges: vi.fn(),
            revokeWebauthnCredentialById: vi.fn(),
            updateWebauthnCredentialCounter: vi.fn(),
        },
    })
);

vi.mock('@/server/repositories/user.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/user.repository')>(
        '@/server/repositories/user.repository'
    );

    return {
        ...actual,
        listAdminUsers: listAdminUsersMock,
    };
});

vi.mock('@/server/repositories/authSecurity.repository', () => authSecurityRepositoryMock);

vi.mock('@/server/repositories/authWebauthn.repository', () => authWebauthnRepositoryMock);

import { listAdminUsersInService, signAuthToken } from '@/server/services/authService';

describe('listAdminUsersInService', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('maps TOTP state to the admin list 2FA flag', async () => {
        listAdminUsersMock.mockResolvedValue([
            {
                id: 7,
                email: 'admin@example.com',
                name: 'Admin User',
                role: 'admin',
                is_active: 1,
                totp_enabled: 1,
                last_login: '2026-03-08T10:00:00.000Z',
                created_at: '2026-03-01T08:00:00.000Z',
            },
            {
                id: 8,
                email: 'staff@example.com',
                name: 'Staff User',
                role: 'staff',
                is_active: 0,
                totp_enabled: 0,
                last_login: null,
                created_at: '2026-03-02T08:00:00.000Z',
            },
        ]);

        const jwtSecret = 'unit-test-secret';
        const token = signAuthToken(
            {
                id: 1,
                email: 'owner@example.com',
                role: 'admin',
            },
            jwtSecret
        );

        await expect(listAdminUsersInService(token, jwtSecret)).resolves.toEqual([
            {
                id: 7,
                email: 'admin@example.com',
                name: 'Admin User',
                role: 'admin',
                isActive: true,
                twoFactorEnabled: true,
                lastLogin: '2026-03-08T10:00:00.000Z',
                createdAt: '2026-03-01T08:00:00.000Z',
            },
            {
                id: 8,
                email: 'staff@example.com',
                name: 'Staff User',
                role: 'staff',
                isActive: false,
                twoFactorEnabled: false,
                lastLogin: null,
                createdAt: '2026-03-02T08:00:00.000Z',
            },
        ]);
    });
});
