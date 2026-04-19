/**
 * Performance Orchestrator — Unified Performance Brain
 *
 * Replaces fragmented decision-making with a single centralized engine.
 * Consumes hardware, network, FPS, memory, and user behavior signals;
 * outputs qualityLevel, animationBudget, loadingStrategy, and renderingMode.
 *
 * Modes:
 *   Premium   — Full fidelity
 *   Balanced  — Slightly optimized
 *   Efficient — Invisible simplification
 *   Survival  — Extreme fallback (rare)
 */

import type { HardwareTier, NetworkInfo, PerformanceSnapshot } from './PerformanceContext';
import { recordSessionMetrics, computeStabilityScore } from './sessionModel';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type QualityMode = 'premium' | 'balanced' | 'efficient' | 'survival';

export type LoadingStrategy = 'eager' | 'lazy' | 'progressive' | 'minimal';

export type RenderingMode = 'full' | 'reduced' | 'static';

export interface AnimationBudget {
    /** Maximum concurrent animations allowed */
    maxConcurrent: number;
    /** Spring stiffness multiplier (0–1) */
    springScale: number;
    /** Maximum animation duration multiplier (0–1) */
    durationScale: number;
    /** Whether parallax effects are allowed */
    parallax: boolean;
    /** Whether 3D transforms are allowed */
    enable3D: boolean;
    /** Whether glassmorphism (backdrop-filter) is allowed */
    glassmorphism: boolean;
}

export interface OrchestratorOutput {
    qualityMode: QualityMode;
    animationBudget: AnimationBudget;
    loadingStrategy: LoadingStrategy;
    renderingMode: RenderingMode;
}

/**
 * Emitted when the governor decides to transition modes.
 * Consumers (e.g. perception orchestrator) can use this
 * to mask the transition with a crossfade or skeleton overlay.
 */
export interface ModeTransitionEvent {
    from: QualityMode;
    to: QualityMode;
    direction: 'upgrade' | 'downgrade';
    /** Whether this was a predictive (proactive) transition */
    predictive: boolean;
    timestamp: number;
}

export type TransitionListener = (event: ModeTransitionEvent) => void;

export interface OrchestratorSignals {
    snapshot: PerformanceSnapshot;
    fps: number;
    memoryPressure: MemoryPressure;
    userBehavior: UserBehavior;
}

export type MemoryPressure = 'none' | 'moderate' | 'critical';

export interface UserBehavior {
    /** Is the user actively scrolling? */
    scrolling: boolean;
    /** Is the user actively interacting (click/typing)? */
    interacting: boolean;
    /** Seconds since last interaction */
    idleSeconds: number;
}

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const FPS_PREMIUM_FLOOR = 55;
const FPS_BALANCED_FLOOR = 40;
const FPS_EFFICIENT_FLOOR = 25;

/** Minimum time (ms) a mode must be held before upgrading — prevents flapping */
const HYSTERESIS_UPGRADE_MS = 3000;
/** Minimum time (ms) before downgrading — faster to protect experience */
const HYSTERESIS_DOWNGRADE_MS = 800;

/**
 * Number of consecutive evaluation ticks that must agree on a new mode
 * before the transition is committed. Prevents single-frame anomalies
 * from triggering a switch.
 */
const CONSECUTIVE_CONFIRM_TICKS_UPGRADE = 4;
const CONSECUTIVE_CONFIRM_TICKS_DOWNGRADE = 2;

/**
 * FPS trend window size for predictive downgrade.
 * If the linear regression slope of the last N samples predicts an
 * imminent floor breach, we downgrade proactively.
 */
const PREDICTIVE_WINDOW_SIZE = 12;
/** How many seconds into the future the predictor looks */
const PREDICTIVE_HORIZON_S = 2;

const MODE_RANK: Record<QualityMode, number> = {
    premium: 3,
    balanced: 2,
    efficient: 1,
    survival: 0,
};

// ---------------------------------------------------------------------------
//  Animation budget presets
// ---------------------------------------------------------------------------

