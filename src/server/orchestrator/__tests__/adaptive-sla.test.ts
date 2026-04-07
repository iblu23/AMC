import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdaptiveSLA } from '../adaptive-sla';

/**
 * Helper: record `samples` millisecond values for a given task type.
 */
function record(sla: AdaptiveSLA, taskType: string, samples: number[]): void {
    for (const ms of samples) sla.recordLatency(taskType, ms);
}

describe('AdaptiveSLA', () => {
    let sla: AdaptiveSLA;

    beforeEach(() => {
        sla = new AdaptiveSLA();
    });

    it('returns a conservative fallback SLA when there are < 10 samples', () => {
        record(sla, 'api', [100, 200, 150]);
        const snap = sla.computeSLA('api');
        expect(snap.sampleCount).toBe(3);
        expect(snap.targetSlaMs).toBe(5_000);
        expect(snap.p50Ms).toBe(0);
    });

    it('computes p50, p95, p99 correctly from a stable distribution', () => {
        // 20 samples: 100, 110, ... up to 290 (20 × 10 ms apart)
        const samples = Array.from({ length: 20 }, (_, i) => 100 + i * 10);
        record(sla, 'ui', samples);
        const snap = sla.computeSLA('ui');

        expect(snap.sampleCount).toBe(20);
        expect(snap.p50Ms).toBeGreaterThanOrEqual(190);
        expect(snap.p95Ms).toBeGreaterThanOrEqual(280);
        expect(snap.p99Ms).toBeGreaterThanOrEqual(280);
    });

    it('derives targetSlaMs as p95 × 1.5 + 500 ms', () => {
        const samples = Array.from({ length: 20 }, (_, i) => 100 + i * 10); // p95 ≈ 290
        record(sla, 'api', samples);
        const { p95Ms, targetSlaMs } = sla.computeSLA('api');
        expect(targetSlaMs).toBe(Math.round(p95Ms * 1.5 + 500));
    });

    it('evicts old samples beyond the 100-sample window', () => {
        // Fill with low values, then push 110 high values
        for (let i = 0; i < 100; i++) sla.recordLatency('seo', 100);
        for (let i = 0; i < 10; i++) sla.recordLatency('seo', 10_000);
        const snap = sla.computeSLA('seo');
        // After eviction, window should hold exactly 100 entries
        expect(snap.sampleCount).toBe(100);
        // The 10 high samples now represent 10 % of the window
        // p95 should be 10 000 since 10 % of 100 = last 5-10 entries
        expect(snap.p95Ms).toBe(10_000);
    });

    it('hasRegression returns false when p99 is within 2× baseline', () => {
        const samples = Array.from({ length: 20 }, (_, i) => 100 + i * 5); // max ≈ 195 ms
        record(sla, 'api', samples);
        expect(sla.hasRegression('api', 200)).toBe(false);
    });

    it('hasRegression returns true when p99 exceeds 2× baseline', () => {
        const samples = Array.from({ length: 20 }, (_, i) => 100 + i * 50); // max 1050 ms
        record(sla, 'api', samples);
        // baseline 250 ms → 2× = 500 ms → p99 (1050 ms) > 500 ms  → regression
        expect(sla.hasRegression('api', 250)).toBe(true);
    });

    it('hasRegression returns false for an unknown task type with no samples', () => {
        expect(sla.hasRegression('unknown', 300)).toBe(false);
    });

    it('tracks multiple task types independently', () => {
        record(
            sla,
            'ui',
            Array.from({ length: 15 }, () => 50)
        );
        record(
            sla,
            'seo',
            Array.from({ length: 15 }, () => 500)
        );

        const ui = sla.computeSLA('ui');
        const seO = sla.computeSLA('seo');

        expect(ui.p99Ms).toBeLessThan(seO.p99Ms);
        expect(sla.trackedTypes()).toEqual(expect.arrayContaining(['ui', 'seo']));
    });
});
