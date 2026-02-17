import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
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
import './utils/fontFix';
import { initializePerformanceOptimizations } from './utils/fastLoadInit';

// Enhanced React DevTools setup
import('./utils/devTools').catch(console.warn);

// Initialize fast loading optimizations
initializePerformanceOptimizations({
    criticalFonts: [],
    enableResourceHints: true,
    enableFontPreload: false,
    enableImagePreload: true,
});

// Initialize Sentry error tracking (only in production if enabled)
if (import.meta.env.PROD && import.meta.env.VITE_ENABLE_ERROR_TRACKING === 'true') {
    import('./lib/sentry').then(({ initSentry }) => {
        initSentry();
    });
}

// Register service worker for caching and offline support
if (import.meta.env.PROD) {
    import('./utils/serviceWorkerRegistration').then(({ registerServiceWorker }) => {
        registerServiceWorker();
    });
}

// Initialize performance monitoring
if (typeof window !== 'undefined') {
    import('./utils/performance').then(() => {
        // Performance monitoring starts automatically
        if (import.meta.env.DEV) {
            console.log('Performance monitoring initialized');
        }
    });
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
                {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
            </QueryClientProvider>
        </ErrorBoundary>
    </React.StrictMode>
);
