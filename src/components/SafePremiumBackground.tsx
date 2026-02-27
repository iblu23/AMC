'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PremiumBackgroundFallback } from '@/components/3d/PremiumBackgroundFallback';
import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary';
import { detectWebGLSupport } from '@/utils/webgl';
import type { PremiumQuality } from '@/components/3d/PremiumBackground';

type PremiumBackgroundComponent = React.ComponentType<{
    quality?: PremiumQuality;
    onProgress?: (progressPercent: number) => void;
    onReady?: () => void;
    onFailure?: (error: Error) => void;
}>;

const QUALITY_OPTIONS: Array<{ id: PremiumQuality; label: string }> = [
    { id: 'auto', label: 'A' },
    { id: 'low', label: 'L' },
    { id: 'medium', label: 'M' },
    { id: 'high', label: 'H' },
];

const QUALITY_STORAGE_KEY = 'premium-bg-quality-v2';

function readStoredQuality(): PremiumQuality {
    if (typeof window === 'undefined') return 'auto';
    const raw = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    return raw === 'auto' || raw === 'low' || raw === 'medium' || raw === 'high' ? raw : 'auto';
}

export function SafePremiumBackground() {
    const [hasError, setHasError] = useState(false);
    const [isWebGLSupported, setIsWebGLSupported] = useState(true);
    const [isMounted, setIsMounted] = useState(false);
    const [isOnline, setIsOnline] = useState(true);
    const [progress, setProgress] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [retryNonce, setRetryNonce] = useState(0);
    const [quality, setQuality] = useState<PremiumQuality>('auto');
    const [PremiumBackground3D, setPremiumBackground3D] =
        useState<PremiumBackgroundComponent | null>(null);

    const handleRuntimeFailure = useCallback(() => {
        setHasError(true);
    }, []);

    const handleProgress = useCallback((nextProgress: number) => {
        setProgress((prev) => Math.max(prev, Math.min(100, Math.round(nextProgress))));
    }, []);

    const handleReady = useCallback(() => {
        setIsReady(true);
        setProgress(100);
    }, []);

    const retryLoading = useCallback(() => {
        setRetryNonce((prev) => prev + 1);
        setHasError(false);
        setIsReady(false);
        setProgress(5);
        setPremiumBackground3D(null);
    }, []);

    useEffect(() => {
        setIsMounted(true);
        setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
        setIsWebGLSupported(detectWebGLSupport());
        setQuality(readStoredQuality());

        const onOnline = () => setIsOnline(true);
        const onOffline = () => setIsOnline(false);

        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);

        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
        };
    }, []);

    useEffect(() => {
        if (!isMounted || !isWebGLSupported) return;

        let cancelled = false;
        setProgress((prev) => Math.max(prev, 10));

        const preloadModule = async () => {
            let attempt = 0;
            let delayMs = 160;
            let lastError: unknown = null;

            while (attempt < 3 && !cancelled) {
                try {
                    if (attempt > 0) {
                        setProgress((prev) => Math.max(prev, 12 + attempt * 8));
                    }
                    const mod = await import('@/components/3d/PremiumBackground');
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
                setHasError(true);
                if (lastError instanceof Error) {
                    handleRuntimeFailure();
                }
            }
        };

        const typedWindow = window as Window & {
            requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        const preloadDuringIdle = () => {
            if (cancelled) return;
            void import('@/components/3d/PremiumBackground').catch(() => undefined);
        };

        const loadPromise = preloadModule();

        let idleId: number | undefined;
        let timeoutId: number | undefined;

        if (typeof typedWindow.requestIdleCallback === 'function') {
            idleId = typedWindow.requestIdleCallback(preloadDuringIdle, { timeout: 900 });
        } else {
            timeoutId = window.setTimeout(preloadDuringIdle, 220);
        }

        return () => {
            cancelled = true;
            void loadPromise;
            if (idleId !== undefined) {
                typedWindow.cancelIdleCallback?.(idleId);
            }
            if (timeoutId !== undefined) {
                window.clearTimeout(timeoutId);
            }
        };
    }, [isMounted, isWebGLSupported, retryNonce, handleRuntimeFailure]);

    const showFallback = !isMounted || hasError || !isWebGLSupported || !PremiumBackground3D;

    const setAndPersistQuality = useCallback((nextQuality: PremiumQuality) => {
        setQuality(nextQuality);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(QUALITY_STORAGE_KEY, nextQuality);
        }
    }, []);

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
                        key={`${retryNonce}-${quality}`}
                        quality={quality}
                        onProgress={handleProgress}
                        onReady={handleReady}
                        onFailure={handleRuntimeFailure}
                    />
                </WebGLErrorBoundary>
            )}

            {loadingOverlay}

            <div className="fixed bottom-4 left-4 z-[5] flex items-center gap-2 pointer-events-auto">
                <div
                    className="rounded-xl border p-1.5 flex items-center gap-1"
                    style={{
                        background: 'rgba(var(--card-rgb), 0.6)',
                        borderColor: 'rgba(var(--border-rgb), 0.32)',
                        backdropFilter: 'blur(8px)',
                    }}
                >
                    {QUALITY_OPTIONS.map((option) => (
                        <button
                            key={option.id}
                            type="button"
                            onClick={() => setAndPersistQuality(option.id)}
                            aria-label={`quality-${option.id}`}
                            className="h-7 min-w-7 px-2 rounded-md text-xs font-medium transition-colors"
                            style={
                                quality === option.id
                                    ? {
                                          background: 'rgba(var(--foreground-rgb), 0.85)',
                                          color: 'rgba(var(--background-rgb), 1)',
                                      }
                                    : {
                                          background: 'rgba(var(--background-rgb), 0.25)',
                                          color: 'rgba(var(--foreground-rgb), 0.9)',
                                      }
                            }
                        >
                            {option.label}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={retryLoading}
                    aria-label="retry-premium-background"
                    className="h-9 px-3 rounded-xl border text-xs font-semibold"
                    style={{
                        background: 'rgba(var(--card-rgb), 0.6)',
                        borderColor: 'rgba(var(--border-rgb), 0.35)',
                        color: 'rgba(var(--foreground-rgb), 0.95)',
                        backdropFilter: 'blur(8px)',
                        opacity: !isOnline ? 0.6 : 1,
                    }}
                    disabled={!isOnline}
                >
                    ↻
                </button>
            </div>
        </>
    );
}
