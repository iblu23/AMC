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

export function SafePremiumBackground() {
    const [hasError, setHasError] = useState(false);
    const [isWebGLSupported, setIsWebGLSupported] = useState(true);
    const [isMounted, setIsMounted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [restartToken, setRestartToken] = useState(0);
    const [_recoveryAttempts, setRecoveryAttempts] = useState(0);
    const [PremiumBackground3D, setPremiumBackground3D] =
        useState<PremiumBackgroundComponent | null>(null);

    const quality: PremiumQuality = 'auto';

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
        setIsWebGLSupported(detectWebGLSupport());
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
                if (lastError instanceof Error) {
                    handleRuntimeFailure(lastError);
                } else {
                    setHasError(true);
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
    }, [isMounted, isWebGLSupported, handleRuntimeFailure, restartToken]);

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
        </>
    );
}
