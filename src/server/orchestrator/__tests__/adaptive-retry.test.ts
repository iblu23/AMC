import { describe, it, expect, vi } from 'vitest';
import { computeBackoffMs, executeWithAdaptiveRetry } from '../adaptive-retry';
import type { RetryPolicy } from '@/server/config/orchestrator-limits';

const basePolicy: RetryPolicy = {
    maxAttempts: 3,
    initialBackoffMs: 100,
    maxBackoffMs: 5_000,
    backoffMultiplier: 2,
    jitterFactor: 0, // deterministic (no jitter) for most tests
};

describe('computeBackoffMs', () => {
    it('returns initialBackoffMs for attempt 1', () => {
        expect(computeBackoffMs(1, basePolicy)).toBe(100);
    });

    it('doubles on each subsequent attempt', () => {
        expect(computeBackoffMs(2, basePolicy)).toBe(200);
        expect(computeBackoffMs(3, basePolicy)).toBe(400);
    });

    it('does not exceed maxBackoffMs', () => {
        const capped = computeBackoffMs(20, basePolicy);
        expect(capped).toBe(5_000);
    });

    it('applies jitter within ±jitterFactor of the capped value', () => {
        const policy: RetryPolicy = { ...basePolicy, jitterFactor: 0.5 };
        const delays = Array.from({ length: 100 }, () => computeBackoffMs(1, policy));
        expect(Math.min(...delays)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...delays)).toBeLessThanOrEqual(150); // 100 × 1.5
    });
});

describe('executeWithAdaptiveRetry', () => {
    it('resolves immediately when the task succeeds on the first attempt', async () => {
        let calls = 0;
        const result = await executeWithAdaptiveRetry(async () => {
            calls++;
            return 'success';
        }, basePolicy);

        expect(result).toBe('success');
        expect(calls).toBe(1);
    });

    it('retries on failure and eventually succeeds', async () => {
        let calls = 0;
        const result = await executeWithAdaptiveRetry(
            async () => {
                calls++;
                if (calls < 3) throw new Error('transient');
                return 'recovered';
            },
            { ...basePolicy, initialBackoffMs: 0 }
        );

        expect(result).toBe('recovered');
        expect(calls).toBe(3);
    });

    it('throws the last error after maxAttempts are exhausted', async () => {
        let calls = 0;
        await expect(
            executeWithAdaptiveRetry(
                async () => {
                    calls++;
                    throw new Error(`fail-${calls}`);
                },
                { ...basePolicy, initialBackoffMs: 0 }
            )
        ).rejects.toThrow('fail-3');

        expect(calls).toBe(3);
    });

    it('calls onRetry for each failed attempt (except the last)', async () => {
        const onRetry = vi.fn();
        let calls = 0;

        await expect(
            executeWithAdaptiveRetry(
                async () => {
                    calls++;
                    throw new Error('always fails');
                },
                { ...basePolicy, initialBackoffMs: 0 },
                onRetry
            )
        ).rejects.toThrow();

        // maxAttempts = 3 → onRetry called for attempts 1 and 2
        expect(onRetry).toHaveBeenCalledTimes(2);
    });

    it('does not sleep when backoff is 0', async () => {
        const start = Date.now();
        await expect(
            executeWithAdaptiveRetry(
                async () => {
                    throw new Error('fail');
                },
                { ...basePolicy, initialBackoffMs: 0, maxAttempts: 3 }
            )
        ).rejects.toThrow();
        expect(Date.now() - start).toBeLessThan(100);
    });
});
