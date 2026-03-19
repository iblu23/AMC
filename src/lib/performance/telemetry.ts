/**
 * Observability & Telemetry — §18
 *
 * Enhanced telemetry layer that tracks:
 *   - Quality transition events (mode changes, predictive transitions)
 *   - Dropped frame analytics (per-session and rolling)
 *   - Session performance scoring (composite score for RUM dashboards)
 *
 * All data is segmented by: browser, device tier, network type.
 *
 * Privacy: no PII — only aggregate performance metrics and device categories.
 */

import type { QualityMode, ModeTransitionEvent } from './PerformanceOrchestrator';
import type { HardwareTier, NetworkInfo } from './PerformanceContext';
import type { BrowserEngine } from './browserCompatibility';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export interface DeviceSegment {
    browser: BrowserEngine;
    browserName: string;
    deviceTier: HardwareTier;
    networkType: NetworkInfo['effectiveType'];
}

export interface QualityTransitionRecord {
    from: QualityMode;
    to: QualityMode;
    direction: 'upgrade' | 'downgrade';
    predictive: boolean;
    timestamp: number;
    segment: DeviceSegment;
}

export interface DroppedFrameRecord {
    /** Total frames counted */
    totalFrames: number;
    /** Frames below 50fps threshold */
    droppedFrames: number;
    /** Drop ratio (0–1) */
    dropRatio: number;
    /** Rolling 5-second window drop ratio */
    recentDropRatio: number;
    /** Timestamp of this sample */
    timestamp: number;
    segment: DeviceSegment;
}

export interface SessionPerformanceScore {
    /** Composite score 0–100 (higher = better) */
    score: number;
    /** Sub-scores (each 0–100) */
    fpsScore: number;
    inpScore: number;
    stabilityScore: number;
    /** Quality mode distribution during session: fraction of time in each mode */
    modeDistribution: Record<QualityMode, number>;
    /** Total session duration (seconds) */
    sessionDurationS: number;
    segment: DeviceSegment;
    timestamp: number;
}

export type TelemetryEventType = 'quality-transition' | 'dropped-frames' | 'session-score';

export interface TelemetryEvent {
    type: TelemetryEventType;
    payload: QualityTransitionRecord | DroppedFrameRecord | SessionPerformanceScore;
}

export type TelemetryListener = (event: TelemetryEvent) => void;

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

/** FPS below which a frame is "dropped" */
const DROPPED_FRAME_THRESHOLD_FPS = 50;

/** Rolling window size for recent drop ratio (number of samples) */
const RECENT_WINDOW_SIZE = 10;

/** How often (ms) to sample dropped frames */
const FRAME_SAMPLE_INTERVAL_MS = 500;

const STORAGE_KEY = 'amc_telemetry_sessions' as const;
const MAX_STORED_SESSIONS = 15;

// ---------------------------------------------------------------------------
//  Session performance scoring
// ---------------------------------------------------------------------------

/**
 * Compute a composite session performance score (0–100).
 *
 * Weights: FPS (40%), INP (30%), Stability (30%)
 */
export function computeSessionScore(
    avgFps: number,
    avgInpMs: number,
    stabilityRatio: number
): { score: number; fpsScore: number; inpScore: number; stabilityScore: number } {
    // FPS score: 60fps = 100, 30fps = 50, 15fps = 0
    const fpsScore = Math.min(100, Math.max(0, Math.round((avgFps / 60) * 100)));

    // INP score: 0ms = 100, 200ms = 50, 500ms+ = 0
    const inpScore = Math.min(100, Math.max(0, Math.round(100 - avgInpMs / 5)));

    // Stability score: ratio of non-dropped frames (0–1 → 0–100)
    const stabilityScore = Math.round(stabilityRatio * 100);

    const score = Math.round(fpsScore * 0.4 + inpScore * 0.3 + stabilityScore * 0.3);

    return { score, fpsScore, inpScore, stabilityScore };
}

// ---------------------------------------------------------------------------
//  Telemetry Collector
// ---------------------------------------------------------------------------

export class TelemetryCollector {
    private segment: DeviceSegment;
    private transitions: QualityTransitionRecord[] = [];
    private totalFrames = 0;
    private droppedFrames = 0;
    private recentFrameDrops: boolean[] = [];
    private modeStartTime = 0;
    private modeDurations: Record<QualityMode, number> = {
        premium: 0,
        balanced: 0,
        efficient: 0,
        survival: 0,
    };
    private currentMode: QualityMode = 'balanced';
    private sessionStart = 0;
    private fpsSamples: number[] = [];
    private inpSamples: number[] = [];
    private frameTickId: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<TelemetryListener>();

    constructor(segment: DeviceSegment) {
        this.segment = segment;
    }

    /** Start collecting telemetry. */
    start(): void {
        if (typeof window === 'undefined') return;
        this.sessionStart = performance.now();
        this.modeStartTime = this.sessionStart;

        // Sample frame health periodically
        this.frameTickId = setInterval(() => this.sampleFrameHealth(), FRAME_SAMPLE_INTERVAL_MS);
    }

    /** Stop collecting and persist session score. */
    dispose(): void {
        this.finalizeModeTime();
        this.emitSessionScore();
        this.persistSession();

        if (this.frameTickId !== null) {
            clearInterval(this.frameTickId);
            this.frameTickId = null;
        }
        this.listeners.clear();
    }

    /** Feed an FPS reading. */
    recordFps(fps: number): void {
        this.fpsSamples.push(fps);
        if (this.fpsSamples.length > 300) this.fpsSamples.shift();
    }