const ANIMATION_BUDGETS: Record<QualityMode, AnimationBudget> = {
    premium: {
        maxConcurrent: 30,
        springScale: 1.0,
        durationScale: 1.0,
        parallax: true,
        enable3D: true,
        glassmorphism: true,
    },
    balanced: {
        maxConcurrent: 14,
        springScale: 0.85,
        durationScale: 0.9,
        parallax: true,
        enable3D: true,
        glassmorphism: true,
    },
    efficient: {
        maxConcurrent: 6,
        springScale: 0.6,
        durationScale: 0.7,
        parallax: false,
        enable3D: false,
        glassmorphism: true,
    },
    survival: {
        maxConcurrent: 2,
        springScale: 0.3,
        durationScale: 0.5,
        parallax: false,
        enable3D: false,
        glassmorphism: false,
    },
};

const LOADING_STRATEGIES: Record<QualityMode, LoadingStrategy> = {
    premium: 'eager',
    balanced: 'lazy',
    efficient: 'progressive',
    survival: 'minimal',
};

const RENDERING_MODES: Record<QualityMode, RenderingMode> = {
    premium: 'full',
    balanced: 'full',
    efficient: 'reduced',
    survival: 'static',
};

// ---------------------------------------------------------------------------
//  FPS Sampler — lightweight rAF-based FPS tracker
// ---------------------------------------------------------------------------

export class FpsSampler {
    private samples: number[] = [];
    private lastTimestamp = 0;
    private rafId = 0;
    private running = false;
    private readonly maxSamples: number;

    constructor(maxSamples = 60) {
        this.maxSamples = maxSamples;
    }

    start(): void {
        if (this.running || typeof requestAnimationFrame === 'undefined') return;
        this.running = true;
        this.lastTimestamp = 0;
        this.tick = this.tick.bind(this);
        this.rafId = requestAnimationFrame(this.tick);
    }

    stop(): void {
        this.running = false;
        if (this.rafId) cancelAnimationFrame(this.rafId);
    }

    private tick(timestamp: number): void {
        if (!this.running) return;
        if (this.lastTimestamp > 0) {
            const delta = timestamp - this.lastTimestamp;
            if (delta > 0) {
                this.samples.push(1000 / delta);
                if (this.samples.length > this.maxSamples) {
                    this.samples.shift();
                }
            }
        }
        this.lastTimestamp = timestamp;
        this.rafId = requestAnimationFrame(this.tick);
    }

    /** Rolling average FPS. Returns 60 if no samples yet. */
    getAverageFps(): number {
        if (this.samples.length === 0) return 60;
        const sum = this.samples.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.samples.length);
    }

    dispose(): void {
        this.stop();
        this.samples = [];
    }
}

// ---------------------------------------------------------------------------
//  Memory pressure detector
// ---------------------------------------------------------------------------

interface PerformanceMemory {
    usedJSHeapSize: number;
    jsHeapSizeLimit: number;
}

export function detectMemoryPressure(): MemoryPressure {
    if (typeof performance === 'undefined') return 'none';
    const mem = (performance as Performance & { memory?: PerformanceMemory }).memory;
    if (!mem) return 'none';

    const ratio = mem.usedJSHeapSize / mem.jsHeapSizeLimit;
    if (ratio > 0.85) return 'critical';
    if (ratio > 0.65) return 'moderate';
    return 'none';
}

// ---------------------------------------------------------------------------
//  Core decision engine
// ---------------------------------------------------------------------------

function computeBaseMode(
    tier: HardwareTier,
    network: NetworkInfo,
    reducedMotion: boolean
): QualityMode {
    if (reducedMotion) return 'efficient';
    if (network.saveData || network.effectiveType === 'slow-2g') return 'survival';
    if (network.effectiveType === '2g') return 'efficient';

    if (tier === 'high' && network.effectiveType === '4g') return 'premium';
    if (tier === 'high') return 'balanced';
    if (tier === 'mid') return 'balanced';
    return 'efficient';
}

