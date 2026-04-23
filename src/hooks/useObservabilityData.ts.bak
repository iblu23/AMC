'use client';

import { useEffect, useMemo, useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import type { Event } from '@/lib/observability/correlation';
import { normalizeBaseline, type BaselineFile } from '@/lib/observability/performanceBudgetLogic';
import { getOrCreateObservabilityStore } from '../../lib/observability/store';

interface ObsMetricContext {
    trace_id?: string;
    route?: string;
    timestamp: number;
}

interface ObsMetric<TPayload = Record<string, unknown>> {
    type: 'web_vitals' | 'react_performance' | 'trace' | 'gpu' | 'asset';
    context: ObsMetricContext;
    payload: TPayload;
}

interface ObsStoreState {
    metrics: ObsMetric[];
    vitals: ObsMetric[];
    react: ObsMetric[];
    traces: ObsMetric[];
    gpu: ObsMetric[];
}

function readTransitionMs(attributes: Record<string, string | number | boolean | null>): number {
    const raw = attributes.transitionMs ?? attributes.transition_ms;
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
}

function parseTraceIdFromTraceparent(header: string | undefined): string | undefined {
    if (!header) return undefined;
    const parts = header.split('-');
    if (parts.length < 4) return undefined;
    return parts[1] || undefined;
}

function inferTraceByProximity(events: Event[]): Event[] {
    const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
    const withTrace = sorted.filter((event) => Boolean(event.trace_id));

    return sorted.map((event) => {
        if (event.trace_id) return event;

        let bestTraceId: string | undefined;
        let bestDistance = Number.POSITIVE_INFINITY;

        withTrace.forEach((candidate) => {
            if (!candidate.trace_id) return;
            if (event.route && candidate.route && event.route !== candidate.route) return;
            const distance = Math.abs(candidate.timestamp - event.timestamp);
            if (distance <= 50 && distance < bestDistance) {
                bestDistance = distance;
                bestTraceId = candidate.trace_id;
            }
        });

        return bestTraceId ? { ...event, trace_id: bestTraceId } : event;
    });
}

function normalizeStoreMetrics(state: ObsStoreState, baseline: BaselineFile): Event[] {
    const events: Event[] = [];

    state.vitals.forEach((metric, index) => {
        const payload = metric.payload as { name?: string; value?: number };
        const vitalName = String(payload.name || 'unknown');
        const vitalValue = Number(payload.value ?? 0);
        const baselineP75 =
            vitalName === 'LCP'
                ? baseline.LCP.p75
                : vitalName === 'INP'
                  ? baseline.INP.p75
                  : vitalName === 'CLS'
                    ? baseline.CLS.p75
                    : 0;

        events.push({
            id: `vitals-${index}-${metric.context.timestamp}`,
            trace_id: metric.context.trace_id,
            route: metric.context.route,
            timestamp: metric.context.timestamp,
            type: 'vitals',
            name: vitalName,
            duration: vitalName === 'CLS' ? undefined : vitalValue,
            metadata: {
                value: vitalValue,
                regression: baselineP75 > 0 ? vitalValue > baselineP75 : false,
                baselineP75,
            },
        });
    });

    state.react.forEach((metric, index) => {
        const payload = metric.payload as {
            component?: string;
            actual_duration_ms?: number;
            render_reason?: string;
            props_diff_summary?: string;
        };

        events.push({
            id: `react-${index}-${metric.context.timestamp}`,
            trace_id: metric.context.trace_id,
            route: metric.context.route,
            timestamp: metric.context.timestamp,
            type: 'react',
            name: String(payload.component || 'unknown-component'),
            duration: Number(payload.actual_duration_ms ?? 0),
            metadata: {
                reason: payload.render_reason,
                propsDiff: payload.props_diff_summary,
            },
        });
    });

    state.traces.forEach((metric, index) => {
        const payload = metric.payload as {
            name?: string;
            span_id?: string;
            parent_span_id?: string;
            duration_ms?: number;
            status?: string;
            provider?: string;
            attributes?: Record<string, string | number | boolean | null>;
        };

        const attributes = payload.attributes || {};
        const spanName = String(payload.name || 'span');
        const lower = spanName.toLowerCase();
        const spanKind =
            lower.includes('/api/') || lower.includes('http') || lower.includes('fetch')
                ? 'api'
                : lower.includes('db') || lower.includes('sql') || lower.includes('query')
                  ? 'db'
                  : 'app';

        events.push({
            id: `span-${index}-${payload.span_id || metric.context.timestamp}`,
            trace_id: metric.context.trace_id,
            span_id: payload.span_id,
            route: metric.context.route,
            timestamp: metric.context.timestamp,
            type: 'span',
            name: spanName,
            duration: Number(payload.duration_ms ?? 0),
            metadata: {
                status: payload.status || 'ok',
                provider: payload.provider || 'internal',
                span_kind: spanKind,
                cacheStatus:
                    typeof attributes.cacheStatus === 'string'
                        ? attributes.cacheStatus
                        : attributes.cache_status,
                hydrationPhase:
                    typeof attributes.hydrationPhase === 'string'
                        ? attributes.hydrationPhase
                        : attributes.hydration_phase,
                transitionType:
                    typeof attributes.transitionType === 'string'
                        ? attributes.transitionType
                        : attributes.transition_type,
                transitionMs: readTransitionMs(attributes),
                prefetchMode:
                    typeof attributes.prefetchMode === 'string'
                        ? attributes.prefetchMode
                        : attributes.prefetch_mode,
                ...attributes,
            },
        });
    });

    state.gpu.forEach((metric, index) => {
        const payload = metric.payload as {
            fps?: number;
            frame_time_ms?: number;
            draw_calls?: number;
            memory_mb?: number;
            scene_identifier?: string;
            object_count?: number;
        };

        events.push({
            id: `gpu-${index}-${metric.context.timestamp}`,
            trace_id: metric.context.trace_id,
            route: metric.context.route,
            timestamp: metric.context.timestamp,
            type: 'gpu',
            name: 'GPU',
            duration: Number(payload.frame_time_ms ?? 0),
            metadata: {
                fps: Number(payload.fps ?? 0),
                drawCalls: Number(payload.draw_calls ?? 0),
                memoryMb: Number(payload.memory_mb ?? 0),
                scene: payload.scene_identifier || 'unknown-scene',
                objectCount: Number(payload.object_count ?? 0),
            },
        });
    });

    state.metrics.forEach((metric, index) => {
        if (metric.type !== 'asset') {
            return;
        }

        const payload = metric.payload as {
            name?: string;
            asset_type?: string;
            duration_ms?: number;
            cache_status?: 'hit' | 'miss' | 'stale' | 'unknown';
        };

        events.push({
            id: `asset-${index}-${metric.context.timestamp}`,
            trace_id: metric.context.trace_id,
            route: metric.context.route,
            timestamp: metric.context.timestamp,
            type: 'asset',
            name: String(payload.name || payload.asset_type || 'asset'),
            duration: Number(payload.duration_ms ?? 0),
            metadata: {
                assetType: payload.asset_type || 'other',
                cacheStatus: payload.cache_status || 'unknown',
            },
        });
    });

    return inferTraceByProximity(events);
}

function getTraceHints(): Event[] {
    const sentryEvent: Event[] = [];

    try {
        const traceData = (Sentry.getTraceData?.() || {}) as Record<string, string>;
        const sentryTrace = traceData['sentry-trace'];
        if (sentryTrace) {
            const traceId = sentryTrace.split('-')[0];
            sentryEvent.push({
                id: `sentry-${Date.now()}`,
                trace_id: traceId,
                timestamp: Date.now(),
                type: 'span',
                name: 'Sentry Transaction',
                duration: 0,
                metadata: {
                    provider: 'sentry',
                    status: 'ok',
                    span_kind: 'app',
                },
            });
        }
    } catch {
        // Ignore Sentry trace read issues.
    }

    try {
        const traceparent =
            (window as Window & { __OBS_TRACEPARENT__?: string }).__OBS_TRACEPARENT__ || '';
        const traceId = parseTraceIdFromTraceparent(traceparent);
        if (traceId) {
            sentryEvent.push({
                id: `otel-${Date.now()}`,
                trace_id: traceId,
                timestamp: Date.now(),
                type: 'span',
                name: 'OpenTelemetry Context',
                duration: 0,
                metadata: {
                    provider: 'opentelemetry',
                    status: 'ok',
                    span_kind: 'app',
                },
            });
        }
    } catch {
        // Ignore OTel hint issues.
    }

    return sentryEvent;
}

export function useObservabilityData() {
    const [events, setEvents] = useState<Event[]>([]);
    const [baseline, setBaseline] = useState<BaselineFile | null>(null);
    const [live, setLive] = useState(true);
    const [session, setSession] = useState<{
        traceId: string;
        route: string;
        device: string;
    } | null>(null);

    // Sync session info from the store
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const store = getOrCreateObservabilityStore();
        const syncSession = () => {
            const state = store.getState();
            if (!state.session) return;
            setSession({
                traceId: state.session.trace_id,
                route: state.session.route || window.location.pathname,
                device:
                    typeof navigator !== 'undefined'
                        ? navigator.userAgent.includes('Mobile')
                            ? 'mobile'
                            : 'desktop'
                        : 'unknown',
            });
        };
        syncSession();
        return store.subscribe(syncSession);
    }, []);

    useEffect(() => {
        let mounted = true;

        void fetch('/performance/baseline.json', { cache: 'no-store' })
            .then((response) => (response.ok ? response.json() : null))
            .then((value) => {
                if (!mounted) return;
                setBaseline(normalizeBaseline(value));
            })
            .catch(() => {
                if (!mounted) return;
                setBaseline(
                    normalizeBaseline({
                        LCP: { avg: 1800, p75: 1800 },
                        INP: { avg: 150, p75: 150 },
                        CLS: { avg: 0.05, p75: 0.05 },
                        FCP: { avg: 1800, p75: 1800 },
                        TTFB: { avg: 800, p75: 800 },
                    })
                );
            });

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || !baseline) return undefined;

        const store = getOrCreateObservabilityStore();

        const pushSnapshot = (): void => {
            if (!live) return;
            const state = store.getState() as unknown as ObsStoreState;
            const normalized = normalizeStoreMetrics(state, baseline);
            const hinted = [...normalized, ...getTraceHints()]
                .sort((a, b) => a.timestamp - b.timestamp)
                .slice(-2000);
            setEvents(hinted);
        };

        pushSnapshot();
        const unsubscribe = store.subscribe(() => pushSnapshot());

        return unsubscribe;
    }, [baseline, live]);

    const perfOrigin = useMemo(() => {
        if (typeof performance === 'undefined') return 0;
        return performance.now() - Date.now();
    }, []);

    const alignedEvents = useMemo(
        () =>
            events.map((event) => ({
                ...event,
                metadata: {
                    ...(event.metadata || {}),
                    perfTime: event.timestamp + perfOrigin,
                },
            })),
        [events, perfOrigin]
    );

    return {
        events: alignedEvents,
        baseline,
        live,
        setLive,
        session,
    };
}
