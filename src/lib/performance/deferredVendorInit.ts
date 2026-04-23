/**
 * Deferred Vendor Initialization Module
 *
 * Handles lazy initialization of third-party scripts:
 * - Sentry (error reporting)
 *
 * @module deferredVendorInit
 */

import { useEffect } from 'react';

type VendorKey = 'sentry';

class DeferredVendorInitializer {
    private initialized = {
        sentry: false,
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
