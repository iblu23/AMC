'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PremiumBackgroundFallback } from '@/features/three-d/components/PremiumBackgroundFallback';
import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary';
import { detectWebGLSupport } from '@/utils/webgl';
import { usePerformanceMeasure } from '@/lib/performance/usePerformanceMeasure';
import { startLongTaskObserver } from '@/lib/performance/longTaskObserver';
import type { PremiumQuality } from '@/features/three-d/types';

type PremiumBackgroundComponent = React.ComponentType<{
    quality?: PremiumQuality;
    onProgress?: (progressPercent: number) => void;
    onReady?: () => void;
    onFailure?: (error: Error) => void;
}>;

type IdleWindow = Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
};

export function shouldLoadPremiumBackground(): boolean {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

    const nav = navigator as Navigator & {
        connection?: { saveData?: boolean };
    };

    return (
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        nav.connection?.saveData !== true
    );
}

function schedulePremiumBackgroundLoad(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => undefined;

    const win = window as IdleWindow;
    let idleId: number | undefined;
    let timerId: number | undefined;
    let loadListener: (() => void) | undefined;
    let cancelled = false;

    const scheduleIdle = () => {
        if (cancelled) return;
        if (typeof win.requestIdleCallback === 'function') {
            idleId = win.requestIdleCallback(callback, { timeout: 2000 });
            return;
        }
        timerId = window.setTimeout(callback, 1500);
    };

    if (document.readyState === 'complete') {
        timerId = window.setTimeout(scheduleIdle, 1200);
    } else {
        loadListener = () => {
            timerId = window.setTimeout(scheduleIdle, 1200);
        };
        window.addEventListener('load', loadListener, { once: true });
    }

    return () => {
        cancelled = true;
        if (loadListener) window.removeEventListener('load', loadListener);
        if (typeof timerId === 'number') window.clearTimeout(timerId);
        if (typeof idleId === 'number' && typeof win.cancelIdleCallback === 'function') {
            win.cancelIdleCallback(idleId);
        }
    };
}

