'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import type { ObservabilityMetric } from '../../../../lib/observability/schema';
import { getOrCreateObservabilityStore } from '../../../../lib/observability/store';
import { GpuRealtimeGraph } from './GpuRealtimeGraph';
import { useGpuObservability, useGpuStatsPanel } from '../../../hooks/useGpuObservability';

type GpuMetric = ObservabilityMetric<'gpu'>;
type PerformanceMode = 'low' | 'high';

function getStoreGpu(): GpuMetric[] {
    if (typeof window === 'undefined') return [];
    const store = getOrCreateObservabilityStore();
    return Array.isArray(store.gpu) ? [...store.gpu] : [];
}

function avg(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

const AlertChip = memo(function AlertChip({ active, label }: { active: boolean; label: string }) {
    return (
        <span
            className={`rounded-md border px-2 py-1 text-xs font-semibold ${
                active
                    ? 'border-[#F2C6C6] bg-[#FFF4F4] text-[#8A1F1F]'
                    : 'border-[#BFDCCF] bg-[#F3FBF6] text-[#1E5A3C]'
            }`}
        >
            {label}: {active ? 'alert' : 'ok'}
        </span>
    );
});

export default function ObservabilityGpuDashboard() {
    const [gpuMetrics, setGpuMetrics] = useState<GpuMetric[]>([]);
    const [sceneId, setSceneId] = useState('admin-gpu-dashboard');
    const [mode, setMode] = useState<PerformanceMode>('high');
    const [showStatsPanel, setShowStatsPanel] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const stored = window.localStorage.getItem('obs.gpu.mode');
        setMode(stored === 'low' ? 'low' : 'high');
    }, []);

    const { latest, alertState } = useGpuObservability({
        enabled: true,
        sampleIntervalMs: mode === 'high' ? 1000 : 1600,
        sceneIdentifier: sceneId,
        mode,
    });

    useGpuStatsPanel(showStatsPanel);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const store = getOrCreateObservabilityStore();
        setGpuMetrics(getStoreGpu());

        const unsubscribe = store.subscribe((next) => {
            setGpuMetrics(Array.isArray(next.gpu) ? [...next.gpu] : []);
        });

        return unsubscribe;
    }, []);

    const points = useMemo(
        () =>
            gpuMetrics.slice(-90).map((metric) => ({
                time: metric.context.timestamp,
                fps: metric.payload.fps ?? 0,
                frameTimeMs: metric.payload.frame_time_ms ?? 0,
            })),
        [gpuMetrics]
    );

    const rolling = useMemo(() => {
        const last = gpuMetrics.slice(-30);
        return {
            fps: avg(last.map((metric) => metric.payload.fps ?? 0)),
            frameTime: avg(last.map((metric) => metric.payload.frame_time_ms ?? 0)),
            drawCalls: avg(last.map((metric) => metric.payload.draw_calls ?? 0)),
            memory: avg(last.map((metric) => metric.payload.memory_mb ?? 0)),
        };
    }, [gpuMetrics]);

    const latestPayload = latest
        ? {
              fps: latest.fps,
              frameTimeMs: latest.frameTimeMs,
              drawCalls: latest.drawCalls,
              memoryMb: latest.memoryMb,
              sceneIdentifier: latest.sceneIdentifier,
              objectCount: latest.objectCount,
          }
        : {
              fps: gpuMetrics.at(-1)?.payload.fps ?? 0,
              frameTimeMs: gpuMetrics.at(-1)?.payload.frame_time_ms ?? 0,
              drawCalls: gpuMetrics.at(-1)?.payload.draw_calls ?? 0,
              memoryMb: gpuMetrics.at(-1)?.payload.memory_mb ?? 0,
              sceneIdentifier: gpuMetrics.at(-1)?.payload.scene_identifier ?? sceneId,
              objectCount: gpuMetrics.at(-1)?.payload.object_count ?? 0,
          };

    const toggleMode = (nextMode: PerformanceMode) => {
        setMode(nextMode);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('obs.gpu.mode', nextMode);
        }
    };

    return (
        <main className="space-y-6 p-4 md:p-6" aria-label="GPU observability dashboard">
            <header className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-lg font-semibold text-[#2E192B]">
                        Observability GPU Performance
                    </h1>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => toggleMode('low')}
                            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors duration-200 ease-in-out ${
                                mode === 'low'
                                    ? 'border-[#1D5394] bg-[#1D5394] text-white'
                                    : 'border-[rgba(206,163,120,0.28)] text-[#2E192B]'
                            }`}
                        >
                            Low Mode
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleMode('high')}
                            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors duration-200 ease-in-out ${
                                mode === 'high'
                                    ? 'border-[#1D5394] bg-[#1D5394] text-white'
                                    : 'border-[rgba(206,163,120,0.28)] text-[#2E192B]'
                            }`}
                        >
                            High Mode
                        </button>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <label className="text-xs text-[rgba(46,25,43,0.72)]">
                        Scene Identifier
                        <input
                            value={sceneId}
                            onChange={(event) => setSceneId(event.target.value || 'unknown-scene')}
                            className="mt-1 w-full rounded-lg border border-[rgba(206,163,120,0.28)] bg-white/90 px-2 py-1.5 text-sm text-[#2E192B]"
                        />
                    </label>
                    <label className="flex items-end gap-2 text-xs text-[rgba(46,25,43,0.72)]">
                        <input
                            type="checkbox"
                            checked={showStatsPanel}
                            onChange={(event) => setShowStatsPanel(event.target.checked)}
                        />
                        Enable Stats.js panel
                    </label>
                </div>
            </header>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_30px_rgba(46,25,43,0.06)]">
                    <p className="text-xs text-[rgba(46,25,43,0.72)]">FPS</p>
                    <p className="mt-1 text-2xl font-bold text-[#2E192B]">
                        {latestPayload.fps.toFixed(1)}
                    </p>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Rolling: {rolling.fps.toFixed(1)}
                    </p>
                </article>
                <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_30px_rgba(46,25,43,0.06)]">
                    <p className="text-xs text-[rgba(46,25,43,0.72)]">Frame Time</p>
                    <p className="mt-1 text-2xl font-bold text-[#2E192B]">
                        {latestPayload.frameTimeMs.toFixed(1)} ms
                    </p>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Rolling: {rolling.frameTime.toFixed(1)} ms
                    </p>
                </article>
                <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_30px_rgba(46,25,43,0.06)]">
                    <p className="text-xs text-[rgba(46,25,43,0.72)]">Draw Calls</p>
                    <p className="mt-1 text-2xl font-bold text-[#2E192B]">
                        {Math.round(latestPayload.drawCalls)}
                    </p>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Rolling: {rolling.drawCalls.toFixed(1)}
                    </p>
                </article>
                <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-white/85 p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_30px_rgba(46,25,43,0.06)]">
                    <p className="text-xs text-[rgba(46,25,43,0.72)]">Memory Usage</p>
                    <p className="mt-1 text-2xl font-bold text-[#2E192B]">
                        {latestPayload.memoryMb.toFixed(1)} MB
                    </p>
                    <p className="text-xs text-[rgba(46,25,43,0.55)]">
                        Rolling: {rolling.memory.toFixed(1)} MB
                    </p>
                </article>
            </section>

            <section className="flex flex-wrap items-center gap-2">
                <AlertChip active={alertState.lowFps} label="FPS < 30" />
                <AlertChip active={alertState.highDrawCalls} label="Draw calls > 300" />
                <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1 text-xs text-[rgba(46,25,43,0.72)]">
                    Scene: {latestPayload.sceneIdentifier}
                </span>
                <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1 text-xs text-[rgba(46,25,43,0.72)]">
                    Objects: {latestPayload.objectCount}
                </span>
                <span className="rounded-md border border-[rgba(206,163,120,0.28)] bg-white/85 px-2 py-1 text-xs text-[rgba(46,25,43,0.72)]">
                    Mode: {mode}
                </span>
            </section>

            <section className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h2 className="mb-3 text-sm font-semibold text-[#2E192B]">Real-Time Graph</h2>
                <GpuRealtimeGraph points={points} />
            </section>
        </main>
    );
}
