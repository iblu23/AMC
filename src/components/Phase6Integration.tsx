import { logger } from '@/lib/client-logger';
import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { sanitizeSensitiveString } from '@/lib/sanitizeSensitiveData';
import { initializePerformanceMonitoring } from '../utils/performanceMonitoring';
import { liveRegionManager, announceToScreenReader } from '../utils/accessibility';
import {
    initializeViewTransitionsCSS,
    cleanupViewTransitions,
} from '../utils/transitions/pageTransitions';

/**
 * Phase 6 Integration Component
 * Initializes all modern web features and future-proofing enhancements
 */
export const Phase6Integration: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const pathname = usePathname();
    const isAdminRoute = Boolean(pathname && /\/admin(?:\/|$)/.test(pathname));
    const isProduction = process.env.NODE_ENV === 'production';

    useEffect(() => {
        // Initialize Performance Monitoring
        const { webVitals, rum } = initializePerformanceMonitoring();

        // Track initial page view
        rum.trackPageView();

        // Initialize View Transitions CSS
        initializeViewTransitionsCSS();

        // Initialize live regions
        liveRegionManager.createRegion('route-announcements', 'assertive');
        liveRegionManager.createRegion('form-feedback', 'polite');
        liveRegionManager.createRegion('status-updates', 'polite');

        // Register Service Worker for enhanced PWA features
        if ('serviceWorker' in navigator && !isAdminRoute) {
            navigator.serviceWorker
                .register('/sw.js')
                .then((registration) => {
                    // Listen for updates
                    registration.addEventListener('updatefound', () => {
                        const newWorker = registration.installing;
                        if (newWorker) {
                            newWorker.addEventListener('statechange', () => {
                                if (
                                    newWorker.state === 'installed' &&
                                    navigator.serviceWorker.controller
                                ) {
                                    // New version available
                                    announceToScreenReader('App update available', 'polite');

                                    // Show update notification
                                    if (confirm('A new version is available. Update now?')) {
                                        newWorker.postMessage({ type: 'SKIP_WAITING' });
                                        window.location.reload();
                                    }
                                }
                            });
                        }
                    });
                })
                .catch((error) => {
                    logger.warn('Service Worker registration failed:', { error: error });
                });
        } else if ('serviceWorker' in navigator && isAdminRoute) {
            void navigator.serviceWorker
                .getRegistrations()
                .then((registrations) =>
                    Promise.all(registrations.map((registration) => registration.unregister()))
                )
                .catch(() => {
                    // ignore - unregister is best effort
                });
        }

        // Initialize Web Push notifications (if supported)
        if ('Notification' in window && 'PushManager' in window) {
            // Request notification permission on user interaction
            const requestNotificationPermission = () => {
                if (Notification.permission === 'default') {
                    Notification.requestPermission().then((permission) => {
                        if (permission === 'granted') {
                            return;
                        }
                    });
                }
            };

            // Add click listener for permission request
            document.addEventListener('click', requestNotificationPermission, { once: true });
        }

        // Monitor performance and send alerts
        webVitals.onUpdate((metrics) => {
            const score = webVitals.getPerformanceScore();

            // Send critical performance issues to monitoring
            if (score.overall < 50) {
                rum.trackCustomEvent('performance_critical', {
                    score: score.overall,
                    metrics,
                });
            }
        });

        // Cleanup function
        return () => {
            cleanupViewTransitions();

            // Clear live regions
            liveRegionManager.clearAll();
        };
    }, [isAdminRoute]);

    // Handle route changes for accessibility and performance
    useEffect(() => {
        // Announce route changes to screen readers
        const pageTitle = document.title;
        liveRegionManager.announce('route-announcements', `Navigated to ${pageTitle}`, true);

        // Track page views for performance monitoring
        if ((window as any).__performanceMonitoring?.rum) {
            (window as any).__performanceMonitoring.rum.trackPageView(pathname ?? '/');
        }

        // Update document title for better accessibility
        if (pageTitle) {
            document.title = `${pageTitle} - AMC Medical Center`;
        }
    }, [pathname]);

    // Add global error boundary for Phase 6 features
    useEffect(() => {
        const handleError = (event: ErrorEvent) => {
            // Track JavaScript errors
            if ((window as any).__performanceMonitoring?.rum) {
                (window as any).__performanceMonitoring.rum.trackCustomEvent('javascript_error', {
                    message: sanitizeSensitiveString(event.message),
                    filename: isProduction ? undefined : event.filename,
                    lineno: isProduction ? undefined : event.lineno,
                    colno: isProduction ? undefined : event.colno,
                    stack:
                        isProduction || !event.error?.stack
                            ? undefined
                            : sanitizeSensitiveString(event.error.stack),
                });
            }
        };

        const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
            // Track promise rejections
            if ((window as any).__performanceMonitoring?.rum) {
                (window as any).__performanceMonitoring.rum.trackCustomEvent(
                    'unhandled_rejection',
                    {
                        reason:
                            event.reason instanceof Error
                                ? sanitizeSensitiveString(event.reason.message)
                                : sanitizeSensitiveString(String(event.reason ?? 'Unknown error')),
                    }
                );
            }
        };

        window.addEventListener('error', handleError);
        window.addEventListener('unhandledrejection', handleUnhandledRejection);

        return () => {
            window.removeEventListener('error', handleError);
            window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        };
    }, []);

    // Monitor connection status for offline capabilities
    useEffect(() => {
        const handleOnline = () => {
            announceToScreenReader('Connection restored', 'assertive');
            liveRegionManager.announce('status-updates', 'Back online', true);

            if ((window as any).__performanceMonitoring?.rum) {
                (window as any).__performanceMonitoring.rum.trackCustomEvent('connection_restored');
            }
        };

        const handleOffline = () => {
            announceToScreenReader('Connection lost', 'assertive');
            liveRegionManager.announce('status-updates', 'You are now offline', true);

            if ((window as any).__performanceMonitoring?.rum) {
                (window as any).__performanceMonitoring.rum.trackCustomEvent('connection_lost');
            }
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Add visibility change tracking
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                // Page hidden - pause non-critical operations
                if ((window as any).__performanceMonitoring?.rum) {
                    (window as any).__performanceMonitoring.rum.trackCustomEvent('page_hidden');
                }
            } else {
                // Page visible - resume operations
                if ((window as any).__performanceMonitoring?.rum) {
                    (window as any).__performanceMonitoring.rum.trackCustomEvent('page_visible');
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    return (
        <>
            {/* Live regions for screen reader announcements */}
            <div
                id="live-region-route-announcements"
                className="sr-only"
                aria-live="assertive"
                aria-atomic="true"
            />
            <div
                id="live-region-form-feedback"
                className="sr-only"
                aria-live="polite"
                aria-atomic="true"
            />
            <div
                id="live-region-status-updates"
                className="sr-only"
                aria-live="polite"
                aria-atomic="true"
            />

            {/* Main content wrapper */}
            <div id="main-content" tabIndex={-1}>
                {children}
            </div>

            {/* Performance monitoring indicator (development only) */}
            {process.env.NODE_ENV === 'development' && (
                <div className="fixed bottom-4 right-4 z-50 opacity-50 hover:opacity-100 transition-opacity">
                    <div className="bg-black text-white text-xs p-2 rounded shadow-lg">
                        <div>Phase 6 Active</div>
                        <div className="text-green-400">✓ Performance Monitoring</div>
                        <div className="text-green-400">✓ View Transitions</div>
                        <div className="text-green-400">✓ Accessibility</div>
                        <div className="text-green-400">✓ PWA Features</div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Phase6Integration;
