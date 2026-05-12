/**
 * FX Metrics Service — Phase 6
 *
 * Operational metrics collection for the premium FX infrastructure.
 * Provides deterministic performance observability with p95/p99 tracking,
 * cache hit ratios, snapshot health, and alerting hooks.
 *
 * Architecture:
 * ─────────────
 *  Request arrives
 *    → recordRequestStart()
 *    → serve from cache or rebuild
 *    → recordRequestEnd() with latency
 *      → updates p50/p95/p99 histograms
 *      → increments cache hit/miss counters
 *
 *  NBP refresh trigger
 *    → recordRefreshStart()
 *    → external fetch + snapshot build
 *    → recordRefreshEnd() with duration
 *      → tracks refresh success/failure rates
 *      → alerts on consecutive failures
 *
 *  Health check probe
 *    → getFxHealthStatus()
 *      → combines snapshot age, failure rates, latency percentiles
 *      → returns degraded/normal/critical status
 */

import { log } from '@/lib/logger';

// ----------------------------------------------------------------------------
// Metric Types
// ----------------------------------------------------------------------------

export interface LatencyHistogram {
    p50: number;
    p95: number;
    p99: number;
    min: number;
    max: number;
    count: number;
}

export interface CacheMetrics {
    hits: number;
    misses: number;
    staleServed: number;
    hitRatio: number;
    totalRequests: number;
}

export interface SnapshotMetrics {
    currentRevision: string | null;
    builtAt: string | null;
    ageMs: number;
    isStale: boolean;
    generation: number;
    buildDurationMs: number | null;
}

export interface RefreshMetrics {
    totalAttempts: number;
    successes: number;
    failures: number;
    consecutiveFailures: number;
    lastSuccessAt: string | null;
    lastFailureAt: string | null;
    avgDurationMs: number;
    lastDurationMs: number | null;
}

export interface FxOperationalMetrics {
    latency: LatencyHistogram;
    cache: CacheMetrics;
    snapshot: SnapshotMetrics;
    refresh: RefreshMetrics;
    timestamp: string;
}

export type HealthStatus = 'healthy' | 'degraded' | 'critical' | 'unknown';

export interface FxHealthStatus {
    status: HealthStatus;
    indicators: {
        snapshotFresh: boolean;
        nbpReachable: boolean;
        cacheHitRatioHealthy: boolean;
        latencyHealthy: boolean;
        noConsecutiveFailures: boolean;
    };
    metrics: FxOperationalMetrics;
    degradedReasons: string[];
    recommendations: string[];
}

// ----------------------------------------------------------------------------
// Alerting Hook Types
// ----------------------------------------------------------------------------

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface AlertContext {
    metricName: string;
    currentValue: number | string | boolean;
    threshold: number | string | boolean;
    durationMs?: number;
    metadata?: Record<string, unknown>;
}

export type AlertHook = (severity: AlertSeverity, message: string, context: AlertContext) => void;

// ----------------------------------------------------------------------------
// Configuration
// ----------------------------------------------------------------------------

const LATENCY_WINDOW_SIZE = 1000;
const REFRESH_HISTORY_SIZE = 100;
const ALERT_CONSECUTIVE_FAILURE_THRESHOLD = 3;
const ALERT_HIGH_LATENCY_P95_MS = 500;
const ALERT_CRITICAL_LATENCY_P95_MS = 1000;
const ALERT_LOW_CACHE_HIT_RATIO = 0.8;
const STALE_SNAPSHOT_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

// ----------------------------------------------------------------------------
// In-Memory State (atomic updates, lock-free reads)
// ----------------------------------------------------------------------------

const latencyValues: number[] = [];
let cacheHits = 0;
let cacheMisses = 0;
let staleServed = 0;

let currentSnapshotRevision: string | null = null;
let currentSnapshotBuiltAt: string | null = null;
let currentSnapshotAgeMs = 0;
let currentSnapshotIsStale = false;
let currentSnapshotGeneration = 0;
let currentSnapshotBuildDurationMs: number | null = null;

