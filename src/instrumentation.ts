import * as Sentry from '@sentry/nextjs';
import { validateEnv } from '@/server/config/env';
import { validateSecurityStartupConfiguration } from '@/server/security/startupConfigValidation';

export async function register() {
    validateEnv();
    validateSecurityStartupConfiguration();

    if (process.env.NEXT_RUNTIME === 'nodejs') {
        await import('../sentry.server.config');
    }

    if (process.env.NEXT_RUNTIME === 'edge') {
        await import('../sentry.edge.config');
    }
}

export const onRequestError = Sentry.captureRequestError;
