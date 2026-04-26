'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
    getBrowserInfo,
    isBraveSync,
    isOpera,
    supportsBackdropFilter,
    supportsContainerQueries,
    supportsHasSelector,
    supportsCSSProperty,
    supportsAspectRatio,
    supportsColorMix,
    type BrowserInfo,
} from '@/utils/browserDetection';
import { detectWebGLCapabilities, type WebGLCapabilities } from '@/utils/webgl';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type HardwareTier = 'high' | 'mid' | 'low';
export type ImageQuality = 'high' | 'medium' | 'low';

export interface NetworkInfo {
    effectiveType: '4g' | '3g' | '2g' | 'slow-2g' | 'unknown';
    saveData: boolean;
    downlinkMbps: number;
}

export interface CSSFeatures {
    backdropFilter: boolean;
    containerQueries: boolean;
    hasSelector: boolean;
    cssProperty: boolean;
    aspectRatio: boolean;
    colorMix: boolean;
}

export interface PerformanceSnapshot {
    // Source signals
    browser: BrowserInfo;
    hardwareTier: HardwareTier;
    webgl: WebGLCapabilities;
    css: CSSFeatures;
    network: NetworkInfo;
    cores: number;
    deviceMemoryGB: number;
    devicePixelRatio: number;
    reducedMotion: boolean;
    lowPowerMode: boolean;
    braveShieldsActive: boolean;
    operaGXThrottled: boolean;

    // Derived flags
    enableGlassmorphism: boolean;
    enableParallax: boolean;
    enable3D: boolean;
    enableSpringAnimations: boolean;
    imageQuality: ImageQuality;
    maxConcurrentAnimations: number;
    targetFps: 60 | 30;
}

// ---------------------------------------------------------------------------
//  Defaults (SSR-safe)
// ---------------------------------------------------------------------------

const SSR_BROWSER: BrowserInfo = {
    isMobile: false,
    isTablet: false,
    isIPad: false,
    isTouchDevice: false,
    isIOS: false,
    isAndroid: false,
    isSafari: false,
    isFirefox: false,
    isChrome: false,
    isChromium: false,
    isEdge: false,
    isOpera: false,
    isBrave: false,
    isVivaldi: false,
    isSamsungInternet: false,
    supportsBackdropFilter: false,
    supportsGrid: true,
    supportsFlexGap: true,
    prefersReducedMotion: false,
    prefersDarkMode: false,
    isHighDPI: false,
};

const SSR_WEBGL: WebGLCapabilities = {
    supported: false,
    webgl2: false,
    renderer: null,
    maxTextureSize: 0,
};

const DEFAULT_SNAPSHOT: PerformanceSnapshot = {
    browser: SSR_BROWSER,
    hardwareTier: 'mid',
    webgl: SSR_WEBGL,
    css: {
        backdropFilter: false,
        containerQueries: false,
        hasSelector: false,
        cssProperty: false,
        aspectRatio: false,
        colorMix: false,
    },
    network: { effectiveType: 'unknown', saveData: false, downlinkMbps: 10 },
    cores: 4,
    deviceMemoryGB: 4,
    devicePixelRatio: 1,
    reducedMotion: false,
    lowPowerMode: false,
    braveShieldsActive: false,
    operaGXThrottled: false,
    enableGlassmorphism: true,
    enableParallax: true,
    enable3D: true,
    enableSpringAnimations: true,
    imageQuality: 'high',
    maxConcurrentAnimations: 20,
    targetFps: 60,
};

// ---------------------------------------------------------------------------
//  Detection helpers (pure, run once)
// ---------------------------------------------------------------------------

function detectNetwork(): NetworkInfo {
    if (typeof navigator === 'undefined') {
        return { effectiveType: 'unknown', saveData: false, downlinkMbps: 10 };
    }
    const conn = (
        navigator as Navigator & {
            connection?: {
                effectiveType?: string;
                saveData?: boolean;
                downlink?: number;
            };
        }
    ).connection;
    if (!conn) {
        return { effectiveType: 'unknown', saveData: false, downlinkMbps: 10 };
    }
    const et = conn.effectiveType;
    const valid: NetworkInfo['effectiveType'][] = ['4g', '3g', '2g', 'slow-2g'];
    return {
        effectiveType: valid.includes(et as NetworkInfo['effectiveType'])
            ? (et as NetworkInfo['effectiveType'])
            : 'unknown',
        saveData: !!conn.saveData,
        downlinkMbps: typeof conn.downlink === 'number' ? conn.downlink : 10,
    };
}

function detectCSSFeatures(): CSSFeatures {
    return {
        backdropFilter: supportsBackdropFilter(),
        containerQueries: supportsContainerQueries(),
        hasSelector: supportsHasSelector(),
        cssProperty: supportsCSSProperty(),
        aspectRatio: supportsAspectRatio(),
        colorMix: supportsColorMix(),
    };
}

