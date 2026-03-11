import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('JWT_SECRET Validation', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    afterEach(() => {
        // Restore all environment variables
        vi.unstubAllEnvs();
    });

    it('should throw error in production if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');
        
        // Use dynamic import to trigger top-level validation
        await expect(import('@/app/api/_lib/adminAuth')).rejects.toThrow(
            'JWT_SECRET environment variable is required in production'
        );
    });

    it('should NOT throw error in development if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('JWT_SECRET', '');
        
        const module = await import('@/app/api/_lib/adminAuth');
        expect(module).toBeDefined();
    });

    it('should NOT throw error in production if JWT_SECRET is present', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', 'test-secret-presence');
        
        const module = await import('@/app/api/_lib/adminAuth');
        expect(module).toBeDefined();
    });

    it('should throw error in production for authService if JWT_SECRET is missing', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');
        
        await expect(import('@/server/services/authService')).rejects.toThrow(
            'JWT_SECRET environment variable is required in production'
        );
    });
});