export function SafePremiumBackground() {
    const pathname = usePathname();
    const { isLcpResolved, lcp } = usePerformanceMeasure();
    const [hasError, setHasError] = useState(false);
    const [isWebGLSupported, setIsWebGLSupported] = useState(true);
    const [isMounted, setIsMounted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [restartToken, setRestartToken] = useState(0);
    const [_recoveryAttempts, setRecoveryAttempts] = useState(0);
    const [shouldLoad, setShouldLoad] = useState(false);
    const [PremiumBackground3D, setPremiumBackground3D] =
        useState<PremiumBackgroundComponent | null>(null);
    const longTaskCleanupRef = useRef<(() => void) | null>(null);

    const quality: PremiumQuality = 'auto';
    const shouldSkipWebGLEnhancement = pathname?.endsWith('/cennik') ?? false;

    // LCP-gated loading: wait for LCP or timeout at 3s
    useEffect(() => {
        if (shouldSkipWebGLEnhancement) return;

        // Immediate load if LCP already resolved
        if (isLcpResolved) {
            setShouldLoad(true);
            return;
        }

        // Timeout fallback at 3s
        const timeoutId = window.setTimeout(() => {
            setShouldLoad(true);
        }, 3000);

        return () => window.clearTimeout(timeoutId);
    }, [isLcpResolved, shouldSkipWebGLEnhancement]);

    // Auto-degradation on long tasks
    useEffect(() => {
        if (!shouldLoad || typeof window === 'undefined') return;

        longTaskCleanupRef.current = startLongTaskObserver({
            flushIntervalMs: 5000,
            onFlush: (summary) => {
                if (summary.maxDurationMs > 200) {
                    // Degrade glass effects when long tasks detected
                    document.documentElement.style.setProperty(
                        '--amc-glass-blur-intensity',
                        '4px'
                    );
                    document.documentElement.classList.add('performance-degraded');

                    // Log for debugging (removed in production by compiler)
                    if (process.env.NODE_ENV === 'development') {
                        // eslint-disable-next-line no-console
                        console.warn('[SafePremiumBackground] Long task detected, degrading effects:', summary);
                    }
                }
            },
        });

        return () => {
            longTaskCleanupRef.current?.();
        };
    }, [shouldLoad]);

    const handleRuntimeFailure = useCallback((error?: Error) => {
        const reason = error?.message ?? '';
        const isContextRecoverableIssue =
            reason === 'webgl-context-lost' || reason === 'webgl-context-restored';
        let shouldRecover = false;

        if (isContextRecoverableIssue) {
            setRecoveryAttempts((prev) => {
                if (prev < 2) {
                    shouldRecover = true;
                    return prev + 1;
                }

                return prev;
            });
        }

        if (shouldRecover) {
            setHasError(false);
            setIsReady(false);
            setProgress(5);
            setPremiumBackground3D(null);
            setRestartToken((prev) => prev + 1);
            return;
        }

        setHasError(true);
    }, []);

    const handleProgress = useCallback((nextProgress: number) => {
        setProgress((prev) => Math.max(prev, Math.min(100, Math.round(nextProgress))));
    }, []);

    const handleReady = useCallback(() => {
        setIsReady(true);
        setProgress(100);
        setRecoveryAttempts(0);
    }, []);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if (!isMounted || !isWebGLSupported || shouldSkipWebGLEnhancement || !shouldLoad) return;

        let cancelled = false;
        if (!shouldLoadPremiumBackground()) return;

        const preloadModule = async () => {
            let attempt = 0;
            let delayMs = 160;
            let lastError: unknown = null;

            while (attempt < 3 && !cancelled) {
                try {
                    if (attempt > 0) {
                        setProgress((prev) => Math.max(prev, 12 + attempt * 8));
                    }
                    const mod = await import('@/features/three-d/components/PremiumBackground');
                    if (!cancelled) {
                        setPremiumBackground3D(() => mod.PremiumBackground);
                        setProgress((prev) => Math.max(prev, 25));
                    }
                    return;
                } catch (error) {
                    attempt += 1;
                    lastError = error;
                    if (attempt >= 3) break;
                    await new Promise((resolve) => window.setTimeout(resolve, delayMs));
                    delayMs *= 2;
                }
            }

            if (!cancelled) {
                if (lastError instanceof Error) {
                    handleRuntimeFailure(lastError);
                } else {
                    setHasError(true);
                }
            }
        };

        // Keep the CSS fallback as the default. Three.js is a progressive
        // enhancement and should only load after the page is settled.
        const cancelScheduledLoad = schedulePremiumBackgroundLoad(() => {
            const supportsWebGL = detectWebGLSupport();
            if (!supportsWebGL) {
                setIsWebGLSupported(false);
                return;
            }
            setProgress((prev) => Math.max(prev, 10));
            if (!cancelled) void preloadModule();
        });

        return () => {
            cancelled = true;
            cancelScheduledLoad?.();
        };
    }, [
        isMounted,
        isWebGLSupported,
        shouldSkipWebGLEnhancement,
        shouldLoad,
        handleRuntimeFailure,
        restartToken,
    ]);

    const showFallback = !isMounted || hasError || !isWebGLSupported || !PremiumBackground3D;

    const loadingOverlay = useMemo(() => {
        if (isReady || showFallback) return null;

        return (
            <div className="fixed bottom-4 right-4 z-[5] pointer-events-none">
                <div
                    className="w-48 rounded-xl border p-2"
                    style={{
                        background: 'rgba(var(--card-rgb), 0.66)',
                        borderColor: 'rgba(var(--border-rgb), 0.35)',
                        backdropFilter: 'blur(8px)',
                    }}
                >
                    <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ background: 'rgba(var(--muted-rgb), 0.35)' }}
                    >
                        <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                                width: `${Math.min(100, Math.max(0, progress))}%`,
                                background: 'rgba(var(--foreground-rgb), 0.75)',
                            }}
                        />
                    </div>
                </div>
            </div>
        );
    }, [isReady, progress, showFallback]);

    return (
        <>
            {showFallback ? (
                <PremiumBackgroundFallback />
            ) : (
                <WebGLErrorBoundary
                    fallback={<PremiumBackgroundFallback />}
                    onError={handleRuntimeFailure}
                >
                    <PremiumBackground3D
                        key={`premium-background-${restartToken}`}
                        quality={quality}
                        onProgress={handleProgress}
                        onReady={handleReady}
                        onFailure={handleRuntimeFailure}
                    />
                </WebGLErrorBoundary>
            )}

            {loadingOverlay}
            {/* LCP timing debug (dev only) */}
            {process.env.NODE_ENV === 'development' && lcp && (
                <div
                    className="fixed bottom-4 left-4 z-[100] px-2 py-1 text-xs rounded"
                    style={{
                        background: 'rgba(0,0,0,0.7)',
                        color: '#fff',
                        fontFamily: 'monospace',
                    }}
                >
                    LCP: {Math.round(lcp.loadTime)}ms | 3D: {shouldLoad ? 'loaded' : 'waiting'}
                </div>
            )}
        </>
    );
}