let refreshTotalAttempts = 0;
let refreshSuccesses = 0;
let refreshFailures = 0;
let refreshConsecutiveFailures = 0;
let lastRefreshSuccessAt: string | null = null;
let lastRefreshFailureAt: string | null = null;
const refreshDurations: number[] = [];
let lastRefreshDurationMs: number | null = null;

const alertHooks: AlertHook[] = [];
const lastAlertTimestamps = new Map<string, number>();
const ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes between same alert type

// ----------------------------------------------------------------------------
// Request Metrics
// ----------------------------------------------------------------------------

const activeRequests = new Map<string, number>();

export function recordRequestStart(requestId: string): void {
    activeRequests.set(requestId, Date.now());
}

export function recordCacheHit(requestId: string): void {
    cacheHits++;
    recordRequestEnd(requestId, 'hit');
}

export function recordCacheMiss(requestId: string): void {
    cacheMisses++;
    recordRequestEnd(requestId, 'miss');
}

export function recordStaleServed(requestId: string): void {
    staleServed++;
    // Still counts as a hit for ratio calculation, but tracked separately
    recordRequestEnd(requestId, 'stale');
}

function recordRequestEnd(requestId: string, _type: 'hit' | 'miss' | 'stale'): void {
    const startTime = activeRequests.get(requestId);
    activeRequests.delete(requestId);

    if (!startTime) return;

    const duration = Date.now() - startTime;
    addLatencySample(duration);
}

function addLatencySample(durationMs: number): void {
    latencyValues.push(durationMs);

    // Keep window size bounded
    if (latencyValues.length > LATENCY_WINDOW_SIZE) {
        latencyValues.shift();
    }
}

function calculateLatencyHistogram(): LatencyHistogram {
    if (latencyValues.length === 0) {
        return { p50: 0, p95: 0, p99: 0, min: 0, max: 0, count: 0 };
    }

    const sorted = [...latencyValues].sort((a, b) => a - b);
    const n = sorted.length;

    const percentile = (p: number): number => {
        const index = Math.ceil((p / 100) * n) - 1;
        return sorted[Math.max(0, Math.min(index, n - 1))];
    };

    return {
        p50: percentile(50),
        p95: percentile(95),
        p99: percentile(99),
        min: sorted[0],
        max: sorted[n - 1],
        count: n,
    };
}

// ----------------------------------------------------------------------------
// Snapshot Metrics
// ----------------------------------------------------------------------------

export function recordSnapshotPublished(
    revision: string,
    builtAt: string,
    buildDurationMs: number,
    generation: number,
    isStale: boolean
): void {
    currentSnapshotRevision = revision;
    currentSnapshotBuiltAt = builtAt;
    currentSnapshotBuildDurationMs = buildDurationMs;
    currentSnapshotGeneration = generation;
    currentSnapshotIsStale = isStale;
    currentSnapshotAgeMs = 0;

    log.info('fx_metrics:snapshot_published', {
        revision,
        generation,
        buildDurationMs,
        isStale,
    });
}

export function updateSnapshotAge(): void {
    if (currentSnapshotBuiltAt) {
        const builtAt = new Date(currentSnapshotBuiltAt).getTime();
        currentSnapshotAgeMs = Date.now() - builtAt;
        currentSnapshotIsStale = currentSnapshotAgeMs > STALE_SNAPSHOT_THRESHOLD_MS;
    }
}

// ----------------------------------------------------------------------------
// Refresh Metrics
// ----------------------------------------------------------------------------

export function recordRefreshStart(): void {
    refreshTotalAttempts++;
}

export function recordRefreshSuccess(durationMs: number): void {
    refreshSuccesses++;
    refreshConsecutiveFailures = 0;
    lastRefreshSuccessAt = new Date().toISOString();
    lastRefreshDurationMs = durationMs;

    refreshDurations.push(durationMs);
    if (refreshDurations.length > REFRESH_HISTORY_SIZE) {
        refreshDurations.shift();
    }

    // Clear any failure alerts on success
    lastAlertTimestamps.delete('nbp_consecutive_failures');
}

