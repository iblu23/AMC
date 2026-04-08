'use client';

import { memo } from 'react';
import type {
    CacheMetrics,
    ComponentStat,
    GPUStats,
    TransitionMetrics,
    VitalsStatus,
} from '@/lib/observability/selectors';

function tone(regression: boolean): string {
    return regression
        ? 'text-[#8A1F1F] bg-[#FFF4F4] border-[#F2C6C6]'
        : 'text-[#1E5A3C] bg-[#F3FBF6] border-[#BFDCCF]';
}

export const MetricsSummary = memo(function MetricsSummary({
    vitals,
    worstComponent,
    slowestApi,
    gpu,
    cacheMetrics,
    transitionMetrics,
}: {
    vitals: VitalsStatus;
    worstComponent: ComponentStat | null;
    slowestApi: { name: string; duration: number } | null;
    gpu: GPUStats;
    cacheMetrics: CacheMetrics;
    transitionMetrics: TransitionMetrics;
}) {
    return (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">Web Vitals</h3>
                <div className="mt-2 space-y-1 text-xs text-[#2E192B]">
                    <div
                        className={`inline-flex rounded border px-2 py-1 ${tone(vitals.LCP.regression)}`}
                    >
                        LCP {vitals.LCP.value.toFixed(1)} ({vitals.LCP.delta.toFixed(1)})
                    </div>
                    <div
                        className={`inline-flex rounded border px-2 py-1 ${tone(vitals.INP.regression)}`}
                    >
                        INP {vitals.INP.value.toFixed(1)} ({vitals.INP.delta.toFixed(1)})
                    </div>
                    <div
                        className={`inline-flex rounded border px-2 py-1 ${tone(vitals.CLS.regression)}`}
                    >
                        CLS {vitals.CLS.value.toFixed(3)} ({vitals.CLS.delta.toFixed(3)})
                    </div>
                    <div
                        className={`inline-flex rounded border px-2 py-1 ${tone(vitals.FCP.regression)}`}
                    >
                        FCP {vitals.FCP.value.toFixed(1)} ({vitals.FCP.delta.toFixed(1)})
                    </div>
                    <div
                        className={`inline-flex rounded border px-2 py-1 ${tone(vitals.TTFB.regression)}`}
                    >
                        TTFB {vitals.TTFB.value.toFixed(1)} ({vitals.TTFB.delta.toFixed(1)})
                    </div>
                </div>
            </article>

            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">
                    Worst Component
                </h3>
                {worstComponent ? (
                    <div className="mt-2 text-xs text-[#2E192B]">
                        <div className="font-semibold">{worstComponent.name}</div>
                        <div>avg {worstComponent.avgDuration.toFixed(1)}ms</div>
                        <div>max {worstComponent.maxDuration.toFixed(1)}ms</div>
                    </div>
                ) : (
                    <p className="mt-2 text-xs text-[rgba(46,25,43,0.55)]">No React data</p>
                )}
            </article>

            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">Slowest API</h3>
                {slowestApi ? (
                    <div className="mt-2 text-xs text-[#2E192B]">
                        <div className="font-semibold">{slowestApi.name}</div>
                        <div>{Math.round(slowestApi.duration)}ms</div>
                    </div>
                ) : (
                    <p className="mt-2 text-xs text-[rgba(46,25,43,0.55)]">No API spans</p>
                )}
            </article>

            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">GPU</h3>
                <div className="mt-2 text-xs text-[#2E192B]">
                    <div>
                        FPS {gpu.latestFps.toFixed(1)} (avg {gpu.avgFps.toFixed(1)})
                    </div>
                    <div>Frame {gpu.avgFrameTime.toFixed(1)}ms</div>
                    <div>Draw {gpu.avgDrawCalls.toFixed(1)}</div>
                </div>
            </article>

            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">
                    Cache Hit Ratio
                </h3>
                <div className="mt-2 text-xs text-[#2E192B]">
                    <div className="font-semibold">{(cacheMetrics.hitRatio * 100).toFixed(1)}%</div>
                    <div>
                        hit {cacheMetrics.hitCount} | miss {cacheMetrics.missCount}
                    </div>
                    <div>
                        stale {cacheMetrics.staleCount} | samples {cacheMetrics.sampleCount}
                    </div>
                </div>
            </article>

            <article className="rounded-[2rem] border border-[rgba(206,163,120,0.18)] bg-[linear-gradient(160deg,rgba(255,253,250,0.94)_0%,rgba(252,248,242,0.92)_45%,rgba(250,245,238,0.90)_100%)] p-4 shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_12px_40px_rgba(46,25,43,0.08)]">
                <h3 className="text-xs font-semibold text-[rgba(46,25,43,0.72)]">Transition P75</h3>
                <div className="mt-2 text-xs text-[#2E192B]">
                    <div className="font-semibold">{Math.round(transitionMetrics.p75Ms)}ms</div>
                    <div>
                        p95 {Math.round(transitionMetrics.p95Ms)}ms | avg{' '}
                        {Math.round(transitionMetrics.avgMs)}ms
                    </div>
                    <div>samples {transitionMetrics.sampleCount}</div>
                </div>
            </article>
        </section>
    );
});
