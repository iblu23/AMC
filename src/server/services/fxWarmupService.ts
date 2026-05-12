/**
 * FX Warmup & Cold Start Hydration Service — Phase 6
 *
 * Ensures fast cold starts and maintains warm snapshots for production reliability.
 *
 * Features:
 * • Parallel snapshot warmup for all supported currencies
 * • Health check probes before marking service ready
 * • Background refresh scheduling
 * • Cold start time optimization (< 2s target)
 * • Graceful degradation if NBP is unavailable during warmup
 *
 * Architecture:
 * ─────────────
 *  Cold Start:
 *    → hydrateFromDatabase()          (load last known good from DB)
 *    → warmupSnapshots()              (precompute all currency snapshots)
 *    → verifyReadiness()              (health checks)
 *    → markReady()                    (start accepting traffic)
 *
 *  Background Warmth:
 *    → scheduleRefreshCheck()         (every 5 minutes)
 *    → checkAndRefreshIfStale()       (if > 12 hours old)
 *    → triggerBackgroundRefresh()     (non-blocking)
 */

import { log } from '@/lib/logger';
import {
    ensureFxSnapshotHydrated,
    refreshExchangeRatesFromExternal,
    readExchangeRatesSnapshot,
} from '@/server/services/exchangeRatesService';
import {
    rebuildAllCurrencySnapshots,
    getSnapshotStoreHealth,
    PRECOMPUTED_CURRENCIES,
} from '@/server/services/priceListSnapshotService';
import {
    recordRefreshStart,
    recordRefreshSuccess,
    recordRefreshFailure,
    getFxHealthStatus,
    type HealthStatus,
} from '@/server/services/fxMetricsService';

// ----------------------------------------------------------------------------
// Configuration
// ----------------------------------------------------------------------------

const WARMUP_TIMEOUT_MS = 10_000;
const COLD_START_TARGET_MS = 2_000;
const REFRESH_CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const STALENESS_THRESHOLD_MS = 12 * 60 * 60 * 1000; // 12 hours

// ----------------------------------------------------------------------------
// State
// ----------------------------------------------------------------------------

let isReady = false;
let warmupPromise: Promise<boolean> | null = null;
let lastWarmupAt: Date | null = null;
let coldStartDurationMs: number | null = null;
let scheduledInterval: NodeJS.Timeout | null = null;

// Track warmup attempts for observability
let totalWarmupAttempts = 0;
let successfulWarmups = 0;
let failedWarmups = 0;

// ----------------------------------------------------------------------------
// Cold Start Hydration
// ----------------------------------------------------------------------------

export interface HydrationResult {
    success: boolean;
    durationMs: number;
    fxHydrated: boolean;
    snapshotsBuilt: string[];
    missingSnapshots: string[];
    errors: string[];
}

/**
 * Perform complete cold start hydration.
 * Must complete successfully before serving traffic.
 */
