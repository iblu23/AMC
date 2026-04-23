// Client instrumentation: deferred Sentry init (when NEXT_PUBLIC_SENTRY_DSN is set).
// Web Vitals RUM uses dynamic `import('@sentry/nextjs')` in WebVitalsMonitor.

let captureRouterTransition: ((href: string, navigationType: string) => void) | null = null;

export function onRouterTransitionStart(href: string, navigationType: string): void {
    captureRouterTransition?.(href, navigationType);
}

// ─── Deferred Sentry initialisation ──────────────────────────────────────────

function deriveGeoRegion(locale: string): string {
    const lang = locale.toLowerCase().split('-')[0];
    if (lang === 'pl') return 'EU';
    if (lang === 'de') return 'EU';
    const region = locale.split('-')[1]?.toUpperCase();
    if (region === 'US') return 'US';
    if (region === 'GB') return 'UK';
    return 'EU';
}

function deriveCurrency(locale: string): string {
    const lang = locale.toLowerCase().split('-')[0];
    if (lang === 'pl') return 'PLN';
    if (lang === 'de') return 'EUR';
    const region = locale.split('-')[1]?.toUpperCase();
    if (region === 'US') return 'USD';
    if (region === 'GB') return 'GBP';
    return 'EUR';
}

async function initSentry(): Promise<void> {
    const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    if (!dsn) return;

    // Dynamic import keeps the full Sentry bundle out of the initial
    // evaluated chunk. The sentry-vendor splitChunks group marks it async,
    // so this import() resolves from an already-downloaded (but not yet
    // parsed) chunk rather than triggering a new network request.
    const Sentry = await import('@sentry/nextjs');
    const { shouldReportError, getOccurrenceCount, getClientSessionContext, errorFingerprint } =
        await import('@/lib/errorDeduplication');
    const { getTraceContext } = await import('@/lib/observability');

    Sentry.init({
        dsn,
        environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
        // Replay is disabled in development — sample rate is 0 and the module
        // trails a large directory tree that exhausts Linux inotify watchers.
        integrations: process.env.NODE_ENV === 'production' ? [Sentry.replayIntegration()] : [],
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.25 : 1.0,
        enableLogs: true,
        replaysSessionSampleRate: process.env.NODE_ENV === 'production' ? 0.02 : 0,
        replaysOnErrorSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 0,
        debug: false,

        beforeSend(event, hint) {
            // PII: strip IP address
            if (event.user) {
                delete event.user.ip_address;
            }

            // --- Trace context enrichment ---
            const traceContext = getTraceContext();
            if (traceContext.traceId) {
                event.contexts = {
                    ...event.contexts,
                    trace: {
                        trace_id: traceContext.traceId,
                        span_id: traceContext.spanId,
                    },
                };
                event.tags = {
                    ...event.tags,
                    trace_id: traceContext.traceId,
                    session_id: traceContext.sessionId,
                    navigation_id: traceContext.navigationId,
                };
            }

            // --- Error deduplication ---
            const originalError = hint?.originalException;
            if (originalError instanceof Error) {
                if (!shouldReportError(originalError)) {
                    return null;
                }

                const ctx = getClientSessionContext();
                event.extra = {
                    ...event.extra,
                    occurrenceCount: getOccurrenceCount(originalError),
                    errorFingerprint: errorFingerprint(originalError),
                    clientSession: ctx,
                };
                event.tags = {
                    ...event.tags,
                    locale: ctx.locale,
                    deviceTier: ctx.deviceTier,
                    connectionType: ctx.connectionType,
                };
            }

            return event;
        },
    });

    // Set global scope tags for all events and transactions
    const scope = Sentry.getCurrentScope();
    const lang =
        typeof document !== 'undefined'
            ? document.documentElement.lang || navigator.language
            : 'unknown';
    const isAuthenticated = typeof document !== 'undefined' && document.cookie.includes('token');

    scope.setTag('locale', lang);
    scope.setTag('userTier', isAuthenticated ? 'authenticated' : 'public');
    scope.setTag('geoRegion', deriveGeoRegion(lang));
    scope.setTag('currency', deriveCurrency(lang));

    captureRouterTransition = Sentry.captureRouterTransitionStart;
}

// Schedule Sentry init after the browser is idle (or at most 3 s after load).
// This moves ~8-12 ms of synchronous SDK evaluation out of the critical path.
if (typeof window !== 'undefined') {
    if ('requestIdleCallback' in window) {
        (
            window as Window & {
                requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void;
            }
        ).requestIdleCallback(() => void initSentry(), { timeout: 3000 });
    } else {
        // Safari fallback
        setTimeout(() => void initSentry(), 300);
    }
}
