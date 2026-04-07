/**
 * Adaptive SLA — Phase 8 RISK-002 mitigation
 *
 * Maintains a rolling window of observed latencies per task type and
 * derives a dynamic timeout that tracks actual performance rather than
 * being a static constant.
 *
 * Target SLA formula:  p95 × 1.5 + 500 ms safety margin
 *
 * This prevents the tail-latency spikes (p99 = 828 ms) from timing out
 * well-performing tasks while still catching genuine outliers.
 */

export type TaskType = string;

export interface SLASnapshot {
    taskType: TaskType;
    sampleCount: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    targetSlaMs: number;
}

const WINDOW_SIZE = 100;
const SAFETY_MARGIN_MS = 500;
const P95_HEADROOM = 1.5;
const REGRESSION_MULTIPLIER = 2;

export class AdaptiveSLA {
    private readonly history = new Map<TaskType, number[]>();

    /**
     * Record a new observed latency for `taskType`.
     * Older samples beyond the sliding window are evicted FIFO.
     */
    recordLatency(taskType: TaskType, latencyMs: number): void {
        if (!this.history.has(taskType)) {
            this.history.set(taskType, []);
        }
        const samples = this.history.get(taskType)!;
        samples.push(latencyMs);
        if (samples.length > WINDOW_SIZE) {
            samples.shift();
        }
    }

    /**
     * Compute percentile-based SLA for `taskType`.
     * Falls back to a conservative static value when there are < 10 samples.
     */
    computeSLA(taskType: TaskType): SLASnapshot {
        const samples = this.history.get(taskType) ?? [];

        if (samples.length < 10) {
            return {
                taskType,
                sampleCount: samples.length,
                p50Ms: 0,
                p95Ms: 0,
                p99Ms: 0,
                targetSlaMs: 5_000, // conservative fallback
            };
        }

        const sorted = [...samples].sort((a, b) => a - b);
        const p50 = percentile(sorted, 0.5);
        const p95 = percentile(sorted, 0.95);
        const p99 = percentile(sorted, 0.99);
        const targetSlaMs = Math.round(p95 * P95_HEADROOM + SAFETY_MARGIN_MS);

        return {
            taskType,
            sampleCount: samples.length,
            p50Ms: p50,
            p95Ms: p95,
            p99Ms: p99,
            targetSlaMs,
        };
    }

    /**
     * Returns true when the observed p99 is more than `REGRESSION_MULTIPLIER ×`
     * the provided `baselineP99Ms` — indicating a systematic slowdown.
     */
    hasRegression(taskType: TaskType, baselineP99Ms: number): boolean {
        const { p99Ms } = this.computeSLA(taskType);
        return p99Ms > 0 && p99Ms > baselineP99Ms * REGRESSION_MULTIPLIER;
    }

    /** All task types currently being tracked. */
    trackedTypes(): TaskType[] {
        return [...this.history.keys()];
    }
}

function percentile(sorted: number[], p: number): number {
    const idx = Math.min(Math.floor(sorted.length * p), sorted.length - 1);
    return sorted[idx];
}
