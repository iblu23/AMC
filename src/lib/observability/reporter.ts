/**
 * Unified Telemetry Reporter
 *
 * Client-side event reporter that posts to the unified telemetry ingest endpoint.
 * Uses navigator.sendBeacon for robustness, falls back to fetch with keepalive.
 */

import { getTraceContext } from './trace-context';

export type CacheStatus = 'hit' | 'miss' | 'stale' | 'unknown';
export type HydrationPhase = 'server' | 'selective' | 'complete';
export type TransitionType = 'route' | 'tab' | 'modal' | 'navigation' | 'unknown';
export type PrefetchMode = 'constrained' | 'standard' | 'aggressive' | 'none';

export interface PerformanceExperienceFields {
    cacheStatus: CacheStatus;
    hydrationPhase: HydrationPhase;
    transitionType: TransitionType;
    transitionMs: number | null;
    prefetchMode: PrefetchMode;
}

export interface UnifiedEvent {
    schemaVersion: '1.0.0';
    eventType: string;
    trace: {
        traceId: string;
        spanId?: string;
        parentSpanId?: string;
        navigationId?: string;
        sessionId: string;
        sampled?: boolean;
    };
    context: {
        routeName: string;
        routePath: string;
        deviceType: 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown';
        /** Safari / Firefox / Chrome / edge / other — capacity observability only */
        browserFamily?: string;
        connectionType: string;
        navigationType?: 'hard' | 'soft' | 'back_forward' | 'prerender' | 'unknown';
        locale?: string;
        environment: 'development' | 'test' | 'staging' | 'production';
        masked?: boolean;
    };
    measurements: Record<string, number | string | boolean | null>;
    tags?: Record<string, string | number | boolean | null>;
    timestampUnixMs: number;
}

const ENDPOINT = '/api/telemetry/ingest';
const MAX_PAYLOAD_SIZE = 8192;
const QUEUE_FLUSH_INTERVAL_MS = 5000;

// eslint-disable-next-line prefer-const
let eventQueue: UnifiedEvent[] = [];
let flushTimer: NodeJS.Timeout | null = null;

function defaultHydrationPhase(): HydrationPhase {
    if (typeof document === 'undefined') {
        return 'server';
    }

    if (document.readyState === 'complete') {
        return 'complete';
    }

    return 'selective';
}

function normalizePerformanceExperience(
    value?: Partial<PerformanceExperienceFields>
): PerformanceExperienceFields {
    return {
        cacheStatus: value?.cacheStatus ?? 'unknown',
        hydrationPhase: value?.hydrationPhase ?? defaultHydrationPhase(),
        transitionType: value?.transitionType ?? 'unknown',
        transitionMs:
            typeof value?.transitionMs === 'number' && Number.isFinite(value.transitionMs)
                ? Math.max(0, value.transitionMs)
                : null,
        prefetchMode: value?.prefetchMode ?? 'none',
    };
}

/**
 * Determine device type from viewport width and user agent.
 */
function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown' {
    if (typeof window === 'undefined') return 'unknown';

    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('bot') || ua.includes('crawler') || ua.includes('spider')) {
        return 'bot';
    }

    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
}

