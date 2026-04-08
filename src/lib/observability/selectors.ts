import type { BaselineFile } from './performanceBudgetLogic';
import type { Event } from './correlation';

export interface ComponentStat {
    name: string;
    count: number;
    avgDuration: number;
    maxDuration: number;
}

export interface VitalsMetricStatus {
    value: number;
    baselineP75: number;
    delta: number;
    regression: boolean;
}

export interface VitalsStatus {
    LCP: VitalsMetricStatus;
    INP: VitalsMetricStatus;
    CLS: VitalsMetricStatus;
    FCP: VitalsMetricStatus;
    TTFB: VitalsMetricStatus;
}

export interface GPUStats {
    latestFps: number;
    avgFps: number;
    avgFrameTime: number;
    avgDrawCalls: number;
    latestMemoryMb: number;
    latestScene: string;
}

export interface CacheMetrics {
    hitRatio: number;
    hitCount: number;
    missCount: number;
    staleCount: number;
    sampleCount: number;
}

export interface TransitionMetrics {
    p75Ms: number;
    p95Ms: number;
    avgMs: number;
    sampleCount: number;
}

function percentile(values: number[], p: number): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return sorted[index] ?? 0;
}

export function getSlowSpans(events: Event[]): Event[] {
    return events.filter((event) => event.type === 'span' && Number(event.duration ?? 0) > 100);
}

export function getWorstComponents(events: Event[]): ComponentStat[] {
    const grouped = new Map<string, { count: number; total: number; max: number }>();

    events.forEach((event) => {
        if (event.type !== 'react') return;
        const key = event.name;
        const duration = Number(event.duration ?? 0);
        const prev = grouped.get(key);
        if (!prev) {
            grouped.set(key, { count: 1, total: duration, max: duration });
            return;
        }
        grouped.set(key, {
            count: prev.count + 1,
            total: prev.total + duration,
            max: Math.max(prev.max, duration),
        });
    });

    return Array.from(grouped.entries())
        .map(([name, value]) => ({
            name,
            count: value.count,
            avgDuration: value.count > 0 ? value.total / value.count : 0,
            maxDuration: value.max,
        }))
        .sort((a, b) => b.maxDuration - a.maxDuration);
}

function latestVital(events: Event[], name: 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB'): number {
    const row = [...events]
        .reverse()
        .find((event) => event.type === 'vitals' && event.name === name);
    return Number(row?.metadata?.value ?? 0);
}

export function getVitalsStatus(events: Event[], baseline: BaselineFile): VitalsStatus {
    const lcp = latestVital(events, 'LCP');
    const inp = latestVital(events, 'INP');
    const cls = latestVital(events, 'CLS');
    const fcp = latestVital(events, 'FCP');
    const ttfb = latestVital(events, 'TTFB');

    return {
        LCP: {
            value: lcp,
            baselineP75: baseline.LCP.p75,
            delta: lcp - baseline.LCP.p75,
            regression: lcp > baseline.LCP.p75,
        },
        INP: {
            value: inp,
            baselineP75: baseline.INP.p75,
            delta: inp - baseline.INP.p75,
            regression: inp > baseline.INP.p75,
        },
        CLS: {
            value: cls,
            baselineP75: baseline.CLS.p75,
            delta: cls - baseline.CLS.p75,
            regression: cls > baseline.CLS.p75,
        },
        FCP: {
            value: fcp,
            baselineP75: baseline.FCP.p75,
            delta: fcp - baseline.FCP.p75,
            regression: fcp > baseline.FCP.p75,
        },
        TTFB: {
            value: ttfb,
            baselineP75: baseline.TTFB.p75,
            delta: ttfb - baseline.TTFB.p75,
            regression: ttfb > baseline.TTFB.p75,
        },
    };
}

export function getGPUStats(events: Event[]): GPUStats {
    const gpuEvents = events.filter((event) => event.type === 'gpu');
    const latest = gpuEvents.at(-1);

    const avg = (values: number[]) =>
        values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

    return {
        latestFps: Number(latest?.metadata?.fps ?? 0),
        avgFps: avg(gpuEvents.map((event) => Number(event.metadata?.fps ?? 0))),
        avgFrameTime: avg(gpuEvents.map((event) => Number(event.duration ?? 0))),
        avgDrawCalls: avg(gpuEvents.map((event) => Number(event.metadata?.drawCalls ?? 0))),
        latestMemoryMb: Number(latest?.metadata?.memoryMb ?? 0),
        latestScene: String(latest?.metadata?.scene ?? 'unknown'),
    };
}

export function getTraceTimeline(events: Event[], traceId?: string): Event[] {
    return events
        .filter((event) => event.type === 'span')
        .filter((event) => (traceId ? event.trace_id === traceId : true))
        .sort((a, b) => a.timestamp - b.timestamp);
}

export function getCacheMetrics(events: Event[]): CacheMetrics {
    const statuses = events
        .map((event) => event.metadata?.cacheStatus)
        .filter(
            (value): value is 'hit' | 'miss' | 'stale' =>
                value === 'hit' || value === 'miss' || value === 'stale'
        );

    const hitCount = statuses.filter((value) => value === 'hit').length;
    const missCount = statuses.filter((value) => value === 'miss').length;
    const staleCount = statuses.filter((value) => value === 'stale').length;
    const sampleCount = statuses.length;

    return {
        hitRatio: sampleCount > 0 ? hitCount / sampleCount : 0,
        hitCount,
        missCount,
        staleCount,
        sampleCount,
    };
}

export function getTransitionMetrics(events: Event[]): TransitionMetrics {
    const durations = events
        .map((event) => {
            const raw = event.metadata?.transitionMs;
            return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
        })
        .filter((value): value is number => value !== null);

    const sampleCount = durations.length;
    const avgMs = sampleCount
        ? durations.reduce((sum, duration) => sum + duration, 0) / sampleCount
        : 0;

    return {
        p75Ms: percentile(durations, 0.75),
        p95Ms: percentile(durations, 0.95),
        avgMs,
        sampleCount,
    };
}