export async function performColdStartHydration(): Promise<HydrationResult> {
    const startTime = Date.now();
    totalWarmupAttempts++;

    log.info('fx_warmup:cold_start_started', {
        targetDurationMs: COLD_START_TARGET_MS,
        precomputedCurrencies: PRECOMPUTED_CURRENCIES,
    });

    const errors: string[] = [];
    let fxHydrated = false;
    const snapshotsBuilt: string[] = [];
    const missingSnapshots: string[] = [];

    try {
        // Step 1: Hydrate FX snapshot from database (fast, local)
        await ensureFxSnapshotHydrated();
        const fxSnapshot = readExchangeRatesSnapshot();

        if (fxSnapshot.revision === 'unavailable') {
            errors.push('FX snapshot unavailable after hydration');
        } else {
            fxHydrated = true;
            log.info('fx_warmup:fx_hydrated', {
                revision: fxSnapshot.revision,
                effectiveDate: fxSnapshot.effectiveDate,
                stale: fxSnapshot.stale,
            });
        }

        // Step 2: Build all currency snapshots (if FX is available)
        if (fxHydrated && !fxSnapshot.stale) {
            try {
                const results = await Promise.race([
                    rebuildAllCurrencySnapshots(fxSnapshot),
                    new Promise<never>((_, reject) =>
                        setTimeout(() => reject(new Error('Snapshot warmup timeout')), WARMUP_TIMEOUT_MS)
                    ),
                ]);

                for (const result of results) {
                    if (result.success) {
                        snapshotsBuilt.push(result.currency);
                    } else {
                        missingSnapshots.push(result.currency);
                        errors.push(`Failed to build ${result.currency} snapshot: ${result.errorMessage}`);
                    }
                }
            } catch (error) {
                const msg = error instanceof Error ? error.message : String(error);
                errors.push(`Snapshot build failed: ${msg}`);
            }
        } else if (fxSnapshot.stale) {
            // Try background refresh but don't block
            log.warn('fx_warmup:fx_stale_during_hydration', {
                revision: fxSnapshot.revision,
                effectiveDate: fxSnapshot.effectiveDate,
            });
            void triggerBackgroundRefresh().catch(() => {
                // Non-blocking
            });
        }

        // Step 3: Record success metrics
        const durationMs = Date.now() - startTime;
        coldStartDurationMs = durationMs;

        const success = fxHydrated && missingSnapshots.length === 0;

        if (success) {
            successfulWarmups++;
            isReady = true;
            lastWarmupAt = new Date();

            log.info('fx_warmup:cold_start_completed', {
                durationMs,
                targetMet: durationMs <= COLD_START_TARGET_MS,
                fxHydrated,
                snapshotsBuilt: snapshotsBuilt.length,
            });
        } else {
            failedWarmups++;
            log.error('fx_warmup:cold_start_partial', {
                durationMs,
                fxHydrated,
                errors,
                snapshotsBuilt: snapshotsBuilt.length,
                missingSnapshots: missingSnapshots.length,
            });
        }

        return {
            success,
            durationMs,
            fxHydrated,
            snapshotsBuilt,
            missingSnapshots,
            errors,
        };
    } catch (error) {
        const durationMs = Date.now() - startTime;
        failedWarmups++;

        const msg = error instanceof Error ? error.message : String(error);
        errors.push(`Cold start failed: ${msg}`);

        log.error('fx_warmup:cold_start_failed', {
            durationMs,
            error: msg,
        });

        return {
            success: false,
            durationMs,
            fxHydrated,
            snapshotsBuilt,
            missingSnapshots,
            errors,
        };
    }
}

/**
 * Single-flight wrapper for cold start hydration.
 * Ensures only one hydration runs even with concurrent calls.
 */
export async function ensureColdStartHydration(): Promise<boolean> {
    if (isReady) return true;

    if (!warmupPromise) {
        warmupPromise = performColdStartHydration().then(r => r.success).finally(() => {
            warmupPromise = null;
        });
    }

    return warmupPromise;
}

// ----------------------------------------------------------------------------
// Background Refresh
// ----------------------------------------------------------------------------

interface RefreshResult {
    attempted: boolean;
    success: boolean;
    durationMs: number;
    error?: string;
}

/**
 * Trigger background refresh of FX rates and snapshots.
 * Non-blocking - returns immediately, work continues in background.
 */
export async function triggerBackgroundRefresh(): Promise<RefreshResult> {
    const startTime = Date.now();
    recordRefreshStart();

    log.info('fx_warmup:background_refresh_started');

    try {
        // Attempt NBP refresh (with cooldown bypass for manual triggers)
        await refreshExchangeRatesFromExternal({ bypassCooldown: true });

        const durationMs = Date.now() - startTime;
        recordRefreshSuccess(durationMs);

        log.info('fx_warmup:background_refresh_completed', { durationMs });

        return {
            attempted: true,
            success: true,
            durationMs,
        };
    } catch (error) {
        const durationMs = Date.now() - startTime;
        const err = error instanceof Error ? error : new Error(String(error));
        recordRefreshFailure(err);

        log.error('fx_warmup:background_refresh_failed', {
            error: err.message,
            durationMs,
        });

        return {
            attempted: true,
            success: false,
            durationMs,
            error: err.message,
        };
    }
}