export function recordRefreshFailure(error: Error): void {
    refreshFailures++;
    refreshConsecutiveFailures++;
    lastRefreshFailureAt = new Date().toISOString();

    log.error('fx_metrics:refresh_failed', {
        error: error.message,
        consecutiveFailures: refreshConsecutiveFailures,
    });

    // Alert on consecutive failures
    if (refreshConsecutiveFailures >= ALERT_CONSECUTIVE_FAILURE_THRESHOLD) {
        fireAlert(
            'critical',
            `NBP refresh failed ${refreshConsecutiveFailures} times consecutively`,
            {
                metricName: 'refresh_consecutive_failures',
                currentValue: refreshConsecutiveFailures,
                threshold: ALERT_CONSECUTIVE_FAILURE_THRESHOLD,
                metadata: { error: error.message },
            }
        );
    }
}

function calculateAvgRefreshDuration(): number {
    if (refreshDurations.length === 0) return 0;
    const sum = refreshDurations.reduce((a, b) => a + b, 0);
    return Math.round(sum / refreshDurations.length);
}

// ----------------------------------------------------------------------------
// Alerting System
// ----------------------------------------------------------------------------

export function registerAlertHook(hook: AlertHook): () => void {
    alertHooks.push(hook);

    // Return unregister function
    return () => {
        const index = alertHooks.indexOf(hook);
        if (index > -1) {
            alertHooks.splice(index, 1);
        }
    };
}

