'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';
import { getOrCreateObservabilityStore } from '../../../../lib/observability/store';

type VitalName = 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB';
type WebVitalsMetric = ObservabilityMetric<'web_vitals'>;

interface BaselineEntry {
    avg: number;
    p75: number;
}

type BaselineMap = Record<VitalName, BaselineEntry>;

interface MetricStats {
    name: VitalName;
    current: number | null;
    avg: number | null;
    p75: number | null;
    delta: number | null;
    status: 'improved' | 'regressed' | 'stable' | 'no-baseline';
    routeOptions: string[];
    deviceOptions: string[];
    connectionOptions: string[];
}

const VITALS: VitalName[] = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'];

const STATUS_STYLES: Record<MetricStats['status'], string> = {
    improved: 'text-[#1E5A3C] bg-[#F3FBF6] border-[#BFDCCF]',
    regressed: 'text-[#8A1F1F] bg-[#FFF4F4] border-[#F2C6C6]',
    stable: 'text-[#7A4A12] bg-[#FFF8F0] border-[#EBCFA8]',
    'no-baseline': 'text-[rgba(46,25,43,0.72)] bg-[#F8F5F3] border-[rgba(206,163,120,0.28)]',
};

function formatMetric(name: VitalName, value: number | null): string {
    if (value == null || Number.isNaN(value)) return '—';
    if (name === 'CLS') return value.toFixed(3);
    return `${Math.round(value)} ms`;
}

function metricDirection(_name: VitalName): 'lower-better' {
    return 'lower-better';
}

function percentile(values: number[], p: number): number {
    if (values.length === 0) return NaN;
    if (values.length === 1) return values[0];
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil(p * sorted.length) - 1;
    const clamped = Math.max(0, Math.min(sorted.length - 1, index));
    return sorted[clamped];
}

function average(values: number[]): number {
    if (values.length === 0) return NaN;
    const total = values.reduce((sum, value) => sum + value, 0);
    return total / values.length;
}

function classifyDevice(metric: WebVitalsMetric): string {
    const width = metric.context.device.viewport.width;
    if (typeof width === 'number') {
        if (width < 768) return 'mobile';
        if (width < 1200) return 'tablet';
        return 'desktop';
    }

    const ua = metric.context.device.user_agent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) return 'mobile';
    return 'desktop';
}

function baselineFallback(): BaselineMap {
    return {
        LCP: { avg: 2400, p75: 2500 },
        INP: { avg: 180, p75: 200 },
        CLS: { avg: 0.08, p75: 0.1 },
        FCP: { avg: 1600, p75: 1800 },
        TTFB: { avg: 700, p75: 800 },
    };
}

function statusFromDelta(name: VitalName, delta: number | null): MetricStats['status'] {
    if (delta == null || Number.isNaN(delta)) return 'no-baseline';
    if (metricDirection(name) === 'lower-better') {
        if (delta > 0) return 'regressed';
        if (delta < 0) return 'improved';
        return 'stable';
    }
    return 'stable';
}

function histogram(values: number[], bins = 12): Array<{ label: string; count: number }> {
    if (values.length === 0) return [];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = Math.max(1e-9, max - min);
    const step = span / bins;
    const buckets = new Array(bins).fill(0);

    values.forEach((value) => {
        const raw = Math.floor((value - min) / step);
        const index = Math.max(0, Math.min(bins - 1, raw));
        buckets[index] += 1;
    });

    return buckets.map((count, index) => {
        const start = min + index * step;
        const end = start + step;
        return {
            label: `${start.toFixed(0)}-${end.toFixed(0)}`,
            count,
        };
    });
}

function series(values: WebVitalsMetric[]): Array<{ time: number; value: number }> {
    return values
        .slice(-120)
        .map((entry) => ({ time: entry.context.timestamp, value: entry.payload.value }))
        .sort((a, b) => a.time - b.time);
}

