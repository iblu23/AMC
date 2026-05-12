import { validateEnv } from '@/server/config/env';
import { validateSecurityStartupConfiguration } from '@/server/security/startupConfigValidation';

export async function register() {
    validateEnv();
    validateSecurityStartupConfiguration();
}

export const onRequestError = (error: unknown, _requestId?: string) => {
    // No-op implementation without Sentry
    // Error handling is done via logger with structured error reporting
    console.error('Request error captured:', error);
};
