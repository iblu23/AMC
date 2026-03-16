import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

import { log } from '@/lib/logger';
import { getJwtSecret, resolveJwtSecret } from '@/server/security/jwtSecret';

type JwtGlobal = typeof globalThis & {
    __amcJwtDevFallbackSecret?: string;
    __amcJwtWarnings?: Set<string>;
};

describe('jwt secret resolution', () => {
    beforeEach(() => {
        vi.stubEnv('NODE_ENV', 'test');
        vi.stubEnv('JWT_SECRET', '');
        vi.clearAllMocks();

        const globalRef = globalThis as JwtGlobal;
        delete globalRef.__amcJwtDevFallbackSecret;
        delete globalRef.__amcJwtWarnings;
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('uses configured JWT_SECRET when present', () => {
        vi.stubEnv('JWT_SECRET', '   configured-secret-value   ');

        const result = resolveJwtSecret({ context: 'unit-test' });

        expect(result.secret).toBe('configured-secret-value');
        expect(result.source).toBe('env');
        expect(result.usedFallback).toBe(false);
    });

    it('warns once when configured secret is below recommended minimum', () => {
        vi.stubEnv('JWT_SECRET', 'short-secret');

        resolveJwtSecret({ context: 'unit-test-short-1' });
        resolveJwtSecret({ context: 'unit-test-short-2' });

        expect(vi.mocked(log.warn)).toHaveBeenCalledTimes(1);
        expect(vi.mocked(log.warn).mock.calls[0]?.[0]).toContain(
            'JWT_SECRET is shorter than recommended minimum'
        );
    });

    it('generates and reuses process-scoped development fallback secret', () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('JWT_SECRET', '');

        const first = resolveJwtSecret({ context: 'unit-test-dev-1' });
        const second = resolveJwtSecret({ context: 'unit-test-dev-2' });

        expect(first.source).toBe('development-fallback');
        expect(first.usedFallback).toBe(true);
        expect(first.secret).toBeTruthy();
        expect(first.secret).toHaveLength(128);
        expect(first.secret).toMatch(/^[a-f0-9]+$/);
        expect(first.secret).not.toBe('dev-only-insecure-fallback-do-not-use-in-production');
        expect(second.secret).toBe(first.secret);
    });

    it('returns missing when development fallback is disabled', () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('JWT_SECRET', '');

        const result = resolveJwtSecret({
            context: 'unit-test-dev-no-fallback',
            allowDevelopmentFallback: false,
        });

        expect(result.secret).toBeNull();
        expect(result.source).toBe('missing');
        expect(result.usedFallback).toBe(false);
    });

    it('throws in production when JWT_SECRET is missing and throwing is enabled', () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');

        expect(() => resolveJwtSecret({ context: 'unit-test-prod-missing' })).toThrow(
            'JWT_SECRET environment variable is required in production'
        );
    });

    it('returns missing in production when throwOnMissingInProduction is false', () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('JWT_SECRET', '');

        const result = resolveJwtSecret({
            context: 'unit-test-prod-missing-soft',
            throwOnMissingInProduction: false,
        });

        expect(result.secret).toBeNull();
        expect(result.source).toBe('missing');
        expect(result.usedFallback).toBe(false);
    });

    it('getJwtSecret returns the resolved secret value', () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('JWT_SECRET', '');

        const secret = getJwtSecret({ context: 'unit-test-get-secret' });

        expect(secret).toBeTruthy();
        expect(typeof secret).toBe('string');
    });
});
