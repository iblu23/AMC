/**
 * Sentry initialization for Next.js
 * In Next.js, Sentry is configured via instrumentation.ts and sentry.*.config.ts
 * This file exists for backward compatibility with components that import it.
 */

export function initSentry() {
  // No-op: Sentry in Next.js is configured via @sentry/nextjs instrumentation
  // See: https://docs.sentry.io/platforms/javascript/guides/nextjs/
}

export function captureException(error: Error, context?: Record<string, unknown>) {
  console.error('[Sentry stub]', error, context);
}

export function captureMessage(message: string) {
  console.log('[Sentry stub]', message);
}
