import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    listAdminUsersMock,
    findAdminUserByIdMock,
    countAdminUsersMock,
    findActiveAdminUserByEmailWithPasswordMock,
    verifyAdminPasswordMock,
    decryptSensitiveValueMock,
    authSecurityRepositoryMock,
    authWebauthnRepositoryMock,
} = vi.hoisted(() => {
    process.env.SUPERADMIN_EMAIL = 'root-superadmin@example.com';
    process.env.SUPERADMIN_LOGIN_ALIASES = 'admin@artmedicalcenter.com';

    return {
        listAdminUsersMock: vi.fn(),
        findAdminUserByIdMock: vi.fn(),
        countAdminUsersMock: vi.fn(),
        findActiveAdminUserByEmailWithPasswordMock: vi.fn(),
        verifyAdminPasswordMock: vi.fn(),
        decryptSensitiveValueMock: vi.fn((value: string) => value),
        authSecurityRepositoryMock: {
            clearFailedLoginAttemptsForUser: vi.fn(),
            createAuthSession: vi.fn(),
            disableTwoFactorForUser: vi.fn(),
            getAuthSessionTerminationAuditForUser: vi.fn(),
            getAuthSessionOverviewForUser: vi.fn(),
            getAdminSecurityStateById: vi.fn(),
            getAuthSessionByRefreshHash: vi.fn(),
            hasKnownDeviceFingerprint: vi.fn(),
            insertAuthAuditEvent: vi.fn(),
            revokeActiveSessionsForUser: vi.fn(),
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
    };
});

vi.mock('@/server/repositories/user.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/user.repository')>(
        '@/server/repositories/user.repository'
    );

    return {
        ...actual,
        listAdminUsers: listAdminUsersMock,
        findAdminUserById: findAdminUserByIdMock,
        countAdminUsers: countAdminUsersMock,
        findActiveAdminUserByEmailWithPassword: findActiveAdminUserByEmailWithPasswordMock,
    };
});

vi.mock('@/server/repositories/authSecurity.repository', () => authSecurityRepositoryMock);

vi.mock('@/server/repositories/authWebauthn.repository', () => authWebauthnRepositoryMock);

vi.mock('@/server/security/passwordHasher', async () => {
    const actual = await vi.importActual<typeof import('@/server/security/passwordHasher')>(
        '@/server/security/passwordHasher'
    );

    return {
        ...actual,
        verifyAdminPassword: verifyAdminPasswordMock,
    };
});

vi.mock('@/server/security/encryption', async () => {
    const actual = await vi.importActual<typeof import('@/server/security/encryption')>(
        '@/server/security/encryption'
    );

    return {
        ...actual,
        decryptSensitiveValue: decryptSensitiveValueMock,
    };
});

import {
    getAdminUserSessionOverviewInService,
    loginInService,
    listAdminUsersInService,
    signAuthToken,
    terminateAdminUserSessionsInService,
} from '@/server/services/authService';

describe('listAdminUsersInService', () => {
    afterEach(() => {
        vi.resetAllMocks();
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
                is_email_verified: 1,
                email_verified_at: '2026-03-07T08:00:00.000Z',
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
                is_email_verified: 0,
                email_verified_at: null,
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
                isEmailVerified: true,
                emailVerifiedAt: '2026-03-07T08:00:00.000Z',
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
                isEmailVerified: false,
                emailVerifiedAt: null,
                lastLogin: null,
                createdAt: '2026-03-02T08:00:00.000Z',
            },
        ]);
    });
});

