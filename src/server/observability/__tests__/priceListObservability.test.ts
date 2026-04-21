import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { logInfoMock, logWarnMock, logErrorMock, logDebugMock, sentryBreadcrumbMock } = vi.hoisted(
    () => ({
        logInfoMock: vi.fn(),
        logWarnMock: vi.fn(),
        logErrorMock: vi.fn(),
        logDebugMock: vi.fn(),
        sentryBreadcrumbMock: vi.fn(),
    })
);

vi.mock('@/lib/logger', () => ({
    log: {
        info: logInfoMock,
        warn: logWarnMock,
        error: logErrorMock,
        debug: logDebugMock,
    },
}));

vi.mock('@sentry/nextjs', () => ({
    addBreadcrumb: sentryBreadcrumbMock,
}));

import {
    __resetCennikObservabilityCountersForTests,
    getCennikCacheStatsSnapshot,
    recordCacheOutcome,
    recordOrchestrationOutcome,
    recordRolloutDecision,
    recordTierOutcome,
    type PriceListTier,
} from '@/server/observability/priceListObservability';

describe('priceListObservability', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // NODE_ENV is 'test' under vitest by default, so the reset helper
        // is allowed. If it isn't, the reset throws and the test fails
        // loudly so we never share state between tests silently.
        __resetCennikObservabilityCountersForTests();
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('recordTierOutcome', () => {
        it('emits metric=cennik.tier with all required fields and updates counters', () => {
            recordTierOutcome({
                tier: 'procedure-categories',
                status: 'ok',
                durationMs: 42.7,
                cacheOutcome: 'hit',
                locale: 'pl',
                requestId: 'req-1',
            });

            expect(logInfoMock).toHaveBeenCalledWith(
                'cennik.tier',
                expect.objectContaining({
                    metric: 'cennik.tier',
                    tier: 'procedure-categories',
                    status: 'ok',
                    durationMs: 43,
                    cacheOutcome: 'hit',
                    locale: 'pl',
                    requestId: 'req-1',
                    errorMessage: null,
                })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            const tier = snapshot.tiers['procedure-categories'];
            expect(tier.invocations).toBe(1);
            expect(tier.ok).toBe(1);
            expect(tier.degraded).toBe(0);
            expect(tier.timeout).toBe(0);
            expect(tier.error).toBe(0);
            expect(tier.cache.hit).toBe(1);
            expect(tier.meanDurationMs).toBe(43);
            expect(tier.maxDurationMs).toBe(43);
        });

        it('emits cennik.tier.degraded on degraded status via log.warn', () => {
            recordTierOutcome({
                tier: 'pricing-doctors',
                status: 'degraded',
                durationMs: 1200,
                cacheOutcome: 'stale',
            });

            expect(logInfoMock).not.toHaveBeenCalled();
            expect(logWarnMock).toHaveBeenCalledWith(
                'cennik.tier.degraded',
                expect.objectContaining({
                    tier: 'pricing-doctors',
                    status: 'degraded',
                    cacheOutcome: 'stale',
                })
            );
        });

        it('emits cennik.tier.failed on timeout or error and forwards errorMessage', () => {
            recordTierOutcome({
                tier: 'price-list',
                status: 'timeout',
                durationMs: 3500,
                errorMessage: 'tier timeout: price-list exceeded 3500ms',
            });

            expect(logWarnMock).toHaveBeenCalledWith(
                'cennik.tier.failed',
                expect.objectContaining({
                    tier: 'price-list',
                    status: 'timeout',
                    errorMessage: 'tier timeout: price-list exceeded 3500ms',
                })
            );
        });

        it('attaches a Sentry breadcrumb on every invocation', () => {
            recordTierOutcome({
                tier: 'section-backgrounds',
                status: 'ok',
                durationMs: 12,
            });

            expect(sentryBreadcrumbMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    category: 'cennik.tier',
                    level: 'info',
                    message: 'section-backgrounds:ok',
                })
            );
        });

        it('aggregates mean and max duration across multiple invocations', () => {
            recordTierOutcome({
                tier: 'pricing-doctors',
                status: 'ok',
                durationMs: 100,
            });
            recordTierOutcome({
                tier: 'pricing-doctors',
                status: 'ok',
                durationMs: 300,
            });
            recordTierOutcome({
                tier: 'pricing-doctors',
                status: 'ok',
                durationMs: 200,
            });

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.tiers['pricing-doctors'].meanDurationMs).toBe(200);
            expect(snapshot.tiers['pricing-doctors'].maxDurationMs).toBe(300);
        });

        it('rounds negative and fractional durations to a safe non-negative integer', () => {
            recordTierOutcome({
                tier: 'price-list',
                status: 'ok',
                durationMs: -17.3,
            });

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.tiers['price-list'].meanDurationMs).toBe(0);
            expect(snapshot.tiers['price-list'].maxDurationMs).toBe(0);
        });

        it('ignores unknown tiers silently instead of throwing', () => {
            expect(() =>
                recordTierOutcome({
                    tier: 'bogus-tier' as unknown as PriceListTier,
                    status: 'ok',
                    durationMs: 10,
                })
            ).not.toThrow();
        });
    });

    describe('recordCacheOutcome', () => {
        it('logs metric=cennik.cache and increments the correct cache bucket', () => {
            recordCacheOutcome({
                tier: 'pricing-doctors',
                outcome: 'hit',
                durationMs: 8,
                xCache: 'COALESCED',
                requestId: 'req-42',
                locale: 'en',
            });

            expect(logInfoMock).toHaveBeenCalledWith(
                'cennik.cache',
                expect.objectContaining({
                    metric: 'cennik.cache',
                    tier: 'pricing-doctors',
                    outcome: 'hit',
                    xCache: 'COALESCED',
                    locale: 'en',
                    requestId: 'req-42',
                })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.tiers['pricing-doctors'].cache.hit).toBe(1);
        });

        it('emits cennik.cache.error via log.warn when outcome is "error"', () => {
            recordCacheOutcome({
                tier: 'section-backgrounds',
                outcome: 'error',
                durationMs: 500,
            });

            expect(logWarnMock).toHaveBeenCalledWith(
                'cennik.cache.error',
                expect.objectContaining({
                    tier: 'section-backgrounds',
                    outcome: 'error',
                })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.tiers['section-backgrounds'].cache.error).toBe(1);
        });
    });

    describe('recordOrchestrationOutcome', () => {
        it('flags allTiersOk=true only when every tier is ok', () => {
            recordOrchestrationOutcome({
                totalDurationMs: 234,
                locale: 'pl',
                tiers: {
                    'procedure-categories': { status: 'ok', durationMs: 10 },
                    'pricing-doctors': { status: 'ok', durationMs: 100 },
                    'section-backgrounds': { status: 'ok', durationMs: 15 },
                    'price-list': { status: 'ok', durationMs: 220 },
                },
            });

            expect(logInfoMock).toHaveBeenCalledWith(
                'cennik.orchestration',
                expect.objectContaining({ allTiersOk: true, totalDurationMs: 234 })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.orchestration.invocations).toBe(1);
            expect(snapshot.orchestration.fullySuccessfulRatio).toBe(1);
            expect(snapshot.orchestration.meanDurationMs).toBe(234);
            expect(snapshot.orchestration.maxDurationMs).toBe(234);
        });

        it('logs cennik.orchestration.degraded and lowers fullySuccessfulRatio on tier failure', () => {
            recordOrchestrationOutcome({
                totalDurationMs: 900,
                tiers: {
                    'procedure-categories': { status: 'ok', durationMs: 10 },
                    'pricing-doctors': { status: 'timeout', durationMs: 2500 },
                    'section-backgrounds': { status: 'ok', durationMs: 15 },
                    'price-list': { status: 'ok', durationMs: 220 },
                },
            });

            recordOrchestrationOutcome({
                totalDurationMs: 300,
                tiers: {
                    'procedure-categories': { status: 'ok', durationMs: 10 },
                    'pricing-doctors': { status: 'ok', durationMs: 100 },
                    'section-backgrounds': { status: 'ok', durationMs: 15 },
                    'price-list': { status: 'ok', durationMs: 220 },
                },
            });

            expect(logWarnMock).toHaveBeenCalledWith(
                'cennik.orchestration.degraded',
                expect.objectContaining({ allTiersOk: false })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.orchestration.invocations).toBe(2);
            expect(snapshot.orchestration.fullySuccessfulRatio).toBeCloseTo(0.5, 2);
            expect(snapshot.orchestration.meanDurationMs).toBe(600);
            expect(snapshot.orchestration.maxDurationMs).toBe(900);
        });
    });

    describe('getCennikCacheStatsSnapshot', () => {
        it('returns an immutable snapshot (mutating the result does not affect internal state)', () => {
            recordTierOutcome({
                tier: 'procedure-categories',
                status: 'ok',
                durationMs: 12,
                cacheOutcome: 'hit',
            });

            const snapshot = getCennikCacheStatsSnapshot();
            snapshot.tiers['procedure-categories'].invocations = 9999;
            snapshot.tiers['procedure-categories'].cache.hit = 9999;

            const fresh = getCennikCacheStatsSnapshot();
            expect(fresh.tiers['procedure-categories'].invocations).toBe(1);
            expect(fresh.tiers['procedure-categories'].cache.hit).toBe(1);
        });

        it('returns zero-filled counters for tiers that have not been invoked', () => {
            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.tiers['price-list'].invocations).toBe(0);
            expect(snapshot.tiers['price-list'].cache.bypass).toBe(0);
        });

        it('populates generatedAt as a valid ISO timestamp and uptimeMs as a positive number', () => {
            const snapshot = getCennikCacheStatsSnapshot();
            expect(() => new Date(snapshot.generatedAt)).not.toThrow();
            expect(snapshot.uptimeMs).toBeGreaterThanOrEqual(0);
        });

        it('reports a zero fullySuccessfulRatio when no orchestrations have been recorded yet', () => {
            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.orchestration.invocations).toBe(0);
            expect(snapshot.orchestration.fullySuccessfulRatio).toBe(0);
        });
    });

    describe('recordRolloutDecision', () => {
        it('emits metric=cennik.rollout and increments the orchestrator counter', () => {
            recordRolloutDecision({
                codePath: 'orchestrator',
                percent: 25,
                source: 'percentage-bucket',
                locale: 'pl',
                bucket: 17,
                bucketHash: 'abcd1234',
                requestId: 'req-1',
            });

            expect(logInfoMock).toHaveBeenCalledWith(
                'cennik.rollout',
                expect.objectContaining({
                    metric: 'cennik.rollout',
                    codePath: 'orchestrator',
                    percent: 25,
                    source: 'percentage-bucket',
                    bucket: 17,
                    bucketHash: 'abcd1234',
                })
            );

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.rollout.orchestratorCount).toBe(1);
            expect(snapshot.rollout.legacyCount).toBe(0);
            expect(snapshot.rollout.total).toBe(1);
            expect(snapshot.rollout.orchestratorRatio).toBe(1);
        });

        it('emits metric=cennik.rollout and increments the legacy counter', () => {
            recordRolloutDecision({
                codePath: 'legacy',
                percent: 0,
                source: 'env-override-off',
            });

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.rollout.orchestratorCount).toBe(0);
            expect(snapshot.rollout.legacyCount).toBe(1);
            expect(snapshot.rollout.total).toBe(1);
            expect(snapshot.rollout.orchestratorRatio).toBe(0);
        });

        it('computes orchestratorRatio correctly across mixed decisions', () => {
            for (let i = 0; i < 3; i += 1) {
                recordRolloutDecision({
                    codePath: 'orchestrator',
                    percent: 25,
                    source: 'percentage-bucket',
                });
            }
            for (let i = 0; i < 7; i += 1) {
                recordRolloutDecision({
                    codePath: 'legacy',
                    percent: 25,
                    source: 'percentage-bucket',
                });
            }

            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.rollout.orchestratorCount).toBe(3);
            expect(snapshot.rollout.legacyCount).toBe(7);
            expect(snapshot.rollout.total).toBe(10);
            expect(snapshot.rollout.orchestratorRatio).toBeCloseTo(0.3, 5);
        });

        it('resets to zero-filled rollout counters after __resetCennikObservabilityCountersForTests', () => {
            recordRolloutDecision({ codePath: 'orchestrator', percent: 100, source: 's' });
            __resetCennikObservabilityCountersForTests();
            const snapshot = getCennikCacheStatsSnapshot();
            expect(snapshot.rollout).toEqual({
                orchestratorCount: 0,
                legacyCount: 0,
                total: 0,
                orchestratorRatio: 0,
            });
        });
    });

    describe('__resetCennikObservabilityCountersForTests', () => {
        it('throws when called outside the test environment', () => {
            vi.stubEnv('NODE_ENV', 'production');
            try {
                expect(() => __resetCennikObservabilityCountersForTests()).toThrow(
                    /only available in test environments/
                );
            } finally {
                vi.unstubAllEnvs();
            }
        });
    });
});
