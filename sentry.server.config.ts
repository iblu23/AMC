// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

Sentry.init({
    dsn: 'https://1d7e7d92f40aa8a7dde926b6a8bd689f@o4511085482475520.ingest.de.sentry.io/4511085490012240',

    // 0.25 in production for statistical significance at 1k+ daily users (~250+ traced requests/day)
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.25 : 1.0,

    enableLogs: true,

    // PII is redacted via lib/logger.ts — do not send raw PII to Sentry
    sendDefaultPii: false,
});
