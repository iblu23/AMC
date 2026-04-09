// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';
import {
    shouldReportError,
    getOccurrenceCount,
    getClientSessionContext,
    errorFingerprint,
} from '@/lib/errorDeduplication';
import { getTraceContext } from '@/lib/observability';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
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
                    // Duplicate within this session — drop the event
                    return null;
                }

                // Enrich the first report with occurrence count & session context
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
}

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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