function detectBraveShields(webgl: WebGLCapabilities): boolean {
    if (typeof window === 'undefined') return false;
    if (!isBraveSync()) return false;
    // Brave Shields blocks WEBGL_debug_renderer_info — if renderer is null
    // despite WebGL being supported, shields are likely active
    if (webgl.supported && webgl.renderer === null) return true;
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const active = ext === null;
        const lose = gl.getExtension('WEBGL_lose_context');
        lose?.loseContext();
        return active;
    } catch {
        return true;
    }
}

/**
 * Opera GX CPU limiter detection via a quick Web Worker computation benchmark.
 * A suspiciously slow result indicates throttling.
 */
function detectOperaGXThrottling(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
        return Promise.resolve(false);
    }
    if (!isOpera()) return Promise.resolve(false);

    return new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => resolve(false), 3000);
        try {
            const code = `
                self.onmessage = function() {
                    const start = performance.now();
                    let sum = 0;
                    for (let i = 0; i < 2e6; i++) sum += Math.sqrt(i);
                    const elapsed = performance.now() - start;
                    self.postMessage(elapsed);
                };
            `;
            const blob = new Blob([code], { type: 'application/javascript' });
            const url = URL.createObjectURL(blob);
            const worker = new Worker(url);
            worker.onmessage = (e: MessageEvent<number>) => {
                clearTimeout(timeout);
                worker.terminate();
                URL.revokeObjectURL(url);
                // On an un-throttled mid-tier CPU this completes in ~15-40ms.
                // Opera GX limiter at 25-50% easily pushes it above 120ms.
                resolve(e.data > 120);
            };
            worker.onerror = () => {
                clearTimeout(timeout);
                worker.terminate();
                URL.revokeObjectURL(url);
                resolve(false);
            };
            worker.postMessage(null);
        } catch {
            clearTimeout(timeout);
            resolve(false);
        }
    });
}

function classifyTier(
    cores: number,
    memGB: number,
    dpr: number,
    webgl: WebGLCapabilities
): HardwareTier {
    if (cores >= 6 && memGB >= 6 && webgl.webgl2 && dpr >= 2) return 'high';
    if (cores >= 4 && memGB >= 4 && webgl.webgl2) return 'mid';
    return 'low';
}

function deriveImageQuality(tier: HardwareTier, net: NetworkInfo): ImageQuality {
    if (net.saveData || net.effectiveType === 'slow-2g' || net.effectiveType === '2g') return 'low';
    if (tier === 'low' || net.effectiveType === '3g') return 'medium';
    return 'high';
}

function buildSnapshot(
    browser: BrowserInfo,
    webgl: WebGLCapabilities,
    css: CSSFeatures,
    network: NetworkInfo,
    reducedMotion: boolean,
    lowPower: boolean,
    braveShields: boolean,
    operaGX: boolean
): PerformanceSnapshot {
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
    const deviceMemoryGB =
        typeof navigator !== 'undefined'
            ? ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4)
            : 4;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    let tier = classifyTier(cores, deviceMemoryGB, dpr, webgl);

    // Downgrade tier when Brave Shields blocks GPU info
    if (braveShields && tier === 'high') tier = 'mid';
    // Downgrade when Opera GX throttles CPU
    if (operaGX && tier !== 'low') tier = tier === 'high' ? 'mid' : 'low';
    // Downgrade on constrained networks
    if (network.saveData && tier !== 'low') tier = tier === 'high' ? 'mid' : 'low';

    const effectiveTier = tier;
    const noMotion = reducedMotion || lowPower;

    return {
        browser,
        hardwareTier: effectiveTier,
        webgl,
        css,
        network,
        cores,
        deviceMemoryGB,
        devicePixelRatio: dpr,
        reducedMotion,
        lowPowerMode: lowPower,
        braveShieldsActive: braveShields,
        operaGXThrottled: operaGX,

        enableGlassmorphism: css.backdropFilter && effectiveTier !== 'low' && !noMotion,
        enableParallax: effectiveTier === 'high' && !noMotion && !browser.isMobile,
        enable3D: webgl.supported && effectiveTier !== 'low' && !noMotion,
        enableSpringAnimations: effectiveTier !== 'low' && !noMotion,
        imageQuality: deriveImageQuality(effectiveTier, network),
        maxConcurrentAnimations: noMotion
            ? 0
            : effectiveTier === 'high'
              ? 30
              : effectiveTier === 'mid'
                ? 12
                : 4,
        targetFps: effectiveTier === 'high' && !noMotion ? 60 : 30,
    };
}

// ---------------------------------------------------------------------------
//  Context
// ---------------------------------------------------------------------------

