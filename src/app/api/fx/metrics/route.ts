/**
 * FX Infrastructure Metrics Endpoint — Phase 6
 *
 * Prometheus-compatible metrics endpoint for operational monitoring.
 * Returns key metrics in Prometheus exposition format for scraping.
 *
 * Metrics exposed:
 * • fx_snapshot_age_seconds          - Current snapshot age
 * • fx_snapshot_build_duration_ms    - Last snapshot build time
 * • fx_refresh_duration_ms            - Last NBP refresh duration
 * • fx_cache_hit_ratio               - Cache hit ratio (0-1)
 * • fx_cache_hits_total               - Total cache hits
 * • fx_cache_misses_total             - Total cache misses
 * • fx_latency_p95_ms                 - P95 request latency
 * • fx_latency_p99_ms                 - P99 request latency
 * • fx_refresh_failures_total         - Total refresh failures
 * • fx_consecutive_failures           - Current consecutive failures
 * • fx_health_status                  - Health status (0=critical, 1=degraded, 2=healthy)
 * • fx_warmup_attempts_total          - Total warmup attempts
 * • fx_warmup_success_total           - Successful warmups
 * • fx_cold_start_duration_ms         - Cold start duration
 *
 * Usage:
 *   GET /api/fx/metrics - Returns Prometheus format
 */

import { NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import { getFxOperationalMetrics, getFxHealthStatus } from '@/server/services/fxMetricsService';
import { getWarmupStats } from '@/server/services/fxWarmupService';

// ----------------------------------------------------------------------------
// Prometheus Metric Types
// ----------------------------------------------------------------------------

type MetricType = 'gauge' | 'counter' | 'histogram';

interface PrometheusMetric {
    name: string;
    type: MetricType;
    help: string;
    value: number | string;
    labels?: Record<string, string | number>;
}

// ----------------------------------------------------------------------------
// Metric Generation
// ----------------------------------------------------------------------------

function buildMetrics(): PrometheusMetric[] {
    const metrics = getFxOperationalMetrics();
    const health = getFxHealthStatus();
    const warmup = getWarmupStats();

    const healthStatusValue =
        health.status === 'healthy' ? 2 : health.status === 'degraded' ? 1 : 0;

    return [
        // Snapshot metrics
        {
            name: 'fx_snapshot_age_seconds',
            type: 'gauge',
            help: 'Current FX snapshot age in seconds',
            value: Math.round(metrics.snapshot.ageMs / 1000),
        },
        {
            name: 'fx_snapshot_build_duration_ms',
            type: 'gauge',
            help: 'Last snapshot build duration in milliseconds',
            value: metrics.snapshot.buildDurationMs ?? 0,
        },
        {
            name: 'fx_snapshot_generation',
            type: 'gauge',
            help: 'Current snapshot generation counter',
            value: metrics.snapshot.generation,
        },
        {
            name: 'fx_snapshot_stale',
            type: 'gauge',
            help: 'Whether snapshot is stale (1=yes, 0=no)',
            value: metrics.snapshot.isStale ? 1 : 0,
        },

        // Cache metrics
        {
            name: 'fx_cache_hit_ratio',
            type: 'gauge',
            help: 'Cache hit ratio (0-1)',
            value: metrics.cache.hitRatio,
        },
        {
            name: 'fx_cache_hits_total',
            type: 'counter',
            help: 'Total cache hits',
            value: metrics.cache.hits,
        },
        {
            name: 'fx_cache_misses_total',
            type: 'counter',
            help: 'Total cache misses',
            value: metrics.cache.misses,
        },
        {
            name: 'fx_cache_stale_served_total',
            type: 'counter',
            help: 'Total stale content served',
            value: metrics.cache.staleServed,
        },

        // Latency metrics
        {
            name: 'fx_latency_p50_ms',
            type: 'gauge',
            help: 'P50 request latency in milliseconds',
            value: metrics.latency.p50,
        },
        {
            name: 'fx_latency_p95_ms',
            type: 'gauge',
            help: 'P95 request latency in milliseconds',
            value: metrics.latency.p95,
        },
        {
            name: 'fx_latency_p99_ms',
            type: 'gauge',
            help: 'P99 request latency in milliseconds',
            value: metrics.latency.p99,
        },
        {
            name: 'fx_latency_min_ms',
            type: 'gauge',
            help: 'Minimum request latency in milliseconds',
            value: metrics.latency.min,
        },
        {
            name: 'fx_latency_max_ms',
            type: 'gauge',
            help: 'Maximum request latency in milliseconds',
            value: metrics.latency.max,
        },

        // Refresh metrics
        {
            name: 'fx_refresh_total',
            type: 'counter',
            help: 'Total refresh attempts',
            value: metrics.refresh.totalAttempts,
        },
        {
            name: 'fx_refresh_success_total',
            type: 'counter',
            help: 'Successful refreshes',
            value: metrics.refresh.successes,
        },
        {
            name: 'fx_refresh_failures_total',
            type: 'counter',
            help: 'Failed refreshes',
            value: metrics.refresh.failures,
        },
        {
            name: 'fx_consecutive_failures',
            type: 'gauge',
            help: 'Current consecutive refresh failures',
            value: metrics.refresh.consecutiveFailures,
        },
        {
            name: 'fx_refresh_duration_ms',
            type: 'gauge',
            help: 'Last refresh duration in milliseconds',
            value: metrics.refresh.lastDurationMs ?? 0,
        },
        {
            name: 'fx_refresh_avg_duration_ms',
            type: 'gauge',
            help: 'Average refresh duration in milliseconds',
            value: metrics.refresh.avgDurationMs,
        },

        // Health status
        {
            name: 'fx_health_status',
            type: 'gauge',
            help: 'Health status: 0=critical, 1=degraded, 2=healthy',
            value: healthStatusValue,
        },

        // Warmup metrics
        {
            name: 'fx_warmup_attempts_total',
            type: 'counter',
            help: 'Total warmup attempts',
            value: warmup.totalWarmupAttempts,
        },
        {
            name: 'fx_warmup_success_total',
            type: 'counter',
            help: 'Successful warmups',
            value: warmup.successfulWarmups,
        },
        {
            name: 'fx_warmup_failed_total',
            type: 'counter',
            help: 'Failed warmups',
            value: warmup.failedWarmups,
        },
        {
            name: 'fx_cold_start_duration_ms',
            type: 'gauge',
            help: 'Cold start duration in milliseconds',
            value: warmup.coldStartDurationMs ?? 0,
        },
        {
            name: 'fx_ready',
            type: 'gauge',
            help: 'Whether service is ready (1=yes, 0=no)',
            value: warmup.isReady ? 1 : 0,
        },
    ];
}

// ----------------------------------------------------------------------------
// Prometheus Format Rendering
// ----------------------------------------------------------------------------

function renderPrometheusMetrics(metrics: PrometheusMetric[]): string {
    const lines: string[] = [];
    lines.push('# AMC FX Infrastructure Metrics - Phase 6');
    lines.push(`# Generated at ${new Date().toISOString()}`);
    lines.push('');

    for (const metric of metrics) {
        // HELP line
        lines.push(`# HELP ${metric.name} ${metric.help}`);

        // TYPE line
        lines.push(`# TYPE ${metric.name} ${metric.type}`);

        // Value line with optional labels
        if (metric.labels && Object.keys(metric.labels).length > 0) {
            const labelPairs = Object.entries(metric.labels)
                .map(([k, v]) => `${k}="${v}"`)
                .join(',');
            lines.push(`${metric.name}{${labelPairs}} ${metric.value}`);
        } else {
            lines.push(`${metric.name} ${metric.value}`);
        }

        lines.push('');
    }

    return lines.join('\n');
}

// ----------------------------------------------------------------------------
// Route Handler
// ----------------------------------------------------------------------------

export async function GET(request: Request): Promise<NextResponse> {
    const requestId = crypto.randomUUID();
    const startTime = Date.now();

    const url = new URL(request.url);
    const format = url.searchParams.get('format') ?? 'prometheus';

    try {
        const metrics = buildMetrics();

        log.debug('fx_metrics:rendered', {
            requestId,
            metricCount: metrics.length,
            format,
        });

        if (format === 'json') {
            return NextResponse.json(
                {
                    success: true,
                    data: metrics,
                    meta: {
                        requestId,
                        renderedAt: new Date().toISOString(),
                        durationMs: Date.now() - startTime,
                    },
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Cache-Control': 'public, max-age=30, must-revalidate',
                    },
                }
            );
        }

        // Default Prometheus format
        const prometheusOutput = renderPrometheusMetrics(metrics);

        return new NextResponse(prometheusOutput, {
            status: 200,
            headers: {
                'Content-Type': 'text/plain; version=0.0.4',
                'Cache-Control': 'public, max-age=30, must-revalidate',
                'X-Metrics-Count': String(metrics.length),
            },
        });
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        log.error('fx_metrics:render_failed', {
            requestId,
            error: msg,
            durationMs: Date.now() - startTime,
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to render metrics',
                details: msg,
            },
            {
                status: 500,
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );
    }
}

// ----------------------------------------------------------------------------
// Export config
// ----------------------------------------------------------------------------

export const dynamic = 'force-dynamic';
