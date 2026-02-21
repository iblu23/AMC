import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
// Vercel analytics removed
import App from './App';
import { queryClient } from './lib/queryClient';
import { ThemeConfigProvider } from './contexts/ThemeConfigContext';
import { FontSettingsProvider } from './contexts/FontSettingsContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import './i18n';
// themeEnforcer removed — its MutationObserver was overwriting dynamic theme
// with hardcoded Royal Wellness colors, breaking Chrome/Safari theme rendering.
// ThemeConfigContext.useLayoutEffect handles CSS variable injection correctly.
// fontFix.ts removed — was only logging in dev mode, provided no actual functionality.
import { initializePerformanceOptimizations } from './utils/fastLoadInit';

// Lazy devtools — only loaded in dev, never enters production bundle
const LazyDevtools = (typeof process !== 'undefined' && process.env.NODE_ENV === 'development')
    ? React.lazy(() =>
          import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools }))
      )
    : null;

// Defer all non-critical init to idle time — never blocks first paint
const idleInit =
    (window as Window & typeof globalThis).requestIdleCallback ||
    ((cb: () => void) => setTimeout(cb, 200));

idleInit(() => {
    initializePerformanceOptimizations({
        criticalFonts: [],
        enableResourceHints: true,
        enableFontPreload: false,
        enableImagePreload: true,
    });
    import('./utils/devTools').catch(() => {});
    import('./utils/performance').catch(() => {});
});

// Sentry — production only, deferred
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING === 'true') {
    import('./lib/sentry').then(({ initSentry }) => initSentry());
}

// Service worker — production only, deferred until after load
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'production') {
    window.addEventListener(
        'load',
        () => {
            import('./utils/serviceWorkerRegistration').then(({ registerServiceWorker }) =>
                registerServiceWorker()
            );
        },
        { once: true }
    );
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <ThemeConfigProvider>
                    <FontSettingsProvider>
                        <App />
                    </FontSettingsProvider>
                </ThemeConfigProvider>
                {LazyDevtools && (
                    <React.Suspense fallback={null}>
                        <LazyDevtools initialIsOpen={false} />
                    </React.Suspense>
                )}
            </QueryClientProvider>
        </ErrorBoundary>
    </React.StrictMode>
);