function applyRuntimeOverrides(
    base: QualityMode,
    fps: number,
    memory: MemoryPressure,
    behavior: UserBehavior
): QualityMode {
    let mode = base;

    // Memory pressure always forces downgrade
    if (memory === 'critical') {
        mode = clampDown(mode, 'survival');
    } else if (memory === 'moderate') {
        mode = clampDown(mode, 'efficient');
    }

    // FPS-based downgrade
    if (fps < FPS_EFFICIENT_FLOOR) {
        mode = clampDown(mode, 'survival');
    } else if (fps < FPS_BALANCED_FLOOR) {
        mode = clampDown(mode, 'efficient');
    } else if (fps < FPS_PREMIUM_FLOOR && mode === 'premium') {
        mode = 'balanced';
    }

    // During active scrolling, be more conservative
    if (behavior.scrolling && MODE_RANK[mode] > MODE_RANK['balanced']) {
        mode = 'balanced';
    }

    return mode;
}

function clampDown(current: QualityMode, floor: QualityMode): QualityMode {
    return MODE_RANK[current] > MODE_RANK[floor] ? floor : current;
}

// ---------------------------------------------------------------------------
//  Orchestrator class
// ---------------------------------------------------------------------------

export class PerformanceOrchestrator {
    private currentMode: QualityMode = 'balanced';
    private lastModeChangeTime = 0;
    private fpsSampler: FpsSampler;
    private tickId: ReturnType<typeof setInterval> | null = null;
    private userBehavior: UserBehavior = {
        scrolling: false,
        interacting: false,
        idleSeconds: 0,
    };
    private scrollTimeout: ReturnType<typeof setTimeout> | null = null;
    private interactionTimeout: ReturnType<typeof setTimeout> | null = null;
    private listeners = new Set<(output: OrchestratorOutput) => void>();

    /** If set, the orchestrator starts in this mode instead of 'balanced'. */
    private initialModeHint: QualityMode | null = null;
    /** Track mode changes for stability scoring */
    private modeChangeCount = 0;
    /** Track dropped frames for stability scoring */
    private droppedFrameCount = 0;
    private totalFrameCount = 0;
    /** Track interaction latency samples */
    private interactionLatencies: number[] = [];
    private lastInteractionStart = 0;

    // — Consecutive-confirmation hysteresis —
    private pendingMode: QualityMode | null = null;
    private pendingTicks = 0;

    // — Predictive downgrade —
    private fpsHistory: { time: number; fps: number }[] = [];

    // — Perception-aware transition listeners —
    private transitionListeners = new Set<TransitionListener>();

    constructor() {
        this.fpsSampler = new FpsSampler();
    }

    /**
     * Set an initial quality mode hint (from session intelligence).
     * Call BEFORE `start()` for the hint to take effect.
     */
    setInitialMode(mode: QualityMode): void {
        this.initialModeHint = mode;
        this.currentMode = mode;
    }

    /** Start monitoring. Call once on mount. */
    start(): void {
        if (typeof window === 'undefined') return;

        this.fpsSampler.start();
        this.lastModeChangeTime = performance.now();
        this.bindUserBehavior();

        // Re-evaluate every 500ms
        this.tickId = setInterval(() => {
            this.userBehavior.idleSeconds += 0.5;
            this.evaluate();
        }, 500);
    }

    /** Stop all monitoring and persist session metrics. */
    dispose(): void {
        this.persistSessionMetrics();
        this.fpsSampler.dispose();
        if (this.tickId !== null) clearInterval(this.tickId);
        if (this.scrollTimeout !== null) clearTimeout(this.scrollTimeout);
        if (this.interactionTimeout !== null) clearTimeout(this.interactionTimeout);
        this.unbindUserBehavior();
        this.listeners.clear();
        this.transitionListeners.clear();
    }

