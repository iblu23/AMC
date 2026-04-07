/**
 * Orchestrator Resource & Timeout Limits
 *
 * Phase 8 RISK-001 mitigation: per-task resource caps and per-type
 * timeout tuning to bring error rate from 14.3 % → < 10 %.
 */

export type TaskType = 'ui' | 'api' | 'seo';

export interface MemoryLimits {
    /** Warn (log) when usage exceeds this threshold (MB) */
    softLimitMb: number;
    /** Kill the task when usage exceeds this threshold (MB) */
    hardLimitMb: number;
    /** System-wide peak across all concurrent tasks (MB) */
    totalPeakMb: number;
}

export interface CpuLimits {
    softPercent: number;
    hardPercent: number;
    totalPeakPercent: number;
}

export interface RetryPolicy {
    maxAttempts: number;
    initialBackoffMs: number;
    maxBackoffMs: number;
    backoffMultiplier: number;
    /** 0.1 = ±10 % random jitter to prevent thundering herd */
    jitterFactor: number;
}

export interface OrchestratorLimits {
    memory: MemoryLimits;
    cpu: CpuLimits;
    timeoutMs: Record<TaskType, number>;
    retry: RetryPolicy;
}

export const orchestratorLimits: OrchestratorLimits = {
    memory: {
        softLimitMb: 150,
        hardLimitMb: 256,
        totalPeakMb: 512,
    },
    cpu: {
        softPercent: 50,
        hardPercent: 80,
        totalPeakPercent: 120,
    },
    // Tuned per task category to allow for GPU rendering (ui),
    // network variance (api), and crawl depth (seo).
    timeoutMs: {
        ui: 5_000,
        api: 3_000,
        seo: 8_000,
    },
    retry: {
        maxAttempts: 3,
        initialBackoffMs: 100,
        maxBackoffMs: 5_000,
        backoffMultiplier: 2,
        jitterFactor: 0.1,
    },
} as const;
