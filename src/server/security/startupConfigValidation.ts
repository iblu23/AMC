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

function validateCronSecretConfiguration(): void {
    const cronSecret = process.env.CRON_SECRET?.trim() ?? '';

    if (process.env.NODE_ENV === 'production' && cronSecret.length === 0) {
        throw new Error('CRON_SECRET must be configured in production');
    }

    if (cronSecret.length === 0) {
        log.warn('CRON_SECRET is not configured; cron exchange-rate refresh will fail closed', {
            route: 'startup',
        });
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
    validateCronSecretConfiguration();

    startupGlobal.__amcStartupConfigValidated = true;
}
