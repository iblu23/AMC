import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('JWT_SECRET Validation', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    afterEach(() => {
        // Restore all environment variables
        vi.unstubAllEnvs();
    });

    it('should not throw on import in production if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');

        const imported = await import('@/app/api/_lib/adminAuth');
        expect(imported).toBeDefined();
    });

    it('should NOT throw error in development if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('JWT_SECRET', '');

        const imported = await import('@/app/api/_lib/adminAuth');
        expect(imported).toBeDefined();
    });

    it('should NOT throw error in production if JWT_SECRET is present', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', 'test-secret-presence');

        const imported = await import('@/app/api/_lib/adminAuth');
        expect(imported).toBeDefined();
    });

    it('should not throw on authService import in production if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');

        const imported = await import('@/server/services/authService');
        expect(imported).toBeDefined();
    });
});