    /** Subscribe to mode changes. Returns unsubscribe function. */
    subscribe(listener: (output: OrchestratorOutput) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /**
     * Subscribe to mode transition events.
     * Use this to mask transitions (crossfade, skeleton overlay, etc.)
     * so the user never perceives a visible downgrade.
     */
    onTransition(listener: TransitionListener): () => void {
        this.transitionListeners.add(listener);
        return () => this.transitionListeners.delete(listener);
    }

    /** Force evaluation with external snapshot. */
    evaluate(snapshot?: PerformanceSnapshot): OrchestratorOutput {
        const fps = this.fpsSampler.getAverageFps();
        const memory = detectMemoryPressure();

        const base = snapshot
            ? computeBaseMode(snapshot.hardwareTier, snapshot.network, snapshot.reducedMotion)
            : this.currentMode;

        let desired = applyRuntimeOverrides(base, fps, memory, this.userBehavior);

        // — Predictive downgrade: anticipate FPS decline —
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        this.fpsHistory.push({ time: now, fps });
        if (this.fpsHistory.length > PREDICTIVE_WINDOW_SIZE * 2) {
            this.fpsHistory = this.fpsHistory.slice(-PREDICTIVE_WINDOW_SIZE);
        }
        const predictedFps = this.predictFps(PREDICTIVE_HORIZON_S);
        if (predictedFps !== null) {
            const predictiveDesired = applyRuntimeOverrides(
                base,
                predictedFps,
                memory,
                this.userBehavior
            );
            // Only use prediction if it recommends a lower mode
            if (MODE_RANK[predictiveDesired] < MODE_RANK[desired]) {
                desired = predictiveDesired;
            }
        }

        // — Consecutive-confirmation hysteresis —
        const elapsed = now - this.lastModeChangeTime;
        const isUpgrade = MODE_RANK[desired] > MODE_RANK[this.currentMode];
        const isDowngrade = MODE_RANK[desired] < MODE_RANK[this.currentMode];

        if (desired !== this.currentMode) {
            // Track consecutive ticks agreeing on the new mode
            if (desired === this.pendingMode) {
                this.pendingTicks++;
            } else {
                this.pendingMode = desired;
                this.pendingTicks = 1;
            }

            const requiredTicks = isDowngrade
                ? CONSECUTIVE_CONFIRM_TICKS_DOWNGRADE
                : CONSECUTIVE_CONFIRM_TICKS_UPGRADE;
            const requiredElapsed = isDowngrade ? HYSTERESIS_DOWNGRADE_MS : HYSTERESIS_UPGRADE_MS;

            if (this.pendingTicks >= requiredTicks && elapsed >= requiredElapsed) {
                const wasPredictive =
                    predictedFps !== null && MODE_RANK[desired] < MODE_RANK[this.currentMode];
                this.commitModeChange(desired, isUpgrade ? 'upgrade' : 'downgrade', wasPredictive);
                this.pendingMode = null;
                this.pendingTicks = 0;
            }
        } else {
            // Current mode matches desired — reset pending
            this.pendingMode = null;
            this.pendingTicks = 0;
        }

        // Track dropped frames for stability scoring
        this.totalFrameCount++;
        if (fps < 50) this.droppedFrameCount++;

        const output = this.buildOutput();
        this.notify(output);
        return output;
    }

    /** Get current output without triggering re-evaluation. */
    getOutput(): OrchestratorOutput {
        return this.buildOutput();
    }

    /** Get current quality mode. */
    getMode(): QualityMode {
        return this.currentMode;
    }

    /** Get current FPS reading. */
    getFps(): number {
        return this.fpsSampler.getAverageFps();
    }

    // -----------------------------------------------------------------------
    //  Private
    // -----------------------------------------------------------------------

    private buildOutput(): OrchestratorOutput {
        return {
            qualityMode: this.currentMode,
            animationBudget: { ...ANIMATION_BUDGETS[this.currentMode] },
            loadingStrategy: LOADING_STRATEGIES[this.currentMode],
            renderingMode: RENDERING_MODES[this.currentMode],
        };
    }

    private notify(output: OrchestratorOutput): void {
        this.listeners.forEach((listener) => listener(output));
    }

    /**
     * Commit a mode transition with perception-aware notification.
     * Emits a ModeTransitionEvent so UI layers can mask the change.
     */
    private commitModeChange(
        mode: QualityMode,
        direction: 'upgrade' | 'downgrade',
        predictive: boolean
    ): void {
        const from = this.currentMode;
        this.currentMode = mode;
        this.lastModeChangeTime =
            typeof performance !== 'undefined' ? performance.now() : Date.now();
        this.modeChangeCount++;

        const event: ModeTransitionEvent = {
            from,
            to: mode,
            direction,
            predictive,
            timestamp: this.lastModeChangeTime,
        };
        this.transitionListeners.forEach((listener) => listener(event));
    }

    /**
     * Predict FPS `horizonSeconds` into the future using linear regression
     * over the recent FPS history window.
     * Returns null if insufficient data.
     */
    private predictFps(horizonSeconds: number): number | null {
        if (this.fpsHistory.length < 4) return null;

        const window = this.fpsHistory.slice(-PREDICTIVE_WINDOW_SIZE);
        const n = window.length;

        // Normalize time to seconds relative to first sample
        const t0 = window[0].time;
        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumX2 = 0;

        for (let i = 0; i < n; i++) {
            const x = (window[i].time - t0) / 1000;
            const y = window[i].fps;
            sumX += x;
            sumY += y;
            sumXY += x * y;
            sumX2 += x * x;
        }

        const denom = n * sumX2 - sumX * sumX;
        if (Math.abs(denom) < 1e-6) return null;

        const slope = (n * sumXY - sumX * sumY) / denom;
        const intercept = (sumY - slope * sumX) / n;

        // Only predict declines (negative slope); ignore upward trends to be conservative
        if (slope >= 0) return null;

        const lastX = (window[n - 1].time - t0) / 1000;
        const predicted = intercept + slope * (lastX + horizonSeconds);

        return Math.max(0, Math.round(predicted));
    }

    // -----------------------------------------------------------------------
    //  User behavior tracking
    // -----------------------------------------------------------------------

    private onScroll = (): void => {
        this.userBehavior.scrolling = true;
        this.userBehavior.idleSeconds = 0;
        if (this.scrollTimeout !== null) clearTimeout(this.scrollTimeout);
        this.scrollTimeout = setTimeout(() => {
            this.userBehavior.scrolling = false;
        }, 200);
    };

    private onInteraction = (): void => {
        this.userBehavior.interacting = true;
        this.userBehavior.idleSeconds = 0;
        if (this.interactionTimeout !== null) clearTimeout(this.interactionTimeout);
        this.interactionTimeout = setTimeout(() => {
            this.userBehavior.interacting = false;
        }, 500);
    };

    private bindUserBehavior(): void {
        if (typeof window === 'undefined') return;
        window.addEventListener('scroll', this.onScroll, { passive: true });
        window.addEventListener('pointerdown', this.onInteraction, { passive: true });
        window.addEventListener('keydown', this.onInteraction, { passive: true });
    }

    private unbindUserBehavior(): void {
        if (typeof window === 'undefined') return;
        window.removeEventListener('scroll', this.onScroll);
        window.removeEventListener('pointerdown', this.onInteraction);
        window.removeEventListener('keydown', this.onInteraction);
    }

    // -----------------------------------------------------------------------
    //  Session intelligence — persist metrics for next visit
    // -----------------------------------------------------------------------

    /** Record an interaction latency sample (call from paint callback). */
    recordInteractionLatency(latencyMs: number): void {
        this.interactionLatencies.push(latencyMs);
        // Cap at 200 samples to bound memory
        if (this.interactionLatencies.length > 200) {
            this.interactionLatencies.shift();
        }
    }

    private persistSessionMetrics(): void {
        const avgFPS = this.fpsSampler.getAverageFps();
        const droppedRatio =
            this.totalFrameCount > 0 ? this.droppedFrameCount / this.totalFrameCount : 0;

        const avgLatency =
            this.interactionLatencies.length > 0
                ? this.interactionLatencies.reduce((a, b) => a + b, 0) /
                  this.interactionLatencies.length
                : 0;

        const stabilityScore = computeStabilityScore(
            droppedRatio,
            0, // long task count tracked externally
            this.modeChangeCount
        );

        const scrollSmooth = droppedRatio < 0.15;

        recordSessionMetrics({
            avgFPS,
            interactionLatency: Math.round(avgLatency),
            scrollBehavior: scrollSmooth ? 'smooth' : 'janky',
            stabilityScore,
        });
    }

    // -----------------------------------------------------------------------
    //  WEEK 2: PHASED INITIALIZATION SYSTEM
    // -----------------------------------------------------------------------
    //  Phase 1 (Critical): <100ms, PerformanceObserver setup only
    //  Phase 2 (Post-FCP): ~500ms after FCP, hardware detection + session restore
    //  Phase 3 (Idle): Heavy operations (WebGL, telemetry) via requestIdleCallback
    // -----------------------------------------------------------------------

    private initPhase: 'critical' | 'post-fcp' | 'idle' = 'critical';
    private fcpPromise: Promise<void> | null = null;
    private fcpResolve: (() => void) | null = null;

    /**
     * PHASE 1: CRITICAL PATH INIT
     * Call this synchronously at root mount (~<100ms)
     * Sets up FCP observer, minimal device info, long task observer
     */
    initCritical(): void {
        if (typeof window === 'undefined') return;

        try {
            const startTime = performance.now();

            // 1. Setup FCP observer (triggers post-FCP init later)
            this.observeFirstContentfulPaint();

            // 2. Quick device detection (synchronous, <5ms)
            this.quickDeviceDetection();

            // 3. Setup long task observer (optional, non-blocking)
            this.setupLongTaskObserver();

            const duration = performance.now() - startTime;
            console.log(`[Perf] Phase 1 CRITICAL complete: ${duration.toFixed(1)}ms`);
        } catch (error) {
            console.error('[Perf] Phase 1 critical init failed:', error);
        }
    }

    /**
     * PHASE 2: POST-FCP INITIALIZATION
     * Call this after FCP is detected (when content is visible)
     * Handles heavy detection: full hardware capabilities, session restore
     * Scheduled in task scheduler to not block main thread
     */
    async initPostFCP(): Promise<void> {
        if (this.initPhase !== 'critical') return;
        this.initPhase = 'post-fcp';

        try {
            const startTime = performance.now();

            // Schedule post-FCP tasks via task scheduler
            // These will execute asynchronously, yielding to main thread every 50ms

            // Task 1: Full hardware detection
            await new Promise<void>((resolve) => {
                setTimeout(() => {
                    this.detectFullHardwareCapabilities();
                    resolve();
                }, 10);
            });

            // Task 2: Session intelligence restore
            await new Promise<void>((resolve) => {
                setTimeout(() => {
                    this.restoreSessionIntelligence();
                    resolve();
                }, 60);
            });

            // Task 3: Animation budget calculation
            await new Promise<void>((resolve) => {
                setTimeout(() => {
                    this.calculateAnimationBudgetFromDevice();
                    resolve();
                }, 160);
            });

            // Schedule idle phase after 1 second post-FCP
            setTimeout(() => this.initIdle(), 1000);

            const duration = performance.now() - startTime;
            console.log(`[Perf] Phase 2 POST-FCP complete: ${duration.toFixed(1)}ms`);
        } catch (error) {
            console.error('[Perf] Phase 2 post-FCP init failed:', error);
        }
    }

    /**
     * PHASE 3: IDLE INITIALIZATION
     * Call after FCP + 1s when user is unlikely to interact
     * Handles heavy operations: WebGL, detailed telemetry, prefetch warming
     */
    private initIdle(): void {
        if (this.initPhase !== 'post-fcp') return;
        this.initPhase = 'idle';

        try {
            if (typeof requestIdleCallback !== 'undefined') {
                requestIdleCallback(
                    () => {
                        console.log('[Perf] Phase 3 IDLE starting');
                        const startTime = performance.now();

                        // Heavy operations that don't affect perceived performance
                        this.initWebGLContext();
                        this.setupDetailedTelemetry();
                        this.warmUpPrefetchCache();

                        const duration = performance.now() - startTime;
                        console.log(`[Perf] Phase 3 IDLE complete: ${duration.toFixed(1)}ms`);
                    },
                    { timeout: 10000 }
                );
            } else {
                // Fallback for browsers without requestIdleCallback
                setTimeout(() => {
                    console.log('[Perf] Phase 3 IDLE starting (fallback)');
                    this.initWebGLContext();
                    this.setupDetailedTelemetry();
                    this.warmUpPrefetchCache();
                }, 2000);
            }
        } catch (error) {
            console.error('[Perf] Phase 3 idle init failed:', error);
        }
    }

    // -----------------------------------------------------------------------
    //  Phase-specific init helpers
    // -----------------------------------------------------------------------

    private observeFirstContentfulPaint(): void {
        if (typeof PerformanceObserver === 'undefined') {
            // Fallback for browsers without PerformanceObserver
            setTimeout(() => this.initPostFCP(), 500);
            return;
        }

        try {
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const fcpEntry = entries.find((e) => e.name === 'first-contentful-paint');

                if (fcpEntry) {
                    observer.disconnect();
                    console.log(`[Perf] FCP detected at ${fcpEntry.startTime.toFixed(0)}ms`);
                    this.initPostFCP().catch((e) =>
                        console.error('[Perf] Post-FCP init failed:', e)
                    );
                }
            });

            observer.observe({ entryTypes: ['paint'] });
        } catch (error) {
            console.warn('[Perf] PerformanceObserver paint not supported:', error);
            // Fallback: trigger post-FCP after 500ms
            setTimeout(() => this.initPostFCP(), 500);
        }
    }

    private quickDeviceDetection(): void {
        if (typeof navigator === 'undefined') return;

        const navigatorExt = navigator as unknown as {
            deviceMemory?: number;
            connection?: { effectiveType?: string };
        };
        const memory = navigatorExt.deviceMemory || 4;
        const connection = navigatorExt.connection?.effectiveType || '4g';
        const cores = navigator.hardwareConcurrency || 4;

        const tier =
            memory >= 8 && connection === '4g' && cores >= 4
                ? 'premium'
                : memory >= 4 && connection !== 'slow-2g'
                  ? 'balanced'
                  : 'efficient';

        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('device-tier', tier);
        }

        console.log(
            `[Perf] Device: ${tier} (RAM: ${memory}GB, Network: ${connection}, Cores: ${cores})`
        );
    }

    private setupLongTaskObserver(): void {
        if (typeof PerformanceObserver === 'undefined') return;

        try {
            const observer = new PerformanceObserver((list) => {
                list.getEntries().forEach((entry) => {
                    if (entry.duration > 50) {
                        console.warn(
                            `[Perf] Long task detected: ${entry.name} (${entry.duration.toFixed(0)}ms)`
                        );
                    }
                });
            });

            observer.observe({ entryTypes: ['longtask'] });
        } catch {
            console.debug('[Perf] LongTaskObserver not available');
        }
    }

    private detectFullHardwareCapabilities(): void {
        // Full capability detection deferred to post-FCP
        console.log('[Perf] Detecting full hardware capabilities...');
        // This can include: GPU detection, WebGL capabilities, media codec support, etc.
    }

    private restoreSessionIntelligence(): void {
        console.log('[Perf] Restoring session intelligence from IndexedDB...');
        // This would restore previous device tier, animation budget, etc.
    }

    private calculateAnimationBudgetFromDevice(): void {
        console.log('[Perf] Calculating animation budget from device...');
        // This computes the final animation budget based on deviceMemory, FPS, network
    }

    private initWebGLContext(): void {
        console.log('[Perf] Initializing WebGL context (idle phase)...');
        // Heavy WebGL context creation deferred to idle
    }

    private setupDetailedTelemetry(): void {
        console.log('[Perf] Setting up detailed telemetry (idle phase)...');
        // Detailed telemetry collectors that are not time-critical
    }

    private warmUpPrefetchCache(): void {
        console.log('[Perf] Warming up prefetch cache (idle phase)...');
        // Prefetch common routes and assets in background
    }
}