/** Coarse browser bucket for capacity/RUM segmentation (no fingerprinting). */
function detectBrowserFamily(): string {
    if (typeof navigator === 'undefined') return 'unknown';

    const ua = navigator.userAgent;
    if (/\bEdg\//i.test(ua)) return 'edge';
    if (/\bFirefox\//i.test(ua)) return 'firefox';
    if (/\bCriOS\//i.test(ua)) return 'chrome';
    if (/\bChrome\//i.test(ua)) return 'chrome';
    if (/\bSafari\//i.test(ua) && !/\bChrome\//i.test(ua)) return 'safari';
    return 'other';
}

/**
 * Derive route name from pathname (locale-neutral, lowercase).
 */
function deriveRouteName(pathname: string): string {
    if (typeof window === 'undefined') return 'unknown';

    const path = pathname || window.location.pathname;
    const normalized = path
        .replace(/^\/([a-z]{2}|[a-z]{2}-[a-z]{2})\//, '/')
        .split('?')[0]
        .toLowerCase();

    if (normalized === '/' || normalized === '') return 'homepage';
    return normalized.slice(1).split('/')[0] || 'root';
}

/**
 * Build the standard client context for all events.
 */
function buildClientContext(pathname?: string): UnifiedEvent['context'] {
    if (typeof window === 'undefined') {
        return {
            routeName: 'ssr',
            routePath: '/',
            deviceType: 'unknown',
            browserFamily: 'unknown',
            connectionType: 'unknown',
            environment: (process.env.NODE_ENV || 'development') as
                | 'development'
                | 'test'
                | 'staging'
                | 'production',
        };
    }

    const nav = navigator as Navigator & { connection?: { effectiveType?: string } };
    const conn = nav.connection ?? {};
    const locale = (document.documentElement.lang || navigator.language || 'en').slice(0, 5);
    const path = pathname || window.location.pathname;

    const isSensitiveRoute = /\/(admin|auth|patient|consultation|checkout)/.test(path);

    const navType =
        (
            window.performance?.getEntriesByType('navigation')[0] as
                | PerformanceNavigationTiming
                | undefined
        )?.type ?? 'unknown';

    return {
        routeName: deriveRouteName(path),
        routePath: isSensitiveRoute ? path.split('?')[0] : path.split('?')[0],
        deviceType: detectDeviceType(),
        browserFamily: detectBrowserFamily(),
        connectionType: conn.effectiveType || 'unknown',
        navigationType: navType as 'hard' | 'soft' | 'back_forward' | 'prerender' | 'unknown',
        locale,
        environment: (process.env.NODE_ENV || 'development') as
            | 'development'
            | 'test'
            | 'staging'
            | 'production',
        masked: isSensitiveRoute,
    };
}

/**
 * Queue an event for batched delivery.
 */
function enqueueEvent(event: UnifiedEvent): void {
    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') {
        return;
    }

    eventQueue.push(event);

    // Flush if queue is large or timer is not set
    if (eventQueue.length > 50) {
        flushQueue();
    } else if (!flushTimer) {
        flushTimer = setTimeout(() => flushQueue(), QUEUE_FLUSH_INTERVAL_MS);
    }
}

/**
 * Send queued events to the ingest endpoint.
 */
export function flushQueue(): void {
    if (eventQueue.length === 0 || typeof window === 'undefined') {
        return;
    }

    const batch = eventQueue.splice(0, eventQueue.length);
    const payload = JSON.stringify({ events: batch });

    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }

    // Use sendBeacon if available (most reliable for unload-safe delivery)
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        if (blob.size <= MAX_PAYLOAD_SIZE * 2) {
            navigator.sendBeacon(ENDPOINT, blob);
            return;
        }
    }

    // Fallback to fetch with keepalive
    void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
    }).catch(() => {
        // Silent failure — observability should not break the app
    });
}

/**
 * Report a unified telemetry event.
 */
export function reportEvent(
    eventType: string,
    measurements: Record<string, number | string | boolean | null>,
    options?: {
        pathname?: string;
        tags?: Record<string, string | number | boolean | null>;
        performanceExperience?: Partial<PerformanceExperienceFields>;
    }
): void {
    if (typeof window === 'undefined') {
        return;
    }

    const performanceExperience = normalizePerformanceExperience(options?.performanceExperience);

    const trace = getTraceContext();
    const event: UnifiedEvent = {
        schemaVersion: '1.0.0',
        eventType,
        trace,
        context: buildClientContext(options?.pathname),
        measurements: {
            ...performanceExperience,
            ...measurements,
        },
        tags: options?.tags,
        timestampUnixMs: Date.now(),
    };

    enqueueEvent(event);
}

/**
 * Convenience: report a Web Vital.
 */
export function reportWebVital(
    name: 'LCP' | 'INP' | 'CLS' | 'TTFB' | 'FCP',
    value: number,
    rating: 'good' | 'needs-improvement' | 'poor'
): void {
    reportEvent('web_vital', {
        metricName: name,
        metricValue: value,
        unit: ['CLS'].includes(name) ? 'score' : 'ms',
        rating,
    });
}

/**
 * Convenience: report a React commit.
 */
export function reportReactCommit(
    componentName: string,
    phase: 'mount' | 'update',
    actualDuration: number,
    baseDuration: number,
    startTime: number,
    commitTime: number,
    causeTags?: string[]
): void {
    reportEvent('react_commit', {
        componentName,
        phase,
        actualDurationMs: actualDuration,
        baseDurationMs: baseDuration,
        startTimeMs: startTime,
        commitTimeMs: commitTime,
        causeTags: causeTags?.join(',') || '',
    });
}

/**
 * Convenience: report a GPU window.
 */
export function reportGpuWindow(
    sceneId: string,
    fpsAvg: number,
    frameTimeP95Ms: number,
    drawCallsAvg: number,
    qualityMode: string
): void {
    reportEvent('gpu_frame', {
        sceneId,
        fpsAvg,
        frameTimeP95Ms,
        drawCallsAvg,
        qualityMode,
    });
}

/**
 * Convenience: report a session score.
 */
export function reportSessionScore(
    score: number,
    fpsScore: number,
    inpScore: number,
    stabilityScore: number,
    sessionDurationS: number
): void {
    reportEvent('session_score', {
        score,
        fpsScore,
        inpScore,
        stabilityScore,
        sessionDurationS,
    });
}

/**
 * Convenience: report route/tab/modal transition timing.
 */
export function reportNavigationTransition(
    transitionType: TransitionType,
    transitionMs: number,
    performanceExperience?: Partial<PerformanceExperienceFields>
): void {
    reportEvent(
        'navigation_transition',
        {
            transitionType,
            transitionMs: Math.max(0, transitionMs),
        },
        {
            performanceExperience: {
                ...performanceExperience,
                transitionType,
                transitionMs,
            },
        }
    );
}

/**
 * Type exports for convenience in external code.
 */
export type WebVitalRating = 'good' | 'needs-improvement' | 'poor';
export type UnifiedEventType =
    | 'web_vital'
    | 'react_commit'
    | 'gpu_frame'
    | 'session_score'
    | 'navigation_transition'
    | 'long_task'
    | 'backend_span'
    | string; // Allows custom event types

// Flush on page hide to support restrictive Permissions-Policy headers.
if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => flushQueue());
}
