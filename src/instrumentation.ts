import { validateEnv } from '@/server/config/env';
import { validateSecurityStartupConfiguration } from '@/server/security/startupConfigValidation';
import { log } from '@/lib/logger';

export async function register() {
    validateEnv();
    validateSecurityStartupConfiguration();
    try {
        const { ensureFxSnapshotHydrated } = await import('@/server/services/exchangeRatesService');
        await ensureFxSnapshotHydrated();
    } catch (error) {
        log.error('exchange_rates:instrumentation_hydration_failed', {
            error: error instanceof Error ? error.message : String(error),
        });
    }
}

export const onRequestError = (error: unknown, _requestId?: string) => {
    // No-op implementation without Sentry
    // Error handling is done via logger with structured error reporting
    console.error('Request error captured:', error);
};
