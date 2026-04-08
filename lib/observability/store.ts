'use client';

import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import type {
    DeviceInfo,
    NetworkInfo,
    ObservabilityMetric,
    ObservabilityMetricMap,
    ObservabilityMetricType,
    ObservabilitySession,
} from './schema';

type WebVitalsMetric = ObservabilityMetric<'web_vitals'>;
type ReactPerformanceMetric = ObservabilityMetric<'react_performance'>;
type TraceMetric = ObservabilityMetric<'trace'>;
type GpuMetric = ObservabilityMetric<'gpu'>;

export interface ObservabilityState {
    enabled: boolean;
    sampleRate: number;
    session: ObservabilitySession | null;
    metrics: ObservabilityMetric[];
    vitals: WebVitalsMetric[];
    react: ReactPerformanceMetric[];
    traces: TraceMetric[];
    gpu: GpuMetric[];
    activeSpanStack: string[];
}

type Listener = (state: ObservabilityState) => void;

interface ConnectionInfo {
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
    saveData?: boolean;
}

export interface ObservabilityStore {
    getState: () => ObservabilityState;
    vitals: WebVitalsMetric[];
    react: ReactPerformanceMetric[];
    traces: TraceMetric[];
    gpu: GpuMetric[];
    subscribe: (listener: Listener) => () => void;
    setSession: (session: ObservabilitySession | null) => void;
    setEnabled: (enabled: boolean) => void;
    setSampleRate: (sampleRate: number) => void;
    setRoute: (route: string) => void;
    pushMetric: <T extends ObservabilityMetricType>(
        type: T,
        payload: ObservabilityMetricMap[T]
    ) => ObservabilityMetric<T> | null;
    pushSpan: (spanId: string) => void;
    popSpan: () => string | undefined;
}

const MAX_METRICS_BUFFER = 200;
const MAX_VITALS_BUFFER = 300;
const MAX_REACT_BUFFER = 500;
const MAX_TRACE_BUFFER = 600;
const MAX_GPU_BUFFER = 600;

declare global {
    interface Window {
        __OBS__?: ObservabilityStore;
    }
}

function now(): number {
    return Date.now();
}

function safeConnection(): ConnectionInfo | null {
    if (typeof navigator === 'undefined') return null;
    const nav = navigator as Navigator & {
        connection?: ConnectionInfo;
        mozConnection?: ConnectionInfo;
        webkitConnection?: ConnectionInfo;
    };
    return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

function safeDeviceInfo(): DeviceInfo {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
        return {
            user_agent: 'server',
            language: 'unknown',
            platform: 'unknown',
            hardware_concurrency: null,
            device_memory_gb: null,
            viewport: { width: null, height: null },
        };
    }

    return {
        user_agent: navigator.userAgent || 'unknown',
        language: navigator.language || 'unknown',
        platform: navigator.platform || 'unknown',
        hardware_concurrency: navigator.hardwareConcurrency ?? null,
        device_memory_gb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
        viewport: {
            width: window.innerWidth ?? null,
            height: window.innerHeight ?? null,
        },
    };
}