describe('admin user session management', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('allows superadmin to remotely terminate active staff sessions', async () => {
        const jwtSecret = 'unit-test-secret';
        const token = signAuthToken(
            {
                id: 99,
                email: 'root@example.com',
                role: 'superadmin',
            },
            jwtSecret
        );

        findAdminUserByIdMock.mockResolvedValue({
            id: 12,
            email: 'staff@example.com',
            name: 'Staff Member',
            role: 'staff',
            last_login: null,
        });

        authSecurityRepositoryMock.getAuthSessionOverviewForUser
            .mockResolvedValueOnce({
                userId: 12,
                totalSessions: 3,
                activeSessions: 2,
                expiredSessions: 1,
                revokedSessions: 0,
                latestSessionCreatedAt: '2026-03-12T10:00:00.000Z',
                latestSessionActivityAt: '2026-03-12T10:00:00.000Z',
                recentTerminationEvents: [],
                sessions: [],
            })
            .mockResolvedValueOnce({
                userId: 12,
                totalSessions: 3,
                activeSessions: 0,
                expiredSessions: 1,
                revokedSessions: 2,
                latestSessionCreatedAt: '2026-03-12T10:00:00.000Z',
                latestSessionActivityAt: '2026-03-12T10:01:00.000Z',
                recentTerminationEvents: [],
                sessions: [],
            });

        authSecurityRepositoryMock.revokeActiveSessionsForUser.mockResolvedValue(2);
        authSecurityRepositoryMock.getAuthSessionTerminationAuditForUser.mockResolvedValue([]);
        authWebauthnRepositoryMock.listActiveWebauthnCredentialsByUser.mockResolvedValue([]);

        await expect(
            terminateAdminUserSessionsInService({
                token,
                targetUserId: 12,
                jwtSecret,
                context: {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-test',
                },
            })
        ).resolves.toMatchObject({
            targetUserId: 12,
            terminatedSessions: 2,
            alreadyTerminated: false,
            overview: {
                activeSessions: 0,
                revokedSessions: 2,
            },
        });

        expect(authSecurityRepositoryMock.revokeActiveSessionsForUser).toHaveBeenCalledWith(12);
        expect(authSecurityRepositoryMock.insertAuthAuditEvent).toHaveBeenCalledTimes(1);
    });

    it('blocks admin from terminating another admin sessions', async () => {
        const jwtSecret = 'unit-test-secret';
        const token = signAuthToken(
            {
                id: 21,
                email: 'admin@example.com',
                role: 'admin',
            },
            jwtSecret
        );

        findAdminUserByIdMock.mockResolvedValue({
            id: 30,
            email: 'peer-admin@example.com',
            name: 'Peer Admin',
            role: 'admin',
            last_login: null,
        });

        await expect(
            terminateAdminUserSessionsInService({
                token,
                targetUserId: 30,
                jwtSecret,
                context: {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-test',
                },
            })
        ).rejects.toMatchObject({
            statusCode: 403,
        });

        expect(authSecurityRepositoryMock.revokeActiveSessionsForUser).not.toHaveBeenCalled();
    });

    it('returns session overview for authorized admin managing staff', async () => {
        const jwtSecret = 'unit-test-secret';
        const token = signAuthToken(
            {
                id: 7,
                email: 'admin@example.com',
                role: 'admin',
            },
            jwtSecret
        );

        findAdminUserByIdMock.mockResolvedValue({
            id: 55,
            email: 'staff@example.com',
            name: 'Staff User',
            role: 'staff',
            last_login: null,
        });

        authSecurityRepositoryMock.getAuthSessionOverviewForUser.mockResolvedValue({
            userId: 55,
            totalSessions: 2,
            activeSessions: 1,
            expiredSessions: 1,
            revokedSessions: 0,
            latestSessionCreatedAt: '2026-03-12T10:00:00.000Z',
            latestSessionActivityAt: '2026-03-12T10:00:00.000Z',
            recentTerminationEvents: [],
            sessions: [],
        });
        authSecurityRepositoryMock.getAuthSessionTerminationAuditForUser.mockResolvedValue([]);

        await expect(
            getAdminUserSessionOverviewInService(token, 55, jwtSecret)
        ).resolves.toMatchObject({
            userId: 55,
            activeSessions: 1,
            totalSessions: 2,
        });
    });
});

