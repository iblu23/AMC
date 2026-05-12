/**
 * FX Infrastructure Health Check Endpoint — Phase 6
 *
 * Provides comprehensive health status for the FX infrastructure:
 * • /api/fx/health          - Full health check with metrics
 * • /api/fx/health/ready    - Readiness probe for load balancers
 * • /api/fx/health/live     - Liveness probe for orchestrators
 *
 * Returns:
 * • HTTP 200 when healthy
 * • HTTP 503 when degraded/critical with detailed indicators
 * • Structured metrics for monitoring systems
 */

import { NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import { getFxHealthStatus } from '@/server/services/fxMetricsService';
import { getReadinessStatus, verifyReadiness, getWarmupStats } from '@/server/services/fxWarmupService';
import { getSnapshotStoreHealth } from '@/server/services/priceListSnapshotService';
import { readExchangeRatesSnapshot } from '@/server/services/exchangeRatesService';

// ----------------------------------------------------------------------------
// Cache configuration for health endpoints
// ----------------------------------------------------------------------------

const HEALTH_CACHE_MAX_AGE = 30; // 30 seconds

// ----------------------------------------------------------------------------
// Health Check Handler (GET /api/fx/health)
// ----------------------------------------------------------------------------

export async function GET(request: Request): Promise<NextResponse> {
    const url = new URL(request.url);
    const checkType = url.searchParams.get('type') ?? 'full';

    const requestId = crypto.randomUUID();
    const startTime = Date.now();

    log.debug('fx_health:check_started', {
        requestId,
        checkType,
    });

    try {
        switch (checkType) {
            case 'ready':
                return handleReadinessCheck(requestId, startTime);
            case 'live':
                return handleLivenessCheck(requestId, startTime);
            case 'metrics':
                return handleMetricsCheck(requestId, startTime);
            default:
                return handleFullHealthCheck(requestId, startTime);
        }
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        log.error('fx_health:check_failed', {
            requestId,
            error: msg,
            durationMs: Date.now() - startTime,
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Health check failed',
                details: msg,
            },
            {
                status: 500,
                headers: buildHealthHeaders('error'),
            }
        );
    }
}

// ----------------------------------------------------------------------------
// Individual Check Handlers
// ----------------------------------------------------------------------------

function handleFullHealthCheck(requestId: string, startTime: number): NextResponse {
    const health = getFxHealthStatus();
    const readiness = getReadinessStatus();
    const warmup = getWarmupStats();
    const snapshots = getSnapshotStoreHealth();
    const fxSnapshot = readExchangeRatesSnapshot();

    const durationMs = Date.now() - startTime;

    const statusCode = health.status === 'critical' ? 503 : health.status === 'degraded' ? 503 : 200;

    const response = {
        success: true,
        data: {
            status: health.status,
            indicators: health.indicators,
            metrics: health.metrics,
            readiness: {
                ready: readiness.ready,
                coldStartDurationMs: readiness.coldStartDurationMs,
                lastWarmupAt: readiness.lastWarmupAt,
            },
            warmup: {
                isReady: warmup.isReady,
                totalAttempts: warmup.totalWarmupAttempts,
                successful: warmup.successfulWarmups,
                failed: warmup.failedWarmups,
            },
            snapshots: {
                available: snapshots.availableCurrencies,
                missing: snapshots.missingCurrencies,
                currentRevision: snapshots.currentFxRevision,
                generation: snapshots.generation,
            },
            fx: {
                revision: fxSnapshot.revision,
                effectiveDate: fxSnapshot.effectiveDate,
                stale: fxSnapshot.stale,
                source: fxSnapshot.source,
            },
            degradedReasons: health.degradedReasons,
            recommendations: health.recommendations,
        },
        meta: {
            requestId,
            checkDurationMs: durationMs,
            timestamp: new Date().toISOString(),
        },
    };

    log.info('fx_health:full_check_completed', {
        requestId,
        status: health.status,
        durationMs,
        indicators: health.indicators,
    });

    return NextResponse.json(response, {
        status: statusCode,
        headers: buildHealthHeaders(health.status),
    });
}

function handleReadinessCheck(requestId: string, startTime: number): NextResponse {
    const isReady = verifyReadiness();
    const readiness = getReadinessStatus();
    const durationMs = Date.now() - startTime;

    const response = {
        success: true,
        data: {
            ready: isReady,
            healthStatus: readiness.healthStatus,
            coldStartDurationMs: readiness.coldStartDurationMs,
            lastWarmupAt: readiness.lastWarmupAt,
            snapshots: readiness.snapshotHealth,
        },
        meta: {
            requestId,
            checkDurationMs: durationMs,
            timestamp: new Date().toISOString(),
        },
    };

    const statusCode = isReady ? 200 : 503;

    log.debug('fx_health:readiness_check_completed', {
        requestId,
        ready: isReady,
        durationMs,
    });

    return NextResponse.json(response, {
        status: statusCode,
        headers: buildHealthHeaders(isReady ? 'ready' : 'not_ready'),
    });
}

function handleLivenessCheck(requestId: string, startTime: number): NextResponse {
    // Liveness check - just verify process is running
    // We don't need full health metrics for this
    const durationMs = Date.now() - startTime;

    const response = {
        success: true,
        data: {
            alive: true,
            pid: process.pid,
            uptime: process.uptime(),
        },
        meta: {
            requestId,
            checkDurationMs: durationMs,
            timestamp: new Date().toISOString(),
        },
    };

    log.debug('fx_health:liveness_check_completed', {
        requestId,
        durationMs,
    });

    return NextResponse.json(response, {
        status: 200,
        headers: buildHealthHeaders('alive'),
    });
}

function handleMetricsCheck(requestId: string, startTime: number): NextResponse {
    const health = getFxHealthStatus();
    const durationMs = Date.now() - startTime;

    const response = {
        success: true,
        data: health.metrics,
        meta: {
            requestId,
            checkDurationMs: durationMs,
            timestamp: new Date().toISOString(),
        },
    };

    log.debug('fx_health:metrics_check_completed', {
        requestId,
        durationMs,
    });

    return NextResponse.json(response, {
        status: 200,
        headers: buildHealthHeaders('metrics'),
    });
}

// ----------------------------------------------------------------------------
// Header Construction
// ----------------------------------------------------------------------------

function buildHealthHeaders(status: string): Record<string, string> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${HEALTH_CACHE_MAX_AGE}, must-revalidate`,
        'X-Health-Status': status,
    };

    return headers;
}

// ----------------------------------------------------------------------------
// Export config for Next.js
// ----------------------------------------------------------------------------

export const dynamic = 'force-dynamic';
