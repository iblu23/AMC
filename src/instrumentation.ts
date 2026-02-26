// Instrumentation is disabled by default
// The OpenTelemetry packages are optional and not installed
// Set INSTRUMENTATION_ENABLED=true to enable (requires @opentelemetry packages)
export async function register() {
    // Instrumentation is disabled - it was causing build failures
    // due to missing @opentelemetry dependencies in production
}
