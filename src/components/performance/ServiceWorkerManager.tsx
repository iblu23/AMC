'use client';

import { useEffect, useRef } from 'react';

/**
 * Service Worker Manager - Handles SW registration and critical resource caching
 * Optimizes cache management for LCP-critical resources
 */

interface ServiceWorkerConfig {
    enabled?: boolean;
    updateInterval?: number;
    enableCriticalCaching?: boolean;
    enableBackgroundSync?: boolean;
}

const DEFAULT_CONFIG: ServiceWorkerConfig = {
    enabled: typeof window !== 'undefined' && 'serviceWorker' in navigator,
    updateInterval: 24 * 60 * 60 * 1000, // Check for updates daily
    enableCriticalCaching: true,
    enableBackgroundSync: true,
};

export function ServiceWorkerManager(config: ServiceWorkerConfig = {}) {
    const finalConfig = { ...DEFAULT_CONFIG, ...config };
    const swRegistration = useRef<ServiceWorkerRegistration | null>(null);
    const updateTimer = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!finalConfig.enabled || typeof window === 'undefined') return;

        const registerServiceWorker = async () => {
            try {
                console.log('🔧 Registering Service Worker...');

                const registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/',
                    updateViaCache: 'none', // Always check for updates
                });

                swRegistration.current = registration;

                // Handle service worker updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (!newWorker) return;

                    console.log('🔄 New Service Worker version detected');

                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // New version is available
                            console.log('✨ Service Worker update available');

                            // Notify user about update (optional)
                            if (process.env.NODE_ENV === 'development') {
                                console.log('SW: New version ready. Refresh to update.');
                            }

                            // Auto-activate new version (be careful in production)
                            if (process.env.NODE_ENV === 'development') {
                                newWorker.postMessage({ type: 'SKIP_WAITING' });
                            }
                        }
                    });
                });

                // Handle service worker controller change
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                    console.log('🔄 Service Worker controller changed');

                    if (process.env.NODE_ENV === 'development') {
                        // Reload in development to get latest changes
                        window.location.reload();
                    }
                });

                // Cache critical resources immediately after registration
                if (finalConfig.enableCriticalCaching) {
                    await cacheCriticalResources(registration);
                }

                console.log('✅ Service Worker registered successfully');

                // Set up periodic updates
                if (finalConfig.updateInterval && finalConfig.updateInterval > 0) {
                    updateTimer.current = setInterval(() => {
                        registration.update().catch((error) => {
                            console.warn('SW update check failed:', error);
                        });
                    }, finalConfig.updateInterval);
                }
            } catch (error) {
                console.error('❌ Service Worker registration failed:', error);
            }
        };

        // Register service worker with slight delay to not block critical path
        const registrationTimer = setTimeout(registerServiceWorker, 100);

        return () => {
            clearTimeout(registrationTimer);
            if (updateTimer.current) {
                clearInterval(updateTimer.current);
            }
        };
    }, [finalConfig]);

    // Cache critical resources for LCP optimization
    const cacheCriticalResources = async (registration: ServiceWorkerRegistration) => {
        if (!registration.active) return;

        const criticalImages = [
            '/Kwiatek.png', // Hero logo
            '/Napis.svg', // Brand wordmark
        ];

        // Request service worker to cache critical images
        for (const imageUrl of criticalImages) {
            registration.active.postMessage({
                type: 'CACHE_CRITICAL_IMAGE',
                url: imageUrl,
            });
        }

        console.log('📦 Requested caching of critical resources');
    };

    // Monitor cache status
    useEffect(() => {
        if (!swRegistration.current?.active) return;

        const checkCacheStatus = () => {
            const messageChannel = new MessageChannel();

            messageChannel.port1.onmessage = (event) => {
                const status = event.data;

                if (process.env.NODE_ENV === 'development') {
                    console.log('📊 Cache Status:', {
                        'Critical Resources': status.critical,
                        Images: status.images,
                        Fonts: status.fonts,
                    });
                }

                // Send cache status to analytics
                if (
                    typeof window !== 'undefined' &&
                    (window as unknown as Record<string, unknown>).gtag
                ) {
                    (window as unknown as Record<string, Function>).gtag(
                        'event',
                        'sw_cache_status',
                        {
                            event_category: 'Performance',
                            critical_count: status.critical,
                            images_count: status.images,
                            fonts_count: status.fonts,
                        }
                    );
                }
            };

            swRegistration.current?.active?.postMessage({ type: 'GET_CACHE_STATUS' }, [
                messageChannel.port2,
            ]);
        };

        // Check cache status after registration
        setTimeout(checkCacheStatus, 2000);

        // Check periodically in development
        if (process.env.NODE_ENV === 'development') {
            const statusInterval = setInterval(checkCacheStatus, 30000);
            return () => clearInterval(statusInterval);
        }
    }, [swRegistration.current]);

    return null; // This component doesn't render anything
}

