import { describe, expect, it } from 'vitest';
import {
    deleteAdminUserInService,
    getAdminUserSessionOverviewInService,
    getCurrentUserInService,
    listAdminUsersInService,
    loginInService,
    logoutSessionInService,
    refreshSessionInService,
    terminateAdminUserSessionsInService,
} from '@/server/services/auth/core/session';

describe('auth core session exports', () => {
    it('exposes all session handlers', () => {
        expect(typeof loginInService).toBe('function');
        expect(typeof getCurrentUserInService).toBe('function');
        expect(typeof listAdminUsersInService).toBe('function');
        expect(typeof deleteAdminUserInService).toBe('function');
        expect(typeof getAdminUserSessionOverviewInService).toBe('function');
        expect(typeof terminateAdminUserSessionsInService).toBe('function');
        expect(typeof refreshSessionInService).toBe('function');
        expect(typeof logoutSessionInService).toBe('function');
    });
});
