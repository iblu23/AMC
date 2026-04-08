'use client';

import { getOrCreateObservabilityStore, pushMetric, type ObservabilityStore } from './store';
import type { ObservabilitySession } from './schema';
import {
    attachTraceIdToSentry,
    endSpan,
    generateSpanId,
    generateTraceId,
    propagateOpenTelemetryContext,
    startSpan,
} from './tracing';

let initialized = false;

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
    if (value == null) return defaultValue;
    const normalized = value.trim().toLowerCase();
    return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

function parseSampleRate(value: string | undefined, fallback = 0.1): number {
    if (!value) return fallback;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(1, Math.max(0, parsed));
}

function hashTrace(traceId: string): number {
    let hash = 0;
    for (let i = 0; i < traceId.length; i += 1) {
        hash = (hash * 31 + traceId.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function shouldSample(traceId: string, sampleRate: number): boolean {
    if (sampleRate <= 0) return false;
    if (sampleRate >= 1) return true;
    const ratio = hashTrace(traceId) / 0xffffffff;
    return ratio <= sampleRate;
}

function makeSession(sampleRate: number): ObservabilitySession {
    const traceId = generateTraceId();
    const sampled = shouldSample(traceId, sampleRate);
    const route = typeof window !== 'undefined' ? window.location.pathname || '/' : '/';

    return {
        id: `${Date.now().toString(36)}-${generateSpanId()}`,
        trace_id: traceId,
        route,
        started_at: Date.now(),
        sampled,
    };
}

function patchHistory(store: ObservabilityStore): void {
    if (typeof window === 'undefined') return;

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    const updateRoute = (): void => {
        try {
            store.setRoute(window.location.pathname || '/');
        } catch {
            // Ignore route updates that fail.
        }
    };

    window.history.pushState = function pushState(...args) {
        const result = originalPushState.apply(this, args);
        queueMicrotask(updateRoute);
        return result;
    };

    window.history.replaceState = function replaceState(...args) {
        const result = originalReplaceState.apply(this, args);
        queueMicrotask(updateRoute);
        return result;
    };

    window.addEventListener('popstate', updateRoute, { passive: true });
}

export function initializeObservability(): void {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;

    try {
        const enabled = parseBoolean(process.env.NEXT_PUBLIC_OBS_ENABLED, false);
        const sampleRate = parseSampleRate(process.env.NEXT_PUBLIC_OBS_SAMPLE_RATE, 0.1);

        const store = getOrCreateObservabilityStore();
        store.setEnabled(enabled);
        store.setSampleRate(sampleRate);

        if (!enabled) return;

        const session = makeSession(sampleRate);
        store.setSession(session);
        store.setRoute(session.route);

        attachTraceIdToSentry(session.trace_id);

        const bootstrapSpanId = generateSpanId();
        propagateOpenTelemetryContext(session.trace_id, bootstrapSpanId, session.sampled);

        patchHistory(store);

        queueMicrotask(() => {
            pushMetric('trace', {
                name: 'obs.session.init',
                span_id: bootstrapSpanId,
                start_time: session.started_at,
                end_time: Date.now(),
                duration_ms: 0,
                status: 'ok',
                provider: 'opentelemetry',
                attributes: {
                    sampled: session.sampled,
                    sample_rate: sampleRate,
                },
            });
        });
    } catch {
        // Hard fail-safety: observability must never crash the app.
    }
}

export { pushMetric, startSpan, endSpan };