/**
 * Cache Warmer - Proactively warms all primary navigation routes.
 *
 * Fires 5 s after the page is fully loaded (low-priority background fetches)
 * so it never competes with the LCP or critical data fetch.
 *
 * Routes are fetched with `priority: 'low'` and `cache: 'default'` so the
 * browser stores responses in the HTTP cache.  Only runs on fast connections.
 */
export function CacheWarmer() {
    useEffect(() => {
        if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

        /** Primary nav routes mirrored from LandingHeaderServer.tsx + CTA href */
        const PRIMARY_NAV_PATHS = [
            '/nasze-centrum',
            '/zespol',
            '/zabiegi',
            '/dla-pacjentow',
            '/cennik',
            '/aktualnosci',
            '/galeria',
            '/kontakt',
            '/konsultacje',
        ] as const;

        const LOCALES = ['pl', 'en', 'de'] as const;

        const warmCache = async () => {
            const registration = await navigator.serviceWorker.ready;
            if (!registration.active) return;

            // Detect current locale from pathname so we front-load the right locale
            const pathLocale =
                LOCALES.find((l) => window.location.pathname.startsWith(`/${l}`)) ?? 'pl';

            // Build list: current locale first for fastest perceived warm-up
            const orderedLocales = [
                pathLocale,
                ...LOCALES.filter((l) => l !== pathLocale),
            ] as readonly string[];

            const connection = (
                navigator as Navigator & {
                    connection?: { saveData?: boolean; effectiveType?: string };
                }
            ).connection;
            const isConstrained =
                connection?.saveData === true ||
                connection?.effectiveType === '2g' ||
                connection?.effectiveType === 'slow-2g';

            if (isConstrained) return;

            // Warm current locale first (higher priority), other locales at an extra
            // stagger so we produce zero perceptible jank.
            setTimeout(() => {
                PRIMARY_NAV_PATHS.forEach((path) => {
                    const url = `/${pathLocale}${path}`;
                    fetch(url, { priority: 'low', cache: 'default' } as RequestInit).catch(() => {
                        /* best-effort */
                    });
                });
            }, 5000);

            // Secondary locales — even lower priority, staggered further
            setTimeout(() => {
                for (const locale of orderedLocales.slice(1)) {
                    PRIMARY_NAV_PATHS.forEach((path) => {
                        const url = `/${locale}${path}`;
                        fetch(url, { priority: 'low', cache: 'default' } as RequestInit).catch(
                            () => {
                                /* best-effort */
                            }
                        );
                    });
                }
            }, 12000);
        };

        if (document.readyState === 'complete') {
            warmCache();
        } else {
            window.addEventListener('load', warmCache, { once: true });
        }
    }, []);

    return null;
}

/**
 * Network Status Monitor - Adapts caching strategy based on connection
 */
export function NetworkStatusMonitor() {
    useEffect(() => {
        if (typeof window === 'undefined' || !('connection' in navigator)) return;

        const connection = (
            navigator as unknown as {
                connection?: EventTarget & { effectiveType?: string; saveData?: boolean };
            }
        ).connection;
        if (!connection) return;

        const updateCacheStrategy = () => {
            const effectiveType = connection.effectiveType;
            const saveData = connection.saveData;

            const strategy = {
                aggressive: effectiveType === '4g' && !saveData,
                moderate: effectiveType === '3g' && !saveData,
                conservative: effectiveType === '2g' || saveData,
            };

            // Adjust service worker behavior based on connection
            navigator.serviceWorker.ready.then((registration) => {
                if (registration.active) {
                    registration.active.postMessage({
                        type: 'UPDATE_CACHE_STRATEGY',
                        strategy: strategy.aggressive
                            ? 'aggressive'
                            : strategy.moderate
                              ? 'moderate'
                              : 'conservative',
                    });
                }
            });

            if (process.env.NODE_ENV === 'development') {
                console.log('📶 Network status:', {
                    effectiveType,
                    saveData,
                    strategy: strategy.aggressive
                        ? 'aggressive'
                        : strategy.moderate
                          ? 'moderate'
                          : 'conservative',
                });
            }
        };

        // Initial check
        updateCacheStrategy();

        // Listen for connection changes
        connection.addEventListener('change', updateCacheStrategy);

        return () => {
            connection.removeEventListener('change', updateCacheStrategy);
        };
    }, []);

    return null;
}

export default ServiceWorkerManager;
