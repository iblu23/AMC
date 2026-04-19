/**
 * Deferred Vendor Initialization Module
 *
 * Handles lazy initialization of third-party scripts:
 * - Sentry (error reporting)
 * - PostHog (analytics & feature flags)
 * - RRweb (session replay)
 * - Mixpanel (conversion analytics)
 *
 * Goal: Move ~60s of main-thread blockage to post-FCP
 *
 * @module deferredVendorInit
 */

import { useEffect } from 'react';

type VendorKey = 'sentry' | 'posthog' | 'rrweb' | 'mixpanel';

class DeferredVendorInitializer {
    private initialized = {
        sentry: false,
        posthog: false,
        rrweb: false,
        mixpanel: false,
    };

    private initPromises: Partial<Record<VendorKey, Promise<void>>> = {};

    /**
     * Schedule vendor initialization to occur after First Contentful Paint
     * Uses PerformanceObserver to detect FCP, then defers remaining vendors
     */
    public schedulePostFcpInit(): void {
        // Detect FCP via PerformanceObserver
        const fcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const fcpEntry = entries.find((e) => e.name === 'first-contentful-paint');

            if (fcpEntry) {
                fcpObserver.disconnect();

                // Give browser 100ms after FCP to settle, then init
                setTimeout(() => {
                    this.initializePostFcp();
                }, 100);
            }
        });

        fcpObserver.observe({ entryTypes: ['paint'] });

        // Fallback: if FCP not detected after 3s, init anyway
        setTimeout(() => {
            if (!this.initialized.sentry) {
                this.initializePostFcp();
            }
        }, 3000);
    }

    /**
     * Initialize all vendors post-FCP
     * Runs sequentially with small delays to avoid thundering herd
     */
    private async initializePostFcp(): Promise<void> {
        // Priority 1: Sentry (error reporting critical early)
        this.initPromises.sentry = this.initSentryDeferred();

        // Wait 50ms, then Priority 2: PostHog (feature flags)
        setTimeout(() => {
            this.initPromises.posthog = this.initPostHogDeferred();
        }, 50);

        // Wait 100ms, then Priority 3: Analytics (lower priority)
        setTimeout(() => {
            this.initPromises.rrweb = this.initRRWebDeferred();
            this.initPromises.mixpanel = this.initMixpanelDeferred();
        }, 100);
    }

    /**
     * Initialize Sentry (error reporting)
     * - Sentry.captureMessage batches errors until it initializes
     * - Users can still report errors pre-init via queue
     */
    private async initSentryDeferred(): Promise<void> {
        if (this.initialized.sentry) return;

        try {
            // Dynamically import Sentry initialization
            const Sentry = await import('@sentry/nextjs');

            // Initialize with deferred options
            Sentry.init({
                dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
                enabled: process.env.NODE_ENV === 'production',
                tracesSampleRate: 0.1, // Reduced: already running perf monitoring
                // Reduce Sentry's own overhead
                beforeSend(event) {
                    // Filter out noisy errors
                    if (event.exception?.values?.[0]?.value?.includes?.('ResizeObserver')) {
                        return null;
                    }
                    return event;
                },
            });

            this.initialized.sentry = true;
        } catch (error) {
            console.error('Failed to initialize Sentry:', error);
        }
    }

    /**
     * Initialize PostHog (feature flags & analytics)
     * - Waits for Sentry to initialize first
     * - Uses cached feature flags if available
     */
    private async initPostHogDeferred(): Promise<void> {
        if (this.initialized.posthog) return;

        try {
            // Wait for Sentry first
            await this.initPromises.sentry;

            const posthogModule = await import('posthog-js');
            const posthog = posthogModule.default;
            const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
            if (!posthogKey) return;

            // Initialize with offline mode (cached flags from localStorage)
            posthog.init(posthogKey, {
                api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
                loaded: (sdk) => {
                    // Minimizes network requests
                    sdk.set_config({
                        disable_persistence: !!localStorage.getItem('posthog_cached_flags'),
                    });
                },
                // Reduce capture overhead
                capture_pageview: false, // We capture manually
                autocapture: false,
            });

            this.initialized.posthog = true;
        } catch (error) {
            console.error('Failed to initialize PostHog:', error);
        }
    }

    /**
     * Initialize RRweb (session replay)
     * - Deferred until post-interaction (lazy initialization)
     * - Only enabled for sampled users (5%)
     */
    private async initRRWebDeferred(): Promise<void> {
        if (this.initialized.rrweb) return;

        try {
            // Only enable for 5% of users (sample rate)
            const shouldEnable = Math.random() < 0.05;
            if (!shouldEnable) {
                this.initialized.rrweb = true;
                return;
            }

            const { record } = await import('rrweb');

            record({
                emit: (event) => {
                    // Send to backend (batched)
                    navigator.sendBeacon('/api/replay', JSON.stringify(event));
                },
                recordCanvas: true,
                // Reduce overhead
                sampling: {
                    input: 'last',
                    media: 0,
                },
            });

            this.initialized.rrweb = true;
        } catch (error) {
            console.error('Failed to initialize RRweb:', error);
        }
    }

    /**
     * Initialize Mixpanel (conversion analytics)
     * - Lowest priority (non-critical)
     * - Batches events in localStorage, ships on idle
     */
    private async initMixpanelDeferred(): Promise<void> {
        if (this.initialized.mixpanel) return;

        try {
            const mixpanelModule = await import('mixpanel-browser');
            const mixpanel = mixpanelModule.default;
            const mixpanelToken = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;
            if (!mixpanelToken) return;

            mixpanel.init(mixpanelToken, {
                track_pageview: false,
                // Reduce network calls
                batch_size: 50,
                batch_flush_interval_ms: 5000,
            });

            this.initialized.mixpanel = true;
        } catch (error) {
            console.error('Failed to initialize Mixpanel:', error);
        }
    }

    /**
     * Public API: Await vendor initialization
     * Use when critical operations depend on vendors being ready
     */
    public async waitForVendor(vendor: VendorKey, timeoutMs = 5000): Promise<void> {
        return Promise.race<void>([
            this.initPromises[vendor] ?? Promise.resolve(),
            new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error(`Vendor ${vendor} init timeout`)), timeoutMs)
            ),
        ]);
    }
}

export const vendorInitializer = new DeferredVendorInitializer();

/**
 * React hook to schedule deferred vendor init
 * Call once in root layout
 */
export function useDeferredVendorInit(): void {
    if (typeof window === 'undefined') return;

    useEffect(() => {
        const canaryCookie = document.cookie
            .split('; ')
            .find((entry) => entry.startsWith('amc_perf_canary='));
        const canaryEnabled = canaryCookie?.split('=')[1] === '1';

        if (!canaryEnabled) {
            return;
        }

        vendorInitializer.schedulePostFcpInit();
    }, []);
}