export const MetricCard = memo(function MetricCard({ stat }: { stat: MetricStats }) {
    const statusClass = STATUS_STYLES[stat.status];
    const deltaText =
        stat.delta == null || Number.isNaN(stat.delta)
            ? 'No baseline'
            : `${stat.delta > 0 ? '+' : ''}${stat.name === 'CLS' ? stat.delta.toFixed(3) : Math.round(stat.delta)}${stat.name === 'CLS' ? '' : ' ms'}`;

    return (
        <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#2E192B]">{stat.name}</h3>
                <span
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${statusClass}`}
                >
                    {stat.status}
                </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[rgba(46,25,43,0.72)]">
                <div>
                    <p>Current session</p>
                    <p className="mt-1 text-base font-bold text-[#2E192B]">
                        {formatMetric(stat.name, stat.current)}
                    </p>
                </div>
                <div>
                    <p>Delta vs baseline p75</p>
                    <p className="mt-1 text-base font-bold text-[#2E192B]">{deltaText}</p>
                </div>
                <div>
                    <p>Average</p>
                    <p className="mt-1 text-base font-bold text-[#2E192B]">
                        {formatMetric(stat.name, stat.avg)}
                    </p>
                </div>
                <div>
                    <p>P75</p>
                    <p className="mt-1 text-base font-bold text-[#2E192B]">
                        {formatMetric(stat.name, stat.p75)}
                    </p>
                </div>
            </div>
        </article>
    );
});

export const MetricsGrid = memo(function MetricsGrid({ stats }: { stats: MetricStats[] }) {
    return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => (
                <MetricCard key={stat.name} stat={stat} />
            ))}
        </section>
    );
});

function TimeSeriesChart({ points }: { points: Array<{ time: number; value: number }> }) {
    if (points.length === 0) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No time series data.</p>;
    }

    const width = 720;
    const height = 200;
    const pad = 24;
    const w = width - pad * 2;
    const h = height - pad * 2;
    const min = Math.min(...points.map((p) => p.value));
    const max = Math.max(...points.map((p) => p.value));
    const span = Math.max(1e-9, max - min);

    const path = points
        .map((point, index) => {
            const x = pad + (index / Math.max(points.length - 1, 1)) * w;
            const y = pad + h - ((point.value - min) / span) * h;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full">
            <path d={path} fill="none" stroke="#1D5394" strokeWidth="2.5" />
        </svg>
    );
}

function HistogramChart({ bars }: { bars: Array<{ label: string; count: number }> }) {
    if (bars.length === 0) {
        return <p className="text-sm text-[rgba(46,25,43,0.55)]">No distribution data.</p>;
    }

    const maxCount = Math.max(1, ...bars.map((bar) => bar.count));

    return (
        <div className="flex h-52 items-end gap-1">
            {bars.map((bar) => (
                <div
                    key={bar.label}
                    className="flex flex-1 flex-col items-center justify-end gap-1"
                >
                    <div
                        className="w-full rounded-t bg-[#CEA277] transition-all duration-200 ease-in-out"
                        style={{ height: `${Math.max(2, (bar.count / maxCount) * 100)}%` }}
                        title={`${bar.label}: ${bar.count}`}
                    />
                </div>
            ))}
        </div>
    );
}

export const VitalsChart = memo(function VitalsChart({
    metric,
    data,
}: {
    metric: VitalName;
    data: WebVitalsMetric[];
}) {
    const metricData = useMemo(
        () => data.filter((entry) => entry.payload.name === metric),
        [data, metric]
    );
    const points = useMemo(() => series(metricData), [metricData]);
    const bars = useMemo(
        () => histogram(metricData.map((entry) => entry.payload.value)),
        [metricData]
    );

    return (
        <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
            <h4 className="mb-3 text-sm font-semibold text-[#2E192B]">
                {metric} Trend and Distribution
            </h4>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <TimeSeriesChart points={points} />
                <HistogramChart bars={bars} />
            </div>
        </section>
    );
});

function uniqueSorted(values: string[]): string[] {
    return [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b));
}

function getStoreVitals(): WebVitalsMetric[] {
    if (typeof window === 'undefined') return [];
    const store = getOrCreateObservabilityStore();
    return Array.isArray(store.vitals) ? [...store.vitals] : [];
}

export default function ObservabilityVitalsDashboard() {
    const [vitals, setVitals] = useState<WebVitalsMetric[]>([]);
    const [baseline, setBaseline] = useState<BaselineMap>(baselineFallback());
    const [paused, setPaused] = useState(false);
    const [selectedRoute, setSelectedRoute] = useState('all');
    const [selectedDevice, setSelectedDevice] = useState('all');
    const [selectedConnection, setSelectedConnection] = useState('all');

    useEffect(() => {
        let mounted = true;
        void fetch('/performance/baseline.json', { cache: 'no-store' })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: Partial<BaselineMap> | null) => {
                if (!mounted || !data) return;
                const fallback = baselineFallback();
                setBaseline({
                    LCP: data.LCP ?? fallback.LCP,
                    INP: data.INP ?? fallback.INP,
                    CLS: data.CLS ?? fallback.CLS,
                    FCP: data.FCP ?? fallback.FCP,
                    TTFB: data.TTFB ?? fallback.TTFB,
                });
            })
            .catch(() => {
                // Keep fallback baseline when fetch fails.
            });

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const store = getOrCreateObservabilityStore();
        setVitals(getStoreVitals());

        const unsubscribe = store.subscribe((next) => {
            if (paused) return;
            if (!Array.isArray(next.vitals)) return;
            setVitals([...next.vitals]);
        });

        return unsubscribe;
    }, [paused]);

    const routeOptions = useMemo(
        () => uniqueSorted(vitals.map((entry) => entry.context.route || '/')),
        [vitals]
    );

    const deviceOptions = useMemo(
        () => uniqueSorted(vitals.map((entry) => classifyDevice(entry))),
        [vitals]
    );

    const connectionOptions = useMemo(
        () =>
            uniqueSorted(vitals.map((entry) => entry.context.network.effective_type || 'unknown')),
        [vitals]
    );

    const filteredVitals = useMemo(
        () =>
            vitals.filter((entry) => {
                const routeOk = selectedRoute === 'all' || entry.context.route === selectedRoute;
                const deviceOk =
                    selectedDevice === 'all' || classifyDevice(entry) === selectedDevice;
                const connectionOk =
                    selectedConnection === 'all' ||
                    entry.context.network.effective_type === selectedConnection;
                return routeOk && deviceOk && connectionOk;
            }),
        [selectedConnection, selectedDevice, selectedRoute, vitals]
    );

    const stats = useMemo<MetricStats[]>(() => {
        const sessionId = getOrCreateObservabilityStore().getState().session?.id;

        const byMetric = VITALS.map((name) => {
            const metricRows = filteredVitals.filter((entry) => entry.payload.name === name);
            const values = metricRows.map((row) => row.payload.value);
            const latestSession = sessionId
                ? metricRows.filter((row) => row.context.session_id === sessionId).at(-1)
                : metricRows.at(-1);

            const avg = values.length ? average(values) : null;
            const p75 = values.length ? percentile(values, 0.75) : null;
            const baselineP75 = baseline[name]?.p75;
            const delta = p75 != null && baselineP75 != null ? p75 - baselineP75 : null;

            return {
                name,
                current: latestSession?.payload.value ?? null,
                avg,
                p75,
                delta,
                status: statusFromDelta(name, delta),
                routeOptions,
                deviceOptions,
                connectionOptions,
            };
        });

        const severityScore = (item: MetricStats): number => {
            if (item.status === 'regressed') return 3 + (item.delta ?? 0);
            if (item.status === 'stable') return 2;
            if (item.status === 'improved') return 1;
            return 0;
        };

        return byMetric.sort((a, b) => severityScore(b) - severityScore(a));
    }, [baseline, connectionOptions, deviceOptions, filteredVitals, routeOptions]);

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="Web vitals dashboard">
            <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-lg font-semibold text-[#2E192B]">
                        Observability Web Vitals
                    </h1>
                    <button
                        type="button"
                        onClick={() => setPaused((value) => !value)}
                        className="rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/80 px-3 py-1.5 text-sm font-medium text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.12)]"
                    >
                        {paused ? 'Resume Live' : 'Pause Live'}
                    </button>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Route
                        <select
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                            value={selectedRoute}
                            onChange={(event) => setSelectedRoute(event.target.value)}
                        >
                            <option value="all">All routes</option>
                            {routeOptions.map((route) => (
                                <option key={route} value={route}>
                                    {route}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Device Type
                        <select
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                            value={selectedDevice}
                            onChange={(event) => setSelectedDevice(event.target.value)}
                        >
                            <option value="all">All devices</option>
                            {deviceOptions.map((device) => (
                                <option key={device} value={device}>
                                    {device}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Connection Type
                        <select
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                            value={selectedConnection}
                            onChange={(event) => setSelectedConnection(event.target.value)}
                        >
                            <option value="all">All connections</option>
                            {connectionOptions.map((connection) => (
                                <option key={connection} value={connection}>
                                    {connection}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
            </header>

            {stats.length === 0 ? (
                <section className="rounded-[2rem] border border-dashed border-[rgba(206,163,120,0.28)] bg-white/80 p-8 text-center text-sm text-[rgba(46,25,43,0.55)]">
                    No vitals data available yet.
                </section>
            ) : (
                <>
                    <MetricsGrid stats={stats} />
                    <div className="space-y-4">
                        {stats.map((stat) => (
                            <VitalsChart key={stat.name} metric={stat.name} data={filteredVitals} />
                        ))}
                    </div>
                </>
            )}
        </main>
    );
}