function fireAlert(severity: AlertSeverity, message: string, context: AlertContext): void {
    const alertKey = `${context.metricName}_${severity}`;
    const now = Date.now();
    const lastFired = lastAlertTimestamps.get(alertKey);

    // Cooldown check
    if (lastFired && now - lastFired < ALERT_COOLDOWN_MS) {
        return;
    }

    lastAlertTimestamps.set(alertKey, now);

    log.warn('fx_metrics:alert_fired', {
        severity,
        message,
        metricName: context.metricName,
        currentValue: context.currentValue,
        threshold: context.threshold,
    });

    // Fire all registered hooks
    for (const hook of alertHooks) {
        try {
            hook(severity, message, context);
        } catch (err) {
            log.error('fx_metrics:alert_hook_failed', {
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }
}

// ----------------------------------------------------------------------------
// Health Status
// ----------------------------------------------------------------------------

export function getFxHealthStatus(): FxHealthStatus {
    updateSnapshotAge();

    const latency = calculateLatencyHistogram();
    const totalRequests = cacheHits + cacheMisses;
    const hitRatio = totalRequests > 0 ? cacheHits / totalRequests : 0;

    const metrics: FxOperationalMetrics = {
        latency,
        cache: {
            hits: cacheHits,
            misses: cacheMisses,
            staleServed,
            hitRatio: Math.round(hitRatio * 1000) / 1000,
            totalRequests,
        },
        snapshot: {
            currentRevision: currentSnapshotRevision,
            builtAt: currentSnapshotBuiltAt,
            ageMs: currentSnapshotAgeMs,
            isStale: currentSnapshotIsStale,
            generation: currentSnapshotGeneration,
            buildDurationMs: currentSnapshotBuildDurationMs,
        },
        refresh: {
            totalAttempts: refreshTotalAttempts,
            successes: refreshSuccesses,
            failures: refreshFailures,
            consecutiveFailures: refreshConsecutiveFailures,
            lastSuccessAt: lastRefreshSuccessAt,
            lastFailureAt: lastRefreshFailureAt,
            avgDurationMs: calculateAvgRefreshDuration(),
            lastDurationMs: lastRefreshDurationMs,
        },
        timestamp: new Date().toISOString(),
    };

    // Determine health indicators
    const snapshotFresh = !currentSnapshotIsStale && currentSnapshotAgeMs < 12 * 60 * 60 * 1000; // 12 hours
    const nbpReachable = refreshConsecutiveFailures < ALERT_CONSECUTIVE_FAILURE_THRESHOLD;
    const cacheHitRatioHealthy = hitRatio >= ALERT_LOW_CACHE_HIT_RATIO || totalRequests < 100; // Allow warmup
    const latencyHealthy = latency.p95 < ALERT_HIGH_LATENCY_P95_MS;
    const noConsecutiveFailures = refreshConsecutiveFailures === 0;

    const indicators = {
        snapshotFresh,
        nbpReachable,
        cacheHitRatioHealthy,
        latencyHealthy,
        noConsecutiveFailures,
    };

    // Determine overall status and degraded reasons
    const degradedReasons: string[] = [];
    let status: HealthStatus = 'healthy';

    if (!snapshotFresh) {
        degradedReasons.push(`Snapshot is stale (age: ${Math.round(currentSnapshotAgeMs / 1000 / 60)}min)`);
    }
    if (!nbpReachable) {
        degradedReasons.push(`NBP unreachable (${refreshConsecutiveFailures} consecutive failures)`);
        status = 'critical';
    }
    if (!cacheHitRatioHealthy && totalRequests >= 100) {
        degradedReasons.push(`Low cache hit ratio (${(hitRatio * 100).toFixed(1)}%)`);
        if (status !== 'critical') status = 'degraded';
    }
    if (!latencyHealthy) {
        degradedReasons.push(`High p95 latency (${latency.p95}ms)`);
        if (status !== 'critical') status = 'degraded';
    }
    if (!noConsecutiveFailures) {
        degradedReasons.push(`Recent refresh failures (${refreshConsecutiveFailures} consecutive)`);
        if (status !== 'critical' && refreshConsecutiveFailures >= 2) status = 'degraded';
    }

    // Generate recommendations
    const recommendations: string[] = [];
    if (!snapshotFresh) {
        recommendations.push('Trigger manual FX refresh or verify NBP availability');
    }
    if (!cacheHitRatioHealthy) {
        recommendations.push('Consider increasing cache TTL or verifying CDN configuration');
    }
    if (latency.p95 > ALERT_CRITICAL_LATENCY_P95_MS) {
        recommendations.push('Investigate slow request paths; consider pre-warming snapshots');
    }

    return {
        status,
        indicators,
        metrics,
        degradedReasons,
        recommendations,
    };
}

// ----------------------------------------------------------------------------
// Metrics Export
// ----------------------------------------------------------------------------

export function getFxOperationalMetrics(): FxOperationalMetrics {
    updateSnapshotAge();

    const latency = calculateLatencyHistogram();
    const totalRequests = cacheHits + cacheMisses;
    const hitRatio = totalRequests > 0 ? cacheHits / totalRequests : 0;

    return {
        latency,
        cache: {
            hits: cacheHits,
            misses: cacheMisses,
            staleServed,
            hitRatio: Math.round(hitRatio * 1000) / 1000,
            totalRequests,
        },
        snapshot: {
            currentRevision: currentSnapshotRevision,
            builtAt: currentSnapshotBuiltAt,
            ageMs: currentSnapshotAgeMs,
            isStale: currentSnapshotIsStale,
            generation: currentSnapshotGeneration,
            buildDurationMs: currentSnapshotBuildDurationMs,
        },
        refresh: {
            totalAttempts: refreshTotalAttempts,
            successes: refreshSuccesses,
            failures: refreshFailures,
            consecutiveFailures: refreshConsecutiveFailures,
            lastSuccessAt: lastRefreshSuccessAt,
            lastFailureAt: lastRefreshFailureAt,
            avgDurationMs: calculateAvgRefreshDuration(),
            lastDurationMs: lastRefreshDurationMs,
        },
        timestamp: new Date().toISOString(),
    };
}

// ----------------------------------------------------------------------------
// Reset (for testing)
// ----------------------------------------------------------------------------

export function resetFxMetrics(): void {
    latencyValues.length = 0;
    cacheHits = 0;
    cacheMisses = 0;
    staleServed = 0;
    refreshDurations.length = 0;
    lastAlertTimestamps.clear();
    alertHooks.length = 0;
}
