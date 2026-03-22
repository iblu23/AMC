import { afterEach, describe, expect, it, vi } from 'vitest';

const PUBLIC_ROUTE_MODULES = [
    '../news/route',
    '../procedures/featured/route',
    '../gallery-sections/[sectionKey]/photos/route',
] as const;

describe('public API route imports', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    it('does not crash when JWT_SECRET is missing in production', async () => {
        for (const modulePath of PUBLIC_ROUTE_MODULES) {
            vi.resetModules();
            vi.stubEnv('NODE_ENV', 'production');
            vi.stubEnv('JWT_SECRET', '');

            await expect(import(modulePath)).resolves.toBeDefined();
        }
    });
});
