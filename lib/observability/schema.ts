export type ObservabilityMetricType =
    | 'web_vitals'
    | 'react_performance'
    | 'trace'
    | 'gpu'
    | 'asset';

export type TraceProvider = 'sentry' | 'opentelemetry' | 'internal';

export interface DeviceInfo {
    user_agent: string;
    language: string;
    platform: string;
    hardware_concurrency: number | null;
    device_memory_gb: number | null;
    viewport: {
        width: number | null;
        height: number | null;
    };
}

export interface NetworkInfo {
    effective_type: string;
    downlink_mbps: number | null;
    rtt_ms: number | null;
    save_data: boolean | null;
    online: boolean;
}

export interface ObservabilityContext {
    trace_id: string;
    route: string;
    timestamp: number;
    session_id: string;
    device: DeviceInfo;
    network: NetworkInfo;
}

export interface WebVitalsPayload {
    name: 'CLS' | 'FCP' | 'INP' | 'LCP' | 'TTFB' | string;
    value: number;
    rating?: 'good' | 'needs-improvement' | 'poor';
    delta?: number;
    id?: string;
}

export interface ReactPerformancePayload {
    component: string;
    phase: 'mount' | 'update' | 'nested-update' | string;
    actual_duration_ms: number;
    base_duration_ms?: number;
    start_time_ms?: number;
    commit_time_ms?: number;
    render_reason?: string;
    props_diff_summary?: string;
}

export interface TracePayload {
    name: string;
    span_id: string;
    parent_span_id?: string;
    start_time: number;
    end_time?: number;
    duration_ms?: number;
    status?: 'ok' | 'error' | 'cancelled';
    provider?: TraceProvider;
    attributes?: Record<string, string | number | boolean | null>;
}

export interface GpuPayload {
    fps?: number;
    frame_time_ms?: number;
    draw_calls?: number;
    triangles?: number;
    memory_mb?: number;
    renderer?: string;
    scene_identifier?: string;
    object_count?: number;
    performance_mode?: 'low' | 'high';
}

export interface AssetPayload {
    name: string;
    asset_type: 'image' | 'script' | 'style' | 'font' | 'video' | 'other';
    url?: string;
    size_bytes?: number;
    duration_ms?: number;
    cache_status?: 'hit' | 'miss' | 'stale' | 'unknown';
    transfer_size_bytes?: number;
}

export interface ObservabilityMetricMap {
    web_vitals: WebVitalsPayload;
    react_performance: ReactPerformancePayload;
    trace: TracePayload;
    gpu: GpuPayload;
    asset: AssetPayload;
}

export interface ObservabilityMetric<T extends ObservabilityMetricType = ObservabilityMetricType> {
    type: T;
    context: ObservabilityContext;
    payload: ObservabilityMetricMap[T];
}

export interface ObservabilitySession {
    id: string;
    trace_id: string;
    route: string;
    started_at: number;
    sampled: boolean;
}
