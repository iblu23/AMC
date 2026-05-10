/**
 * Security Event Aggregator
 *
 * In-memory sliding-window aggregation for rate-limit (429) and WAF block
 * events. Provides real-time metrics for the admin security dashboard and
 * structured log emission for external aggregation (log queries).
 *
 * Because Vercel serverless functions are ephemeral, in-memory counters reset
 * on cold starts. The *primary* observability path is the structured log
 * output — the in-memory store is a best-effort supplement for the dashboard.
 */

import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RateLimitEvent {
    kind: 'rate_limit';
    ipHashed: string;
    endpoint: string;
    endpointCategory: string;
    method: string;
    tier: string;
    authState: 'anonymous' | 'authenticated';
    browserFamily: string;
    remainingTokens: number;
    retryAfterSeconds: number;
    source: string;
    layer: 'middleware' | 'waf';
    geoCountry: string;
    timestamp: number;
}

export interface WafBlockEvent {
    kind: 'waf_block';
    ipHashed: string;
    anomalyScore: number;
    triggeredRules: string[];
    action: string;
    reason: string;
    endpoint: string;
    method: string;
    geoCountry: string;
    timestamp: number;
}

export type SecurityEvent = RateLimitEvent | WafBlockEvent;

export interface HourlyBucket {
    /** ISO hour string, e.g. "2026-03-26T14" */
    hourKey: string;
    rateLimitCount: number;
    wafBlockCount: number;
    uniqueIps: Set<string>;
    /** ip → count */
    ipCounts: Map<string, number>;
    /** country → count */
    geoCounts: Map<string, number>;
    /** endpoint → count */
    endpointCounts: Map<string, number>;
}

export interface SecurityMetricsSnapshot {
    currentHour: {
        hourKey: string;
        rateLimitCount: number;
        wafBlockCount: number;
        uniqueBlockedIps: number;
        topBlockedIps: Array<{ ip: string; count: number }>;
        geoDistribution: Array<{ country: string; count: number }>;
        topBlockedEndpoints: Array<{ endpoint: string; count: number }>;
    };
    previousHour: {
        hourKey: string;
        rateLimitCount: number;
        wafBlockCount: number;
        uniqueBlockedIps: number;
    } | null;
    alertLevel: 'normal' | 'warning' | 'alert';
    alerts: string[];
}

export interface WeeklyReportData {
    periodStart: string;
    periodEnd: string;
    totalRateLimitBlocks: number;
    totalWafBlocks: number;
    topBlockedEndpoints: Array<{ endpoint: string; count: number }>;
    geoDistribution: Array<{ country: string; count: number }>;
    topBlockedIps: Array<{ ip: string; count: number }>;
    hourlyTrend: Array<{
        hourKey: string;
        rateLimitCount: number;
        wafBlockCount: number;
    }>;
}

// ---------------------------------------------------------------------------
// Alert thresholds (from spec)
// ---------------------------------------------------------------------------

const ALERT_THRESHOLDS = {
    rateLimitWarning: 200,
    rateLimitAlert: 500,
    wafBlockWarning: 200,
    wafBlockAlert: 500,
    uniqueIpWarning: 50,
    uniqueIpAlert: 100,
} as const;

// ---------------------------------------------------------------------------
// Global singleton store
// ---------------------------------------------------------------------------

const globalStore = globalThis as unknown as {
    __amcSecurityBuckets?: Map<string, HourlyBucket>;
    __amcSecurityTotalRequests?: { current: number; hourKey: string };
};

const buckets: Map<string, HourlyBucket> =
    globalStore.__amcSecurityBuckets ?? new Map<string, HourlyBucket>();
globalStore.__amcSecurityBuckets = buckets;

if (!globalStore.__amcSecurityTotalRequests) {
    globalStore.__amcSecurityTotalRequests = { current: 0, hourKey: '' };
}
const totalRequestsTracker = globalStore.__amcSecurityTotalRequests;

const MAX_BUCKETS = 168; // 7 days of hourly buckets

// ---------------------------------------------------------------------------
// IP hashing (GDPR-safe — never store raw IPs)
// ---------------------------------------------------------------------------

/**
 * Hash a raw IP address into a truncated, non-reversible identifier.
 * Uses the same algorithm as the rate-limiter for consistency.
 */
