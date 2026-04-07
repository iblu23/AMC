/**
 * Latency Profiler — Phase 8 RISK-002 mitigation
 *
 * Records per-task, per-phase execution times so slow paths can be
 * identified and targeted for optimisation.
 *
 * Phases tracked (in execution order):
 *   dispatch → auth → compute → io → serialize
 */

export type TaskPhase = 'dispatch' | 'auth' | 'compute' | 'io' | 'serialize';

export interface LatencyRecord {
    taskId: string;
    taskType: string;
    phase: TaskPhase;
    startMs: number;
    endMs: number;
    durationMs: number;
    memoryDeltaMb?: number;
}

export interface PhaseBreakdown {
    phase: TaskPhase | string;
    totalDurationMs: number;
    sampleCount: number;
    meanMs: number;
    percentage: number;
}

export class LatencyProfiler {
    private records: LatencyRecord[] = [];

    record(record: LatencyRecord): void {
        this.records.push(record);
    }

    /**
     * Convenience: time a function and record the result automatically.
     */
    async time<T>(
        taskId: string,
        taskType: string,
        phase: TaskPhase,
        fn: () => Promise<T>
    ): Promise<T> {
        const startMs = Date.now();
        try {
            return await fn();
        } finally {
            const endMs = Date.now();
            this.record({ taskId, taskType, phase, startMs, endMs, durationMs: endMs - startMs });
        }
    }

    /**
     * Returns the relative share of each phase for a given task type,
     * sorted descending by total duration.
     */
    phaseBreakdown(taskType: string): PhaseBreakdown[] {
        const relevant = this.records.filter((r) => r.taskType === taskType);
        if (relevant.length === 0) return [];

        const byPhase = new Map<string, { total: number; count: number }>();
        for (const r of relevant) {
            const entry = byPhase.get(r.phase) ?? { total: 0, count: 0 };
            entry.total += r.durationMs;
            entry.count++;
            byPhase.set(r.phase, entry);
        }

        const grandTotal = [...byPhase.values()].reduce((sum, e) => sum + e.total, 0);

        return [...byPhase.entries()]
            .map(([phase, e]) => ({
                phase,
                totalDurationMs: e.total,
                sampleCount: e.count,
                meanMs: Math.round(e.total / e.count),
                percentage: grandTotal > 0 ? Math.round((e.total / grandTotal) * 10_000) / 100 : 0,
            }))
            .sort((a, b) => b.totalDurationMs - a.totalDurationMs);
    }

    /**
     * Returns records where a single-phase duration exceeds
     * `baselineMs × thresholdMultiplier` (default: 2×).
     */
    detectOutliers(taskType: string, baselineMs: number, thresholdMultiplier = 2): LatencyRecord[] {
        return this.records.filter(
            (r) => r.taskType === taskType && r.durationMs > baselineMs * thresholdMultiplier
        );
    }

    /** All collected records (read-only snapshot). */
    snapshot(): readonly LatencyRecord[] {
        return this.records;
    }

    clear(): void {
        this.records = [];
    }
}
