'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { pushMetric } from '../../lib/observability/store';

type PerformanceMode = 'low' | 'high';

interface RendererSnapshot {
    drawCalls?: number;
    triangles?: number;
    memoryMb?: number;
    objectCount?: number;
    renderer?: string;
}

interface UseGpuObservabilityOptions {
    enabled?: boolean;
    sampleIntervalMs?: number;
    sceneIdentifier?: string;
    mode?: PerformanceMode;
    getRendererSnapshot?: () => RendererSnapshot;
}

interface GpuSample {
    timestamp: number;
    fps: number;
    frameTimeMs: number;
    drawCalls: number;
    memoryMb: number;
    sceneIdentifier: string;
    objectCount: number;
    mode: PerformanceMode;
}

function getJsHeapMb(): number {
    try {
        const perf = performance as Performance & {
            memory?: {
                usedJSHeapSize: number;
            };
        };
        const used = perf.memory?.usedJSHeapSize;
        if (typeof used !== 'number') return 0;
        return Number((used / 1024 / 1024).toFixed(1));
    } catch {
        return 0;
    }
}

function readModeFromStorage(): PerformanceMode {
    if (typeof window === 'undefined') return 'high';
    const value = window.localStorage.getItem('obs.gpu.mode');
    return value === 'low' ? 'low' : 'high';
}

export function useGpuObservability(options: UseGpuObservabilityOptions = {}) {
    const {
        enabled = true,
        sampleIntervalMs = 1000,
        sceneIdentifier = 'unknown-scene',
        mode: externalMode,
        getRendererSnapshot,
    } = options;

    const frameCountRef = useRef(0);
    const rafIdRef = useRef<number | null>(null);
    const lastFrameAtRef = useRef(0);
    const lastSampleAtRef = useRef(0);
    const [latest, setLatest] = useState<GpuSample | null>(null);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;

        let active = true;
        const initialNow = performance.now();
        lastFrameAtRef.current = initialNow;
        lastSampleAtRef.current = initialNow;

        const tick = (now: number) => {
            if (!active) return;

            frameCountRef.current += 1;
            const elapsed = now - lastSampleAtRef.current;

            if (elapsed >= sampleIntervalMs) {
                const fps = (frameCountRef.current * 1000) / elapsed;
                const frameTimeMs = fps > 0 ? 1000 / fps : 0;

                const snapshot = getRendererSnapshot?.() ?? {};
                const memoryMb =
                    typeof snapshot.memoryMb === 'number' ? snapshot.memoryMb : getJsHeapMb();
                const drawCalls = snapshot.drawCalls ?? 0;
                const objectCount = snapshot.objectCount ?? 0;
                const mode = externalMode ?? readModeFromStorage();

                const sample: GpuSample = {
                    timestamp: Date.now(),
                    fps: Number(fps.toFixed(2)),
                    frameTimeMs: Number(frameTimeMs.toFixed(2)),
                    drawCalls,
                    memoryMb,
                    sceneIdentifier,
                    objectCount,
                    mode,
                };

                setLatest(sample);

                queueMicrotask(() => {
                    pushMetric('gpu', {
                        fps: sample.fps,
                        frame_time_ms: sample.frameTimeMs,
                        draw_calls: sample.drawCalls,
                        triangles: snapshot.triangles,
                        memory_mb: sample.memoryMb,
                        renderer: snapshot.renderer,
                        scene_identifier: sample.sceneIdentifier,
                        object_count: sample.objectCount,
                        performance_mode: sample.mode,
                    });
                });

                frameCountRef.current = 0;
                lastSampleAtRef.current = now;
            }

            lastFrameAtRef.current = now;
            rafIdRef.current = requestAnimationFrame(tick);
        };

        rafIdRef.current = requestAnimationFrame(tick);

        return () => {
            active = false;
            if (rafIdRef.current != null) {
                cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
        };
    }, [enabled, externalMode, getRendererSnapshot, sampleIntervalMs, sceneIdentifier]);

    const alertState = useMemo(() => {
        return {
            lowFps: (latest?.fps ?? Infinity) < 30,
            highDrawCalls: (latest?.drawCalls ?? 0) > 300,
        };
    }, [latest]);

    return {
        latest,
        alertState,
    };
}

export function useGpuStatsPanel(enabled: boolean) {
    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;

        let mounted = true;
        let stats: {
            dom: HTMLElement;
            begin: () => void;
            end: () => void;
            showPanel: (index: number) => void;
        } | null = null;
        let rafId: number | null = null;

        void import('stats.js')
            .then((module) => {
                if (!mounted) return;
                const StatsCtor = module.default;
                stats = new StatsCtor();
                stats.showPanel(0);
                stats.dom.style.position = 'fixed';
                stats.dom.style.right = '8px';
                stats.dom.style.bottom = '8px';
                stats.dom.style.zIndex = '2000';
                document.body.appendChild(stats.dom);

                const loop = () => {
                    if (!mounted || !stats) return;
                    stats.begin();
                    stats.end();
                    rafId = requestAnimationFrame(loop);
                };

                rafId = requestAnimationFrame(loop);
            })
            .catch(() => {
                // Optional dependency fallback: silently skip panel.
            });

        return () => {
            mounted = false;
            if (rafId != null) cancelAnimationFrame(rafId);
            if (stats?.dom?.parentNode) {
                stats.dom.parentNode.removeChild(stats.dom);
            }
        };
    }, [enabled]);
}
