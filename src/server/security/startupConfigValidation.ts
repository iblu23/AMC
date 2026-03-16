import { log } from '@/lib/logger';
import { resolveJwtSecret } from '@/server/security/jwtSecret';

type GlobalStartupState = typeof globalThis & {
    __amcStartupConfigValidated?: boolean;
};

function validateRateLimitingConfiguration(): void {
    const configuredStore = (process.env.RATE_LIMIT_STORE ?? 'memory').trim().toLowerCase();
    const validStores = new Set(['memory', 'redis', 'upstash']);

    if (!validStores.has(configuredStore)) {
        throw new Error(
            `RATE_LIMIT_STORE must be one of: ${Array.from(validStores).join(', ')} (received: ${configuredStore || 'empty'})`
        );
    }

    if (process.env.NODE_ENV === 'production' && configuredStore === 'memory') {
        log.warn(
            'RATE_LIMIT_STORE is set to memory in production; distributed limiting is recommended',
            {
                route: 'startup',
                rateLimitStore: configuredStore,
            }
        );
    }
}

export function validateSecurityStartupConfiguration(): void {
    const startupGlobal = globalThis as GlobalStartupState;
    if (startupGlobal.__amcStartupConfigValidated) {
        return;
    }

    resolveJwtSecret({
        context: 'startup',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: true,
    });

    validateRateLimitingConfiguration();

    startupGlobal.__amcStartupConfigValidated = true;
}
