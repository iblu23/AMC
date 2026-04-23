/**
 * Deferred Vendor Initialization Module
 *
 * Handles lazy initialization of third-party scripts:
 * - None (previously: Sentry - removed)
 *
 * @module deferredVendorInit
 */

import { useEffect } from 'react';

/**
 * Vendor initializer that is now a no-op.
 * Previously handled Sentry initialization, which was removed.
 */
class DeferredVendorInitializer {
    private initialized = {};

    private initPromises: Record<string, Promise<void>> = {};

    /**
     * No-op: previously scheduled vendor initialization post-FCP.
     * Sentry has been removed from the project.
     */
    public schedulePostFcpInit(): void {
        // No-op: Sentry has been removed
    }

    /**
     * No-op: previously initialized vendors post-FCP.
     */
    private async initializePostFcp(): Promise<void> {
        // No-op: Sentry has been removed
    }

    /**
     * No-op: previously awaited vendor initialization.
     */
    public async waitForVendor(_vendor: string, _timeoutMs = 5000): Promise<void> {
        return Promise.resolve();
    }
}

export const vendorInitializer = new DeferredVendorInitializer();

/**
 * No-op hook: previously scheduled deferred vendor init.
 * Sentry has been removed.
 */
export function useDeferredVendorInit(): void {
    // No-op: Sentry has been removed
}
