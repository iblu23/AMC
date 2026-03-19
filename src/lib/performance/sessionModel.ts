/**
 * Session Intelligence — sessionModel.ts
 *
 * Persists performance metrics across visits via localStorage so the
 * Performance Orchestrator can start in the optimal quality mode on the
 * next visit, avoiding initial jank spikes on lower-end devices.
 *
 * Privacy: no PII is stored — only numeric device-performance metrics.
 */

import type { QualityMode } from './PerformanceOrchestrator';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export interface SessionPerformanceData {
    /** Rolling average FPS observed during the session */
    avgFPS: number;
    /** Average interaction-to-paint latency in ms */
    interactionLatency: number;
    /** Qualitative scroll smoothness */
    scrollBehavior: 'smooth' | 'janky';
    /** Composite stability score (0–1, where 1 = perfect) */
    stabilityScore: number;
    /** Timestamp of when this data was recorded */
    timestamp: number;
}

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'amc_perf_session' as const;

/** Data older than 7 days is stale — device conditions may have changed */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** FPS threshold below which a session is considered poor */
const POOR_FPS_THRESHOLD = 45;

/** Interaction latency (ms) above which a session is considered poor */
const POOR_LATENCY_THRESHOLD = 150;

/** Stability score below which a session is considered poor */
const POOR_STABILITY_THRESHOLD = 0.6;

// ---------------------------------------------------------------------------
//  Read / Write
// ---------------------------------------------------------------------------

/**
 * Retrieve the previous session's performance data.
 * Returns `null` if no data exists, is expired, or storage is unavailable.
 */
export function getPreviousSessionData(): SessionPerformanceData | null {
    if (typeof window === 'undefined') return null;

    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;

        const data: SessionPerformanceData = JSON.parse(raw);

        // Expire stale data
        if (Date.now() - data.timestamp > MAX_AGE_MS) {
            localStorage.removeItem(STORAGE_KEY);
            return null;
        }

        return data;
    } catch {
        return null;
    }
}

/**
 * Persist session performance metrics for use on the next visit.
 * Call on `pagehide` / `visibilitychange` to capture final metrics.
 */
export function recordSessionMetrics(data: Omit<SessionPerformanceData, 'timestamp'>): void {
    if (typeof window === 'undefined') return;

    try {
        const entry: SessionPerformanceData = {
            ...data,
            timestamp: Date.now(),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
    } catch {
        // localStorage full or blocked — silently skip
    }
}

// ---------------------------------------------------------------------------
//  Analysis
// ---------------------------------------------------------------------------

/**
 * Quick check: was the previous session's performance poor?
 * A session is "poor" if any two of the three criteria fail.
 */
export function wasPreviousSessionPoor(): boolean {
    const data = getPreviousSessionData();
    if (!data) return false;

    let failures = 0;
    if (data.avgFPS < POOR_FPS_THRESHOLD) failures++;
    if (data.interactionLatency > POOR_LATENCY_THRESHOLD) failures++;
    if (data.stabilityScore < POOR_STABILITY_THRESHOLD) failures++;

    return failures >= 2;
}

/**
 * Recommend an initial quality mode based on the previous session.
 * Returns `null` if no historical data is available (let the orchestrator decide).
 */
export function getRecommendedInitialMode(): QualityMode | null {
    const data = getPreviousSessionData();
    if (!data) return null;

    // Severe: start conservative
    if (data.avgFPS < 30 || data.stabilityScore < 0.3) {
        return 'efficient';
    }

    // Poor: start balanced
    if (wasPreviousSessionPoor()) {
        return 'balanced';
    }

    // Good previous session: allow premium
    if (data.avgFPS >= 55 && data.stabilityScore >= 0.85) {
        return 'premium';
    }

    // Decent — no override, let orchestrator decide
    return null;
}

// ---------------------------------------------------------------------------
//  Stability score builder (helper for callers)
// ---------------------------------------------------------------------------

/**
 * Compute a 0–1 stability score from runtime signals.
 *
 * Inputs:
 *   - droppedFrameRatio: fraction of frames that dropped below target (0–1)
 *   - longTaskCount: number of long tasks (>50ms) observed
 *   - modeChanges: number of quality-mode transitions during the session
 */
export function computeStabilityScore(
    droppedFrameRatio: number,
    longTaskCount: number,
    modeChanges: number
): number {
    // Each factor contributes to instability (higher = worse)
    const framePenalty = Math.min(droppedFrameRatio, 1);
    const taskPenalty = Math.min(longTaskCount / 20, 1);
    const modePenalty = Math.min(modeChanges / 10, 1);

    // Weighted combination → invert so 1 = stable
    const instability = framePenalty * 0.5 + taskPenalty * 0.3 + modePenalty * 0.2;
    return Math.max(0, Math.min(1, 1 - instability));
}