export function hashClientIp(ip: string): string {
    let hash = 0;
    for (let i = 0; i < ip.length; i++) {
        hash = ((hash << 5) - hash + ip.charCodeAt(i)) | 0;
    }
    return `ip:${(hash >>> 0).toString(36)}`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getHourKey(timestamp: number): string {
    const d = new Date(timestamp);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}`;
}

function getOrCreateBucket(hourKey: string): HourlyBucket {
    let bucket = buckets.get(hourKey);
    if (!bucket) {
        bucket = {
            hourKey,
            rateLimitCount: 0,
            wafBlockCount: 0,
            uniqueIps: new Set(),
            ipCounts: new Map(),
            geoCounts: new Map(),
            endpointCounts: new Map(),
        };
        buckets.set(hourKey, bucket);
        pruneOldBuckets();
    }
    return bucket;
}

function pruneOldBuckets(): void {
    if (buckets.size <= MAX_BUCKETS) return;
    const sortedKeys = Array.from(buckets.keys()).sort();
    const toRemove = sortedKeys.slice(0, sortedKeys.length - MAX_BUCKETS);
    for (const key of toRemove) {
        buckets.delete(key);
    }
}

function incrementMap(map: Map<string, number>, key: string): void {
    map.set(key, (map.get(key) ?? 0) + 1);
}

function topN(map: Map<string, number>, n: number): Array<{ key: string; count: number }> {
    return Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([key, count]) => ({ key, count }));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Record a request for total-request tracking (needed for 429-rate %).
 * Call this from middleware for every API request.
 */
export function recordApiRequest(): void {
    const hourKey = getHourKey(Date.now());
    if (totalRequestsTracker.hourKey !== hourKey) {
        totalRequestsTracker.hourKey = hourKey;
        totalRequestsTracker.current = 0;
    }
    totalRequestsTracker.current++;
}

/**
 * Emit a rate-limit (429) event.
 */
export function emitRateLimitSecurityEvent(
    event: Omit<RateLimitEvent, 'kind' | 'timestamp'>
): void {
    const timestamp = Date.now();
    const hourKey = getHourKey(timestamp);
    const bucket = getOrCreateBucket(hourKey);

    bucket.rateLimitCount++;
    bucket.uniqueIps.add(event.ipHashed);
    incrementMap(bucket.ipCounts, event.ipHashed);
    incrementMap(bucket.geoCounts, event.geoCountry || 'unknown');
    incrementMap(bucket.endpointCounts, event.endpoint);

    // Structured log for external aggregation
    log.warn('security_event:rate_limit', {
        route: 'security/aggregator',
        eventKind: 'rate_limit',
        layer: event.layer,
        ipHashed: event.ipHashed,
        endpoint: event.endpoint,
        endpointCategory: event.endpointCategory,
        method: event.method,
        tier: event.tier,
        authState: event.authState,
        browserFamily: event.browserFamily,
        remainingTokens: event.remainingTokens,
        retryAfterSeconds: event.retryAfterSeconds,
        source: event.source,
        geoCountry: event.geoCountry || 'unknown',
    });

    checkAndEmitAlerts(bucket);
}

/**
 * Emit a WAF block/challenge event.
 */
export function emitWafBlockSecurityEvent(event: Omit<WafBlockEvent, 'kind' | 'timestamp'>): void {
    const timestamp = Date.now();
    const hourKey = getHourKey(timestamp);
    const bucket = getOrCreateBucket(hourKey);

    bucket.wafBlockCount++;
    bucket.uniqueIps.add(event.ipHashed);
    incrementMap(bucket.ipCounts, event.ipHashed);
    incrementMap(bucket.geoCounts, event.geoCountry || 'unknown');
    incrementMap(bucket.endpointCounts, event.endpoint);

    // Structured log for external aggregation
    log.warn('security_event:waf_block', {
        route: 'security/aggregator',
        eventKind: 'waf_block',
        ipHashed: event.ipHashed,
        anomalyScore: event.anomalyScore,
        triggeredRules: event.triggeredRules,
        action: event.action,
        reason: event.reason,
        endpoint: event.endpoint,
        method: event.method,
        geoCountry: event.geoCountry || 'unknown',
    });

    checkAndEmitAlerts(bucket);
}

function checkAndEmitAlerts(bucket: HourlyBucket): void {
    const totalBlocks = bucket.rateLimitCount + bucket.wafBlockCount;
    const uniqueIps = bucket.uniqueIps.size;

    if (
        totalBlocks === ALERT_THRESHOLDS.wafBlockAlert ||
        uniqueIps === ALERT_THRESHOLDS.uniqueIpAlert
    ) {
        log.error('security_alert:threshold_exceeded', {
            route: 'security/aggregator',
            hourKey: bucket.hourKey,
            rateLimitCount: bucket.rateLimitCount,
            wafBlockCount: bucket.wafBlockCount,
            uniqueBlockedIps: uniqueIps,
            alertLevel: 'alert',
            topIps: topN(bucket.ipCounts, 5)
                .map((e) => `${e.key}:${e.count}`)
                .join(','),
            topCountries: topN(bucket.geoCounts, 5)
                .map((e) => `${e.key}:${e.count}`)
                .join(','),
        });
    } else if (
        totalBlocks === ALERT_THRESHOLDS.wafBlockWarning ||
        uniqueIps === ALERT_THRESHOLDS.uniqueIpWarning
    ) {
        log.warn('security_alert:threshold_warning', {
            route: 'security/aggregator',
            hourKey: bucket.hourKey,
            rateLimitCount: bucket.rateLimitCount,
            wafBlockCount: bucket.wafBlockCount,
            uniqueBlockedIps: uniqueIps,
            alertLevel: 'warning',
        });
    }
}

/**
 * Get current metrics snapshot for the admin dashboard.
 */
export function getSecurityMetrics(): SecurityMetricsSnapshot {
    const now = Date.now();
    const currentHourKey = getHourKey(now);
    const previousHourKey = getHourKey(now - 3_600_000);

    const currentBucket = buckets.get(currentHourKey);
    const previousBucket = buckets.get(previousHourKey);

    const rateLimitCount = currentBucket?.rateLimitCount ?? 0;
    const wafBlockCount = currentBucket?.wafBlockCount ?? 0;
    const uniqueIps = currentBucket?.uniqueIps.size ?? 0;

    const alerts: string[] = [];
    let alertLevel: 'normal' | 'warning' | 'alert' = 'normal';

    if (
        wafBlockCount >= ALERT_THRESHOLDS.wafBlockAlert ||
        rateLimitCount >= ALERT_THRESHOLDS.rateLimitAlert
    ) {
        alertLevel = 'alert';
        alerts.push(
            `High block rate: ${rateLimitCount} rate-limits, ${wafBlockCount} WAF blocks this hour`
        );
    } else if (
        wafBlockCount >= ALERT_THRESHOLDS.wafBlockWarning ||
        rateLimitCount >= ALERT_THRESHOLDS.rateLimitWarning
    ) {
        alertLevel = 'warning';
        alerts.push(
            `Elevated block rate: ${rateLimitCount} rate-limits, ${wafBlockCount} WAF blocks this hour`
        );
    }

    if (uniqueIps >= ALERT_THRESHOLDS.uniqueIpAlert) {
        alertLevel = 'alert';
        alerts.push(`High unique blocked IPs: ${uniqueIps} this hour`);
    } else if (uniqueIps >= ALERT_THRESHOLDS.uniqueIpWarning) {
        if (alertLevel !== 'alert') alertLevel = 'warning';
        alerts.push(`Elevated unique blocked IPs: ${uniqueIps} this hour`);
    }

    return {
        currentHour: {
            hourKey: currentHourKey,
            rateLimitCount,
            wafBlockCount,
            uniqueBlockedIps: uniqueIps,
            topBlockedIps: topN(currentBucket?.ipCounts ?? new Map(), 10).map(({ key, count }) => ({
                ip: key,
                count,
            })),
            geoDistribution: topN(currentBucket?.geoCounts ?? new Map(), 20).map(
                ({ key, count }) => ({ country: key, count })
            ),
            topBlockedEndpoints: topN(currentBucket?.endpointCounts ?? new Map(), 10).map(
                ({ key, count }) => ({ endpoint: key, count })
            ),
        },
        previousHour: previousBucket
            ? {
                  hourKey: previousHourKey,
                  rateLimitCount: previousBucket.rateLimitCount,
                  wafBlockCount: previousBucket.wafBlockCount,
                  uniqueBlockedIps: previousBucket.uniqueIps.size,
              }
            : null,
        alertLevel,
        alerts,
    };
}

/**
 * Generate a weekly report from the last 168 hourly buckets.
 */
export function getWeeklyReport(): WeeklyReportData {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 3_600_000;
    const weekAgoHourKey = getHourKey(weekAgo);
    const currentHourKey = getHourKey(now);

    let totalRateLimitBlocks = 0;
    let totalWafBlocks = 0;
    const aggIpCounts = new Map<string, number>();
    const aggGeoCounts = new Map<string, number>();
    const aggEndpointCounts = new Map<string, number>();
    const hourlyTrend: Array<{
        hourKey: string;
        rateLimitCount: number;
        wafBlockCount: number;
    }> = [];

    for (const [hourKey, bucket] of buckets.entries()) {
        if (hourKey < weekAgoHourKey) continue;

        totalRateLimitBlocks += bucket.rateLimitCount;
        totalWafBlocks += bucket.wafBlockCount;

        for (const [ip, count] of bucket.ipCounts) {
            aggIpCounts.set(ip, (aggIpCounts.get(ip) ?? 0) + count);
        }
        for (const [country, count] of bucket.geoCounts) {
            aggGeoCounts.set(country, (aggGeoCounts.get(country) ?? 0) + count);
        }
        for (const [endpoint, count] of bucket.endpointCounts) {
            aggEndpointCounts.set(endpoint, (aggEndpointCounts.get(endpoint) ?? 0) + count);
        }

        hourlyTrend.push({
            hourKey,
            rateLimitCount: bucket.rateLimitCount,
            wafBlockCount: bucket.wafBlockCount,
        });
    }

    hourlyTrend.sort((a, b) => a.hourKey.localeCompare(b.hourKey));

    return {
        periodStart: weekAgoHourKey,
        periodEnd: currentHourKey,
        totalRateLimitBlocks,
        totalWafBlocks,
        topBlockedEndpoints: topN(aggEndpointCounts, 10).map(({ key, count }) => ({
            endpoint: key,
            count,
        })),
        geoDistribution: topN(aggGeoCounts, 20).map(({ key, count }) => ({
            country: key,
            count,
        })),
        topBlockedIps: topN(aggIpCounts, 10).map(({ key, count }) => ({
            ip: key,
            count,
        })),
        hourlyTrend,
    };
}
