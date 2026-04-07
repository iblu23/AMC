/**
 * Adaptive Retry — Phase 8 RISK-001 mitigation
 *
 * Exponential back-off with full jitter to prevent thundering-herd
 * retries and reduce the sustained error rate below 10 %.
 *
 * Formula: delay = clamp(base × multiplier^(attempt-1), max) × (1 ± jitter)
 */

import type { RetryPolicy } from '@/server/config/orchestrator-limits';

export type RetryCallback = (attempt: number, error: Error, delayMs: number) => void;

/**
 * Compute the back-off delay for a given attempt (1-indexed).
 *
 * Exported separately so callers can unit-test the timing independently
 * without needing to mock timers.
 */
export function computeBackoffMs(attempt: number, policy: RetryPolicy): number {
    const exponential = policy.initialBackoffMs * Math.pow(policy.backoffMultiplier, attempt - 1);
    const capped = Math.min(exponential, policy.maxBackoffMs);

    // Full jitter: ±jitterFactor of the capped value
    const jitterRange = capped * policy.jitterFactor;
    const jitter = (Math.random() - 0.5) * 2 * jitterRange;

    return Math.max(0, Math.round(capped + jitter));
}

/**
 * Execute `fn` with adaptive retry according to `policy`.
 *
 * If all attempts fail, re-throws the last error.
 */
export async function executeWithAdaptiveRetry<T>(
    fn: () => Promise<T>,
    policy: RetryPolicy,
    onRetry?: RetryCallback
): Promise<T> {
    let lastError: Error = new Error('Unknown error');

    for (let attempt = 1; attempt <= policy.maxAttempts; attempt++) {
        try {
            return await fn();
        } catch (err) {
            lastError = err instanceof Error ? err : new Error(String(err));

            if (attempt >= policy.maxAttempts) break;

            const delayMs = computeBackoffMs(attempt, policy);
            onRetry?.(attempt, lastError, delayMs);
            await sleep(delayMs);
        }
    }

    throw lastError;
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