    /** Feed an INP sample. */
    recordInp(inpMs: number): void {
        this.inpSamples.push(inpMs);
        if (this.inpSamples.length > 100) this.inpSamples.shift();
    }

    /** Record a quality mode transition from the orchestrator. */
    recordTransition(event: ModeTransitionEvent): void {
        // Update mode duration tracking
        this.finalizeModeTime();
        this.currentMode = event.to;
        this.modeStartTime = event.timestamp;

        const record: QualityTransitionRecord = {
            from: event.from,
            to: event.to,
            direction: event.direction,
            predictive: event.predictive,
            timestamp: event.timestamp,
            segment: this.segment,
        };
        this.transitions.push(record);

        this.emit({ type: 'quality-transition', payload: record });
    }

    /** Subscribe to telemetry events. */
    onEvent(listener: TelemetryListener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Get all recorded transitions. */
    getTransitions(): ReadonlyArray<QualityTransitionRecord> {
        return this.transitions;
    }

    /** Get current dropped frame stats. */
    getDroppedFrameStats(): DroppedFrameRecord {
        const recentDropped = this.recentFrameDrops.filter(Boolean).length;
        const recentTotal = this.recentFrameDrops.length || 1;

        return {
            totalFrames: this.totalFrames,
            droppedFrames: this.droppedFrames,
            dropRatio: this.totalFrames > 0 ? this.droppedFrames / this.totalFrames : 0,
            recentDropRatio: recentDropped / recentTotal,
            timestamp: Date.now(),
            segment: this.segment,
        };
    }

    // -----------------------------------------------------------------------
    //  Private
    // -----------------------------------------------------------------------

    private sampleFrameHealth(): void {
        const latestFps =
            this.fpsSamples.length > 0 ? this.fpsSamples[this.fpsSamples.length - 1] : 60;

        this.totalFrames++;
        const isDropped = latestFps < DROPPED_FRAME_THRESHOLD_FPS;
        if (isDropped) this.droppedFrames++;

        // Rolling window for recent ratio
        this.recentFrameDrops.push(isDropped);
        if (this.recentFrameDrops.length > RECENT_WINDOW_SIZE) {
            this.recentFrameDrops.shift();
        }

        // Emit dropped frame event periodically (every 10 samples)
        if (this.totalFrames % 10 === 0) {
            this.emit({ type: 'dropped-frames', payload: this.getDroppedFrameStats() });
        }
    }

    private finalizeModeTime(): void {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = (now - this.modeStartTime) / 1000;
        this.modeDurations[this.currentMode] += elapsed;
    }

    private emitSessionScore(): void {
        const avgFps = this.average(this.fpsSamples);
        const avgInp = this.average(this.inpSamples);
        const stabilityRatio =
            this.totalFrames > 0 ? (this.totalFrames - this.droppedFrames) / this.totalFrames : 1;

        const { score, fpsScore, inpScore, stabilityScore } = computeSessionScore(
            avgFps,
            avgInp,
            stabilityRatio
        );

        const totalDuration = Object.values(this.modeDurations).reduce((a, b) => a + b, 0) || 1;
        const modeDistribution: Record<QualityMode, number> = {
            premium: this.modeDurations.premium / totalDuration,
            balanced: this.modeDurations.balanced / totalDuration,
            efficient: this.modeDurations.efficient / totalDuration,
            survival: this.modeDurations.survival / totalDuration,
        };

        const record: SessionPerformanceScore = {
            score,
            fpsScore,
            inpScore,
            stabilityScore,
            modeDistribution,
            sessionDurationS: Math.round(totalDuration),
            segment: this.segment,
            timestamp: Date.now(),
        };

        this.emit({ type: 'session-score', payload: record });
    }

    private persistSession(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const stored: SessionPerformanceScore[] = JSON.parse(
                localStorage.getItem(STORAGE_KEY) ?? '[]'
            );
            const avgFps = this.average(this.fpsSamples);
            const avgInp = this.average(this.inpSamples);
            const stabilityRatio =
                this.totalFrames > 0
                    ? (this.totalFrames - this.droppedFrames) / this.totalFrames
                    : 1;

            const totalDuration = Object.values(this.modeDurations).reduce((a, b) => a + b, 0) || 1;
            const { score, fpsScore, inpScore, stabilityScore } = computeSessionScore(
                avgFps,
                avgInp,
                stabilityRatio
            );

            stored.push({
                score,
                fpsScore,
                inpScore,
                stabilityScore,
                modeDistribution: {
                    premium: this.modeDurations.premium / totalDuration,
                    balanced: this.modeDurations.balanced / totalDuration,
                    efficient: this.modeDurations.efficient / totalDuration,
                    survival: this.modeDurations.survival / totalDuration,
                },
                sessionDurationS: Math.round(totalDuration),
                segment: this.segment,
                timestamp: Date.now(),
            });

            if (stored.length > MAX_STORED_SESSIONS) {
                stored.splice(0, stored.length - MAX_STORED_SESSIONS);
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        } catch {
            // Silently ignore storage failures
        }
    }

    private average(samples: number[]): number {
        if (samples.length === 0) return 0;
        return samples.reduce((a, b) => a + b, 0) / samples.length;
    }

    private emit(event: TelemetryEvent): void {
        this.listeners.forEach((l) => l(event));
    }
}

// ---------------------------------------------------------------------------
//  Read stored session scores for historical analysis
// ---------------------------------------------------------------------------

export function getStoredSessionScores(): SessionPerformanceScore[] {
    if (typeof localStorage === 'undefined') return [];
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    } catch {
        return [];
    }
}