const PerformanceContext = createContext<PerformanceSnapshot>(DEFAULT_SNAPSHOT);

// ---------------------------------------------------------------------------
//  Provider
// ---------------------------------------------------------------------------

export function PerformanceProvider({ children }: { children: ReactNode }) {
    // Stable ref to avoid re-renders — exposed through the context value only
    // when the async detection phase completes.
    const snapshotRef = useRef<PerformanceSnapshot>(DEFAULT_SNAPSHOT);
    const [snapshot, setSnapshot] = useState<PerformanceSnapshot>(DEFAULT_SNAPSHOT);

    useEffect(() => {
        let cancelled = false;
        let idleId: number | undefined;
        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        // --- Lightweight synchronous detection (immediate) ---
        const browser = getBrowserInfo();
        const css = detectCSSFeatures();
        const network = detectNetwork();
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Build an initial snapshot without heavy GPU probes.
        const initial = buildSnapshot(
            browser,
            SSR_WEBGL,
            css,
            network,
            reducedMotion,
            false,
            false,
            false
        );
        snapshotRef.current = initial;
        if (!cancelled) setSnapshot(initial);

        const runHeavyDetectors = () => {
            if (cancelled) return;
            const webgl = detectWebGLCapabilities();
            const braveShields = detectBraveShields(webgl);
            const base = buildSnapshot(
                browser,
                webgl,
                css,
                detectNetwork(),
                snapshotRef.current.reducedMotion,
                snapshotRef.current.lowPowerMode,
                braveShields,
                snapshotRef.current.operaGXThrottled
            );
            snapshotRef.current = base;
            if (!cancelled) setSnapshot(base);

            // Async tail probes after WebGL settles.
            void (async () => {
                const [operaGX, lowPower] = await Promise.all([
                    detectOperaGXThrottling(),
                    detectLowPower(),
                ]);
                if (cancelled) return;
                const full = buildSnapshot(
                    browser,
                    webgl,
                    css,
                    detectNetwork(),
                    snapshotRef.current.reducedMotion,
                    lowPower,
                    braveShields,
                    operaGX
                );
                snapshotRef.current = full;
                setSnapshot(full);
            })();
        };

        if (typeof win.requestIdleCallback === 'function') {
            idleId = win.requestIdleCallback(runHeavyDetectors, { timeout: 5000 });
        } else {
            idleId = window.setTimeout(runHeavyDetectors, 2500);
        }

        // Listen for reduced-motion changes
        const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMotionChange = (e: MediaQueryListEvent) => {
            const updated = buildSnapshot(
                browser,
                snapshotRef.current.webgl,
                css,
                snapshotRef.current.network,
                e.matches,
                snapshotRef.current.lowPowerMode,
                snapshotRef.current.braveShieldsActive,
                snapshotRef.current.operaGXThrottled
            );
            snapshotRef.current = updated;
            setSnapshot(updated);
        };
        mql.addEventListener('change', onMotionChange);

        // Listen for network changes
        const conn = (
            navigator as Navigator & {
                connection?: EventTarget & {
                    effectiveType?: string;
                    saveData?: boolean;
                    downlink?: number;
                };
            }
        ).connection;
        const onNetworkChange = () => {
            const updatedNet = detectNetwork();
            const updated = buildSnapshot(
                browser,
                snapshotRef.current.webgl,
                css,
                updatedNet,
                snapshotRef.current.reducedMotion,
                snapshotRef.current.lowPowerMode,
                snapshotRef.current.braveShieldsActive,
                snapshotRef.current.operaGXThrottled
            );
            snapshotRef.current = updated;
            setSnapshot(updated);
        };
        conn?.addEventListener('change', onNetworkChange);

        return () => {
            cancelled = true;
            if (typeof idleId === 'number') {
                if (typeof win.cancelIdleCallback === 'function') {
                    win.cancelIdleCallback(idleId);
                } else {
                    window.clearTimeout(idleId);
                }
            }
            mql.removeEventListener('change', onMotionChange);
            conn?.removeEventListener('change', onNetworkChange);
        };
    }, []);

    return <PerformanceContext.Provider value={snapshot}>{children}</PerformanceContext.Provider>;
}

// ---------------------------------------------------------------------------
//  Hook
// ---------------------------------------------------------------------------

export function usePerformanceContext(): PerformanceSnapshot {
    return useContext(PerformanceContext);
}

// ---------------------------------------------------------------------------
//  Low-power / battery helper (async)
// ---------------------------------------------------------------------------

async function detectLowPower(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !('getBattery' in navigator)) return false;
    try {
        const battery = await (
            navigator as Navigator & {
                getBattery: () => Promise<{ level: number; charging: boolean }>;
            }
        ).getBattery();
        return battery.level < 0.2 || (!battery.charging && battery.level < 0.3);
    } catch {
        return false;
    }
}
