// Instrumentation is disabled by default
// The OpenTelemetry packages are optional and not installed
// Set INSTRUMENTATION_ENABLED=true to enable (requires @opentelemetry packages)
import { validateSecurityStartupConfiguration } from '@/server/security/startupConfigValidation';

export async function register() {
    validateSecurityStartupConfiguration();

    // Instrumentation is disabled - it was causing build failures
    // due to missing @opentelemetry dependencies in production
}
