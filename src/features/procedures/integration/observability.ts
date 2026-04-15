/**
 * Structured fields for logs / APM (no raw content).
 * Use with `lib/logger` and Sentry scopes.
 */
export function integrationLogFields(args: {
    correlationId: string;
    route: string;
    readinessFingerprint: string;
    endToEndReady: boolean;
    moduleSummary: string;
}) {
    return {
        subsystem: 'procedure-integration',
        correlationId: args.correlationId,
        route: args.route,
        readinessFingerprint: args.readinessFingerprint,
        endToEndReady: args.endToEndReady,
        moduleSummary: args.moduleSummary,
    };
}
