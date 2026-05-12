import { validateEnv } from '@/server/config/env';
import { validateSecurityStartupConfiguration } from '@/server/security/startupConfigValidation';

export async function register() {
    validateEnv();
    validateSecurityStartupConfiguration();

    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const [{ ensureFxSnapshotHydrated }, { startScheduledRefreshCheck }] = await Promise.all([
            import('@/server/services/exchangeRatesService'),
            import('@/server/services/fxWarmupService'),
        ]);
        await ensureFxSnapshotHydrated().catch(() => {
            // Non-fatal: serve stale/unavailable snapshot until cron refreshes
        });
        startScheduledRefreshCheck();
    }
}

export const onRequestError = (error: unknown, _requestId?: string) => {
    // No-op implementation without Sentry
    // Error handling is done via logger with structured error reporting
    console.error('Request error captured:', error);
};