function safeNetworkInfo(): NetworkInfo {
    const connection = safeConnection();

    return {
        effective_type: connection?.effectiveType ?? 'unknown',
        downlink_mbps: connection?.downlink ?? null,
        rtt_ms: connection?.rtt ?? null,
        save_data: connection?.saveData ?? null,
        online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
}

function currentRoute(): string {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname || '/';
}

function createBaseState(): ObservabilityState {
    return {
        enabled: false,
        sampleRate: 0,
        session: null,
        metrics: [],
        vitals: [],
        react: [],
        traces: [],
        gpu: [],
        activeSpanStack: [],
    };
}

function createObservabilityStore(): ObservabilityStore {
    let state = createBaseState();
    const listeners = new Set<Listener>();

    const setState = (next: ObservabilityState): void => {
        state = next;
        store.vitals = next.vitals;
        store.react = next.react;
        store.traces = next.traces;
        store.gpu = next.gpu;
        listeners.forEach((listener) => {
            try {
                listener(state);
            } catch {
                // Ignore listener failures to avoid crashing telemetry pathways.
            }
        });
    };

    const store: ObservabilityStore = {
        getState: () => state,
        vitals: [],
        react: [],
        traces: [],
        gpu: [],
        subscribe: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        setSession: (session) => {
            setState({ ...state, session });
        },
        setEnabled: (enabled) => {
            setState({ ...state, enabled });
        },
        setSampleRate: (sampleRate) => {
            setState({ ...state, sampleRate });
        },
        setRoute: (route) => {
            if (!state.session) return;
            setState({
                ...state,
                session: {
                    ...state.session,
                    route,
                },
            });
        },
        pushMetric: (type, payload) => {
            const { enabled, session } = state;
            if (!enabled || !session || !session.sampled) return null;

            const metric: ObservabilityMetric<typeof type> = {
                type,
                context: {
                    trace_id: session.trace_id,
                    route: session.route || currentRoute(),
                    timestamp: now(),
                    session_id: session.id,
                    device: safeDeviceInfo(),
                    network: safeNetworkInfo(),
                },
                payload,
            };

            const nextMetrics =
                state.metrics.length >= MAX_METRICS_BUFFER
                    ? [...state.metrics.slice(1), metric]
                    : [...state.metrics, metric];

            const nextVitals =
                type === 'web_vitals'
                    ? state.vitals.length >= MAX_VITALS_BUFFER
                        ? [...state.vitals.slice(1), metric as WebVitalsMetric]
                        : [...state.vitals, metric as WebVitalsMetric]
                    : state.vitals;

            const nextReact =
                type === 'react_performance'
                    ? state.react.length >= MAX_REACT_BUFFER
                        ? [...state.react.slice(1), metric as ReactPerformanceMetric]
                        : [...state.react, metric as ReactPerformanceMetric]
                    : state.react;

            const nextTraces =
                type === 'trace'
                    ? state.traces.length >= MAX_TRACE_BUFFER
                        ? [...state.traces.slice(1), metric as TraceMetric]
                        : [...state.traces, metric as TraceMetric]
                    : state.traces;

            const nextGpu =
                type === 'gpu'
                    ? state.gpu.length >= MAX_GPU_BUFFER
                        ? [...state.gpu.slice(1), metric as GpuMetric]
                        : [...state.gpu, metric as GpuMetric]
                    : state.gpu;

            setState({
                ...state,
                metrics: nextMetrics,
                vitals: nextVitals,
                react: nextReact,
                traces: nextTraces,
                gpu: nextGpu,
            });
            return metric;
        },
        pushSpan: (spanId) => {
            setState({ ...state, activeSpanStack: [...state.activeSpanStack, spanId] });
        },
        popSpan: () => {
            if (state.activeSpanStack.length === 0) return undefined;
            const spanId = state.activeSpanStack[state.activeSpanStack.length - 1];
            setState({ ...state, activeSpanStack: state.activeSpanStack.slice(0, -1) });
            return spanId;
        },
    };

    return store;
}

export function getOrCreateObservabilityStore(): ObservabilityStore {
    if (typeof window === 'undefined') {
        return createObservabilityStore();
    }

    if (!window.__OBS__) {
        window.__OBS__ = createObservabilityStore();
    }

    return window.__OBS__;
}

const ObservabilityContext = createContext<ObservabilityStore | null>(null);

export function ObservabilityProvider({ children }: { children: ReactNode }) {
    const store = useMemo(() => getOrCreateObservabilityStore(), []);
    return createElement(ObservabilityContext.Provider, { value: store }, children);
}

export function useObservabilityStore(): ObservabilityStore {
    const context = useContext(ObservabilityContext);
    if (context) return context;
    return getOrCreateObservabilityStore();
}

export function pushMetric<T extends ObservabilityMetricType>(
    type: T,
    payload: ObservabilityMetricMap[T]
): ObservabilityMetric<T> | null {
    try {
        return getOrCreateObservabilityStore().pushMetric(type, payload);
    } catch {
        return null;
    }
}
