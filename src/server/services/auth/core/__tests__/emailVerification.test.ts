import { describe, expect, it } from 'vitest';
import {
    resendAdminEmailVerificationInService,
    verifyAdminEmailInService,
} from '@/server/services/auth/core/emailVerification';

describe('auth core email verification exports', () => {
    it('exposes resend and verify handlers', () => {
        expect(typeof resendAdminEmailVerificationInService).toBe('function');
        expect(typeof verifyAdminEmailInService).toBe('function');
    });
});
