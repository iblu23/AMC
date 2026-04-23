'use client';

import { pushMetric, getOrCreateObservabilityStore } from './store';

interface SpanRecord {
    id: string;
    name: string;
    parentSpanId?: string;
    startedAt: number;
}

const spanRegistry = new Map<string, SpanRecord>();

function randomHex(bytes: number): string {
    try {
        const arr = new Uint8Array(bytes);
        crypto.getRandomValues(arr);
        return Array.from(arr, (byte) => byte.toString(16).padStart(2, '0')).join('');
    } catch {
        const fallback = `${Math.random().toString(16).slice(2)}${Date.now().toString(16)}`;
        return fallback.padEnd(bytes * 2, '0').slice(0, bytes * 2);
    }
}

export function generateTraceId(): string {
    return randomHex(16);
}

export function generateSpanId(): string {
    return randomHex(8);
}

export function toTraceParent(traceId: string, spanId: string, sampled: boolean): string {
    const sampleFlag = sampled ? '01' : '00';
    return `00-${traceId}-${spanId}-${sampleFlag}`;
}

export function attachTraceIdToSentry(traceId: string): void {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    try {
        void import('@sentry/nextjs').then((Sentry) => {
            try {
                Sentry.setTag('trace_id', traceId);
                Sentry.getCurrentScope().setTag('trace_id', traceId);
            } catch {
                // Never throw from observability integration.
            }
        });
    } catch {
        // Never throw from observability integration.
    }
}

export function propagateOpenTelemetryContext(
    traceId: string,
    spanId: string,
    sampled: boolean
): {
    traceparent: string;
} {
    const traceparent = toTraceParent(traceId, spanId, sampled);

    try {
        if (typeof window !== 'undefined') {
            (window as Window & { __OBS_TRACEPARENT__?: string }).__OBS_TRACEPARENT__ = traceparent;
        }
    } catch {
        // Ignore storage failures.
    }

    return { traceparent };
}

export function getTraceContextHeaders(): Record<string, string> {
    const store = getOrCreateObservabilityStore();
    const session = store.getState().session;
    if (!session) return {};

    const activeSpan = store.getState().activeSpanStack.at(-1) ?? generateSpanId();
    return {
        traceparent: toTraceParent(session.trace_id, activeSpan, session.sampled),
        'x-trace-id': session.trace_id,
    };
}

export function startSpan(name: string): string {
    const store = getOrCreateObservabilityStore();
    const state = store.getState();
    const parentSpanId = state.activeSpanStack[state.activeSpanStack.length - 1];
    const spanId = generateSpanId();

    spanRegistry.set(spanId, {
        id: spanId,
        name,
        parentSpanId,
        startedAt: performance.now(),
    });

    store.pushSpan(spanId);

    pushMetric('trace', {
        name,
        span_id: spanId,
        parent_span_id: parentSpanId,
        start_time: Date.now(),
        provider: 'internal',
        status: 'ok',
    });

    return spanId;
}

export function endSpan(): void {
    const store = getOrCreateObservabilityStore();
    const spanId = store.popSpan();
    if (!spanId) return;

    const span = spanRegistry.get(spanId);
    if (!span) return;

    const durationMs = Math.max(0, performance.now() - span.startedAt);

    pushMetric('trace', {
        name: span.name,
        span_id: span.id,
        parent_span_id: span.parentSpanId,
        start_time: Date.now() - durationMs,
        end_time: Date.now(),
        duration_ms: Number(durationMs.toFixed(2)),
        provider: 'internal',
        status: 'ok',
    });

    spanRegistry.delete(spanId);
}
