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

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
    Sentry.init({
        dsn,
        environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
        integrations: [Sentry.replayIntegration()],
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
        enableLogs: true,
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 0,
        debug: false,

        beforeSend(event, hint) {
            // PII: strip IP address
            if (event.user) {
                delete event.user.ip_address;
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
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
