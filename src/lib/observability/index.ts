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
    reportNavigationTransition,
    flushQueue,
    type UnifiedEvent,
    type UnifiedEventType,
    type WebVitalRating,
    type PerformanceExperienceFields,
    type CacheStatus,
    type HydrationPhase,
    type TransitionType,
    type PrefetchMode,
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
