// Sentry Error Tracking Integration
// Install: npm install @sentry/react

import * as Sentry from '@sentry/react';

export const initSentry = () => {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT || 'production';
  const enableErrorTracking = import.meta.env.VITE_ENABLE_ERROR_TRACKING === 'true';

  // Only initialize Sentry in production and if DSN is provided
  if (enableErrorTracking && dsn && environment === 'production') {
    Sentry.init({
      dsn,
      environment,
      integrations: [
        new Sentry.BrowserTracing({
          // Set sampling rate for performance monitoring
          tracePropagationTargets: ['localhost', /^https:\/\/artmedicalcenter\.pl/],
        }),
        new Sentry.Replay({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],
      
      // Performance Monitoring
      tracesSampleRate: 0.1, // Capture 10% of transactions for performance monitoring
      
      // Session Replay
      replaysSessionSampleRate: 0.1, // Sample 10% of sessions
      replaysOnErrorSampleRate: 1.0, // Sample 100% of sessions with errors
      
      // Release tracking
      release: import.meta.env.VITE_APP_VERSION || 'unknown',
      
      // Filter out sensitive information
      beforeSend(event, hint) {
        // Don't send events in development
        if (import.meta.env.DEV) {
          console.error('Sentry event (dev mode):', event, hint);
          return null;
        }
        
        // Filter out specific errors you don't want to track
        if (event.exception) {
          const error = hint.originalException;
          
          // Ignore network errors from ad blockers
          if (error instanceof Error && error.message.includes('adsbygoogle')) {
            return null;
          }
        }
        
        return event;
      },
      
      // Ignore specific errors
      ignoreErrors: [
        // Browser extensions
        'top.GLOBALS',
        'chrome-extension://',
        'moz-extension://',
        // Random plugins/extensions
        'Can\'t find variable: ZiteReader',
        'jigsaw is not defined',
        'ComboSearch is not defined',
        // Network errors
        'NetworkError',
        'Failed to fetch',
        // ResizeObserver loop errors (benign)
        'ResizeObserver loop limit exceeded',
        'ResizeObserver loop completed with undelivered notifications',
      ],
    });
  } else if (import.meta.env.DEV) {
    console.log('Sentry disabled in development mode');
  }
};

// Custom error boundary integration
export const SentryErrorBoundary = Sentry.ErrorBoundary;
