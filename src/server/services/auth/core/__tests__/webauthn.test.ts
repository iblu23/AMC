import { describe, expect, it } from 'vitest';
import {
    beginWebauthnAuthenticationInService,
    beginWebauthnRegistrationInService,
    disableTwoFactorInService,
    finishWebauthnAuthenticationInService,
    finishWebauthnRegistrationInService,
    getTwoFactorStatusInService,
    initializeTwoFactorSetupInService,
    listWebauthnCredentialsInService,
    regenerateTwoFactorRecoveryCodesInService,
    revokeWebauthnCredentialInService,
    verifyTwoFactorSetupInService,
} from '@/server/services/auth/core/webauthn';

describe('auth core webauthn exports', () => {
    it('exposes all webauthn and 2fa handlers', () => {
        expect(typeof initializeTwoFactorSetupInService).toBe('function');
        expect(typeof verifyTwoFactorSetupInService).toBe('function');
        expect(typeof regenerateTwoFactorRecoveryCodesInService).toBe('function');
        expect(typeof disableTwoFactorInService).toBe('function');
        expect(typeof beginWebauthnRegistrationInService).toBe('function');
        expect(typeof finishWebauthnRegistrationInService).toBe('function');
        expect(typeof beginWebauthnAuthenticationInService).toBe('function');
        expect(typeof finishWebauthnAuthenticationInService).toBe('function');
        expect(typeof listWebauthnCredentialsInService).toBe('function');
        expect(typeof revokeWebauthnCredentialInService).toBe('function');
        expect(typeof getTwoFactorStatusInService).toBe('function');
    });
});
