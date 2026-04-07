/**
 * Observability Module Exports
 *
 * Unified entry point for all observability functionality:
 * - Trace context management
 * - Event reporting and batching
 * - Web Vitals collection
 * - Sentry/provider integration
 */

// Trace context
export {
    generateTraceId,
    generateSpanId,
    getOrCreateSessionId,
    getOrCreateTraceId,
    startNavigation,
    getTraceContext,
    shouldSampleTrace,
    getTraceHeaders,
    injectTraceContext,
    type TraceContext,
} from './trace-context';

// Event reporting
export {
    reportEvent,
    reportWebVital,
    reportReactCommit,
    reportGpuWindow,
    reportSessionScore,
    flushQueue,
    type UnifiedEvent,
    type UnifiedEventType,
    type WebVitalRating,
} from './reporter';

// Web Vitals collection
export { useUnifiedWebVitals } from './web-vitals';

// Integration helpers
export {
    initSentryTraceEnrichment,
    useNavigationTracking,
    useReactQueryObservability,
    useLongTaskObservability,
    initializeObservability,
} from './integration';