/**
 * Check if refresh is needed and trigger if stale.
 */
async function checkAndRefreshIfStale(): Promise<void> {
    const health = getFxHealthStatus();
    const snapshotAge = health.metrics.snapshot.ageMs;

    if (snapshotAge > STALENESS_THRESHOLD_MS) {
        log.info('fx_warmup:stale_snapshot_detected', {
            ageMs: snapshotAge,
            thresholdMs: STALENESS_THRESHOLD_MS,
        });

        // Trigger non-blocking refresh
        void triggerBackgroundRefresh().catch(() => {
            // Already logged inside triggerBackgroundRefresh
        });
    }
}

// ----------------------------------------------------------------------------
// Scheduled Maintenance
// ----------------------------------------------------------------------------

export function startScheduledRefreshCheck(): void {
    if (scheduledInterval) {
        log.warn('fx_warmup:scheduled_check_already_running');
        return;
    }

    log.info('fx_warmup:scheduled_check_started', {
        intervalMs: REFRESH_CHECK_INTERVAL_MS,
    });

    scheduledInterval = setInterval(() => {
        void checkAndRefreshIfStale();
    }, REFRESH_CHECK_INTERVAL_MS);
}

export function stopScheduledRefreshCheck(): void {
    if (scheduledInterval) {
        clearInterval(scheduledInterval);
        scheduledInterval = null;
        log.info('fx_warmup:scheduled_check_stopped');
    }
}

// ----------------------------------------------------------------------------
// Readiness & Health
// ----------------------------------------------------------------------------

export interface ReadinessStatus {
    ready: boolean;
    healthStatus: HealthStatus;
    coldStartDurationMs: number | null;
    lastWarmupAt: string | null;
    totalWarmupAttempts: number;
    successfulWarmups: number;
    failedWarmups: number;
    snapshotHealth: ReturnType<typeof getSnapshotStoreHealth>;
}

/**
 * Get current readiness status for health checks.
 */
export function getReadinessStatus(): ReadinessStatus {
    const health = getFxHealthStatus();

    return {
        ready: isReady && health.status !== 'critical',
        healthStatus: health.status,
        coldStartDurationMs,
        lastWarmupAt: lastWarmupAt?.toISOString() ?? null,
        totalWarmupAttempts,
        successfulWarmups,
        failedWarmups,
        snapshotHealth: getSnapshotStoreHealth(),
    };
}

/**
 * Verify service is ready to serve traffic.
 */
export function verifyReadiness(): boolean {
    if (!isReady) return false;

    const status = getReadinessStatus();
    return status.ready;
}

// ----------------------------------------------------------------------------
// Warmup Stats
// ----------------------------------------------------------------------------

export interface WarmupStats {
    isReady: boolean;
    lastWarmupAt: string | null;
    coldStartDurationMs: number | null;
    totalWarmupAttempts: number;
    successfulWarmups: number;
    failedWarmups: number;
    scheduledCheckRunning: boolean;
    snapshotHealth: ReturnType<typeof getSnapshotStoreHealth>;
}

export function getWarmupStats(): WarmupStats {
    return {
        isReady,
        lastWarmupAt: lastWarmupAt?.toISOString() ?? null,
        coldStartDurationMs,
        totalWarmupAttempts,
        successfulWarmups,
        failedWarmups,
        scheduledCheckRunning: scheduledInterval !== null,
        snapshotHealth: getSnapshotStoreHealth(),
    };
}

// ----------------------------------------------------------------------------
// Reset (for testing)
// ----------------------------------------------------------------------------

export function resetWarmupState(): void {
    isReady = false;
    warmupPromise = null;
    lastWarmupAt = null;
    coldStartDurationMs = null;
    totalWarmupAttempts = 0;
    successfulWarmups = 0;
    failedWarmups = 0;

    if (scheduledInterval) {
        clearInterval(scheduledInterval);
        scheduledInterval = null;
    }
}
