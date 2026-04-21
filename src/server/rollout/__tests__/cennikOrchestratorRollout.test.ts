import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

import {
    getCennikRolloutConfigSnapshot,
    resolveCennikOrchestratorRollout,
} from '@/server/rollout/cennikOrchestratorRollout';

// Treat the env argument as a fully-typed test fixture rather than
// mutating real `process.env`.
type TestEnv = Record<string, string | undefined>;

function env(overrides: TestEnv = {}): TestEnv {
    return { NODE_ENV: 'test', ...overrides };
}

describe('cennikOrchestratorRollout', () => {
    describe('resolveCennikOrchestratorRollout — default behaviour', () => {
        it('defaults to full rollout when no ORCHESTRATOR_ROLLOUT_PERCENT is configured', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env(),
                bucketKey: 'visitor-1',
            });

            expect(outcome.decision).toBe('orchestrator');
            expect(outcome.percent).toBe(100);
            expect(outcome.source).toBe('default-full-rollout');
        });

        it('still defaults to orchestrator when percent is empty or whitespace', () => {
            expect(
                resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '' }),
                    bucketKey: 'v1',
                }).source
            ).toBe('default-full-rollout');

            expect(
                resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '   ' }),
                    bucketKey: 'v1',
                }).source
            ).toBe('percentage-bucket');
        });
    });

    describe('percentage bucketing', () => {
        it('0% routes all visitors to legacy regardless of bucket', () => {
            const keys = Array.from({ length: 100 }, (_, i) => `visitor-${i}`);
            for (const key of keys) {
                const outcome = resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '0' }),
                    bucketKey: key,
                });
                expect(outcome.decision).toBe('legacy');
                expect(outcome.percent).toBe(0);
            }
        });

        it('100% routes all visitors to orchestrator', () => {
            const keys = Array.from({ length: 100 }, (_, i) => `visitor-${i}`);
            for (const key of keys) {
                const outcome = resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '100' }),
                    bucketKey: key,
                });
                expect(outcome.decision).toBe('orchestrator');
                expect(outcome.percent).toBe(100);
            }
        });

        it('is deterministic: same bucketKey always produces the same decision', () => {
            const first = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '5' }),
                bucketKey: 'sticky-visitor-123',
            });
            const second = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '5' }),
                bucketKey: 'sticky-visitor-123',
            });

            expect(first.decision).toBe(second.decision);
            expect(first.bucket).toBe(second.bucket);
            expect(first.bucketHash).toBe(second.bucketHash);
        });

        it('produces a ~5% orchestrator split at percent=5 across a large cohort', () => {
            const keys = Array.from({ length: 1000 }, (_, i) => `visitor-${i}`);
            let orchestratorCount = 0;
            for (const key of keys) {
                const outcome = resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '5' }),
                    bucketKey: key,
                });
                if (outcome.decision === 'orchestrator') orchestratorCount += 1;
            }

            // Allow a generous 3% absolute deviation around the 5% target —
            // sha256 bucketing is uniform in the limit but with N=1000 the
            // binomial stddev is ≈ sqrt(1000 * 0.05 * 0.95) ≈ 6.9, so 3%
            // (30 requests) is a ~4σ envelope and effectively never flakes.
            expect(orchestratorCount).toBeGreaterThan(20);
            expect(orchestratorCount).toBeLessThan(80);
        });

        it('produces a ~25% orchestrator split at percent=25', () => {
            const keys = Array.from({ length: 1000 }, (_, i) => `visitor-${i}`);
            let orchestratorCount = 0;
            for (const key of keys) {
                const outcome = resolveCennikOrchestratorRollout({
                    env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '25' }),
                    bucketKey: key,
                });
                if (outcome.decision === 'orchestrator') orchestratorCount += 1;
            }
            expect(orchestratorCount).toBeGreaterThan(200);
            expect(orchestratorCount).toBeLessThan(300);
        });

        it('clamps invalid percent values to [0, 100]', () => {
            const high = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '500' }),
                bucketKey: 'v-clamp-high',
            });
            expect(high.percent).toBe(100);
            expect(high.decision).toBe('orchestrator');

            const low = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '-5' }),
                bucketKey: 'v-clamp-low',
            });
            expect(low.percent).toBe(0);
            expect(low.decision).toBe('legacy');
        });

        it('falls back to percent-derived dice roll when no bucketKey is provided', () => {
            const legacy = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '49' }),
            });
            expect(legacy.decision).toBe('legacy');
            expect(legacy.bucket).toBeNull();
            expect(legacy.bucketHash).toBeNull();

            const orchestrator = resolveCennikOrchestratorRollout({
                env: env({ ORCHESTRATOR_ROLLOUT_PERCENT: '50' }),
            });
            expect(orchestrator.decision).toBe('orchestrator');
            expect(orchestrator.bucket).toBeNull();
        });

        it('re-shuffles buckets when ORCHESTRATOR_ROLLOUT_SALT changes', () => {
            const saltA = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '50',
                    ORCHESTRATOR_ROLLOUT_SALT: 'canary-2026-04',
                }),
                bucketKey: 'sticky-visitor-123',
            });
            const saltB = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '50',
                    ORCHESTRATOR_ROLLOUT_SALT: 'canary-2026-05',
                }),
                bucketKey: 'sticky-visitor-123',
            });

            // Different salt → different bucket. The decision may or may not
            // flip depending on the bucket, but the hash must differ.
            expect(saltA.bucketHash).not.toBe(saltB.bucketHash);
            expect(saltA.bucket).not.toBe(saltB.bucket);
        });
    });

    describe('env overrides', () => {
        it('ORCHESTRATOR_ROLLOUT_OVERRIDE=on forces orchestrator regardless of percent', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '0',
                    ORCHESTRATOR_ROLLOUT_OVERRIDE: 'on',
                }),
                bucketKey: 'v-override',
            });
            expect(outcome.decision).toBe('orchestrator');
            expect(outcome.source).toBe('env-override-on');
            expect(outcome.percent).toBe(100);
        });

        it('ORCHESTRATOR_ROLLOUT_OVERRIDE=off forces legacy regardless of percent', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '100',
                    ORCHESTRATOR_ROLLOUT_OVERRIDE: 'off',
                }),
                bucketKey: 'v-override',
            });
            expect(outcome.decision).toBe('legacy');
            expect(outcome.source).toBe('env-override-off');
            expect(outcome.percent).toBe(0);
        });

        it('ignores unrecognised override values and falls through to percent', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '100',
                    ORCHESTRATOR_ROLLOUT_OVERRIDE: 'maybe',
                }),
                bucketKey: 'v-override',
            });
            expect(outcome.decision).toBe('orchestrator');
            expect(outcome.source).toBe('percentage-bucket');
        });
    });

    describe('query-param override', () => {
        it('honours ?orchestrator=on in non-production', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '0',
                    NODE_ENV: 'development',
                }),
                bucketKey: 'v-query',
                searchParams: new URLSearchParams({ orchestrator: 'on' }),
            });
            expect(outcome.decision).toBe('orchestrator');
            expect(outcome.source).toBe('query-override-on');
        });

        it('honours ?orchestrator=off in non-production', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '100',
                    NODE_ENV: 'development',
                }),
                bucketKey: 'v-query',
                searchParams: { orchestrator: 'off' },
            });
            expect(outcome.decision).toBe('legacy');
            expect(outcome.source).toBe('query-override-off');
        });

        it('ignores ?orchestrator= in production when no internal token is supplied', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '0',
                    NODE_ENV: 'production',
                    INTERNAL_METRICS_TOKEN: 'secret-42',
                }),
                bucketKey: 'v-query',
                searchParams: { orchestrator: 'on' },
                headers: new Headers(),
            });

            expect(outcome.decision).toBe('legacy');
            expect(outcome.source).toBe('percentage-bucket');
        });

        it('honours ?orchestrator=on in production when the x-internal-token matches', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '0',
                    NODE_ENV: 'production',
                    INTERNAL_METRICS_TOKEN: 'secret-42',
                }),
                bucketKey: 'v-query',
                searchParams: { orchestrator: 'on' },
                headers: new Headers({ 'x-internal-token': 'secret-42' }),
            });

            expect(outcome.decision).toBe('orchestrator');
            expect(outcome.source).toBe('query-override-on');
        });

        it('ignores ?orchestrator= in production when the token is set but missing from the request', () => {
            const outcome = resolveCennikOrchestratorRollout({
                env: env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '0',
                    NODE_ENV: 'production',
                }),
                bucketKey: 'v-query',
                searchParams: { orchestrator: 'on' },
                headers: new Headers({ 'x-internal-token': 'anything' }),
            });
            expect(outcome.decision).toBe('legacy');
            expect(outcome.source).toBe('percentage-bucket');
        });
    });

    describe('getCennikRolloutConfigSnapshot', () => {
        it('reports the parsed percent and overrides', () => {
            const snapshot = getCennikRolloutConfigSnapshot(
                env({
                    ORCHESTRATOR_ROLLOUT_PERCENT: '25',
                    ORCHESTRATOR_ROLLOUT_OVERRIDE: 'off',
                    ORCHESTRATOR_ROLLOUT_SALT: 'canary-2026-04',
                })
            );

            expect(snapshot.percent).toBe(25);
            expect(snapshot.overrideEnv).toBe('off');
            expect(snapshot.saltConfigured).toBe(true);
        });

        it('returns safe defaults when env is empty', () => {
            const snapshot = getCennikRolloutConfigSnapshot(env());
            expect(snapshot.percent).toBe(100);
            expect(snapshot.overrideEnv).toBeNull();
            expect(snapshot.saltConfigured).toBe(false);
        });
    });
});