describe('loginInService superadmin bootstrap fallback', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('does not surface bootstrap repository errors as login 500s', async () => {
        countAdminUsersMock.mockRejectedValue(new Error('bootstrap-count-failed'));
        findActiveAdminUserByEmailWithPasswordMock.mockResolvedValue(null);

        await expect(
            loginInService(
                {
                    email: 'unknown@example.com',
                    password: 'WrongPassword123!',
                },
                'unit-test-secret',
                {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-login-bootstrap-error',
                }
            )
        ).rejects.toMatchObject({
            statusCode: 401,
            message: 'Invalid credentials',
        });
    });

    it('does not throw SUPERADMIN_PASSWORD error when admins already exist', async () => {
        countAdminUsersMock.mockResolvedValue(1);
        findActiveAdminUserByEmailWithPasswordMock.mockResolvedValue(null);

        await expect(
            loginInService(
                {
                    email: 'unknown@example.com',
                    password: 'WrongPassword123!',
                },
                'unit-test-secret',
                {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-login-fallback',
                }
            )
        ).rejects.toMatchObject({
            statusCode: 401,
            message: 'Invalid credentials',
        });
        expect(findActiveAdminUserByEmailWithPasswordMock).toHaveBeenCalledWith(
            'unknown@example.com'
        );
    });

    it('authenticates legacy admin row without email verification timestamp', async () => {
        countAdminUsersMock.mockResolvedValue(1);
        findActiveAdminUserByEmailWithPasswordMock.mockResolvedValue({
            id: 2,
            email: 'legacy-admin@example.com',
            password_hash: '$legacy-hash',
            name: 'Legacy Admin',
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
        });
        verifyAdminPasswordMock.mockResolvedValue({
            valid: true,
            requiresRehash: false,
        });
        authSecurityRepositoryMock.hasKnownDeviceFingerprint.mockResolvedValue(false);

        const result = await loginInService(
            {
                email: 'legacy-admin@example.com',
                password: 'StrongPassword123!',
            },
            'unit-test-secret',
            {
                clientIp: '127.0.0.1',
                userAgent: 'vitest',
                acceptLanguage: 'pl',
                requestId: 'req-login-legacy-schema',
            }
        );

        expect(result.user).toMatchObject({
            email: 'legacy-admin@example.com',
            role: 'admin',
            isEmailVerified: true,
            emailVerifiedAt: null,
        });
        expect(result.accessToken).toBeTruthy();
        expect(result.refreshToken).toBeTruthy();
        expect(authSecurityRepositoryMock.createAuthSession).toHaveBeenCalledTimes(1);
    });

    it('continues login when auth storage schema mismatch occurs during session heuristics', async () => {
        countAdminUsersMock.mockResolvedValue(1);
        findActiveAdminUserByEmailWithPasswordMock.mockResolvedValue({
            id: 5,
            email: 'admin@example.com',
            password_hash: '$legacy-hash',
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
        });
        verifyAdminPasswordMock.mockResolvedValue({
            valid: true,
            requiresRehash: false,
        });

        const schemaMismatch = Object.assign(
            new Error('column "device_fingerprint" does not exist'),
            {
                code: '42703',
            }
        );

        authSecurityRepositoryMock.hasKnownDeviceFingerprint.mockRejectedValue(schemaMismatch);
        authSecurityRepositoryMock.createAuthSession.mockRejectedValue(schemaMismatch);

        await expect(
            loginInService(
                {
                    email: 'admin@example.com',
                    password: 'StrongPassword123!',
                },
                'unit-test-secret',
                {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-login-schema-mismatch-tolerant',
                }
            )
        ).resolves.toMatchObject({
            user: {
                id: 5,
                email: 'admin@example.com',
                role: 'admin',
            },
        });
    });

    it('resolves superadmin via legacy login alias when canonical email changes', async () => {
        countAdminUsersMock.mockResolvedValue(1);
        findActiveAdminUserByEmailWithPasswordMock
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({
                id: 1,
                email: 'root-superadmin@example.com',
                password_hash: '$legacy-hash',
                name: 'Root Superadmin',
                role: 'superadmin',
                failed_login_attempts: 0,
                locked_until: null,
                totp_enabled: 0,
                totp_secret_encrypted: null,
                backup_codes_encrypted: null,
                last_login_ip: null,
                last_login_fingerprint: null,
                is_email_verified: 1,
                email_verified_at: '2026-03-15T10:00:00.000Z',
            });

        verifyAdminPasswordMock.mockResolvedValue({
            valid: true,
            requiresRehash: false,
        });
        authSecurityRepositoryMock.hasKnownDeviceFingerprint.mockResolvedValue(false);

        await expect(
            loginInService(
                {
                    email: 'admin@artmedicalcenter.com',
                    password: 'StrongPassword123!',
                },
                'unit-test-secret',
                {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-login-superadmin-alias',
                }
            )
        ).resolves.toMatchObject({
            user: {
                role: 'superadmin',
                email: 'root-superadmin@example.com',
            },
        });

        expect(findActiveAdminUserByEmailWithPasswordMock).toHaveBeenNthCalledWith(
            1,
            'admin@artmedicalcenter.com'
        );
        expect(findActiveAdminUserByEmailWithPasswordMock).toHaveBeenNthCalledWith(
            2,
            'root-superadmin@example.com'
        );
    });

    it('returns a domain error when encrypted MFA state can no longer be decrypted', async () => {
        countAdminUsersMock.mockResolvedValue(1);
        findActiveAdminUserByEmailWithPasswordMock.mockResolvedValue({
            id: 14,
            email: 'admin@artmedicalcenter.com',
            password_hash: '$legacy-hash',
            name: 'AMC Superadmin',
            role: 'superadmin',
            failed_login_attempts: 0,
            locked_until: null,
            totp_enabled: 1,
            totp_secret_encrypted: 'broken-secret',
            backup_codes_encrypted: 'broken-backups',
            last_login_ip: null,
            last_login_fingerprint: null,
            is_email_verified: 1,
            email_verified_at: null,
        });
        verifyAdminPasswordMock.mockResolvedValue({
            valid: true,
            requiresRehash: false,
        });
        decryptSensitiveValueMock.mockImplementation(() => {
            throw new Error('Unsupported state or unable to authenticate data');
        });

        await expect(
            loginInService(
                {
                    email: 'admin@artmedicalcenter.com',
                    password: 'StrongPassword123!',
                    totpCode: '123456',
                },
                'unit-test-secret',
                {
                    clientIp: '127.0.0.1',
                    userAgent: 'vitest',
                    acceptLanguage: 'pl',
                    requestId: 'req-login-stale-mfa-config',
                }
            )
        ).rejects.toMatchObject({
            name: 'AuthDomainError',
            code: 'MFA_CONFIGURATION_INVALID',
            statusCode: 409,
        });
    });
});
