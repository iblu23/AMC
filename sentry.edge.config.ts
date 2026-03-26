// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

Sentry.init({
    dsn: 'https://1d7e7d92f40aa8a7dde926b6a8bd689f@o4511085482475520.ingest.de.sentry.io/4511085490012240',

    // 0.25 in production for statistical significance at 1k+ daily users
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.25 : 1.0,

    enableLogs: true,

    // PII is redacted via lib/logger.ts — do not send raw PII to Sentry
    sendDefaultPii: false,
});
