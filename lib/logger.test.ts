import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_ENV = process.env;

async function loadLoggerWithEnv(env: Record<string, string | undefined>) {
    vi.resetModules();
    process.env = {
        ...ORIGINAL_ENV,
        ...env,
    };

    return import('./logger');
}

describe('logger production richness', () => {
    beforeEach(() => {
        process.env = { ...ORIGINAL_ENV };
    });

    afterEach(() => {
        process.env = ORIGINAL_ENV;
        vi.restoreAllMocks();
    });

    it('includes structured error metadata in production logs', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { log } = await loadLoggerWithEnv({ NODE_ENV: 'production' });

        const error = Object.assign(new Error('column "foo" does not exist'), {
            code: '42703',
            statusCode: 500,
        });

        log.error('API handler crash', {
            route: '/api/example',
            requestId: 'req-1',
            error,
        });

        const payload = JSON.parse(String(consoleError.mock.calls[0][0]));
        expect(payload.route).toBe('/api/example');
        expect(payload.requestId).toBe('req-1');
        expect(payload.stack).toBeNull();
        expect(payload.metadata.errorMessage).toContain('column "foo" does not exist');
        expect(payload.metadata.errorCode).toBe('42703');
        expect(payload.metadata.statusCode).toBe(500);
    });

    it('includes stack traces in production when explicitly enabled', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { log } = await loadLoggerWithEnv({
            NODE_ENV: 'production',
            NEXT_ENABLE_PROD_STACKS: 'true',
        });

        const error = new Error('boom');
        log.error('Exploded', {
            route: '/api/example',
            requestId: 'req-2',
            error,
        });

        const payload = JSON.parse(String(consoleError.mock.calls[0][0]));
        expect(payload.stack).toContain('Error: boom');
        expect(payload.metadata.errorMessage).toBe('boom');
    });
});
