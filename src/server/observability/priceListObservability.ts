/**
 * Performance Orchestrator — Price List Observability
 *
 * Single-entry helper that the orchestrator service and each `/cennik`
 * endpoint call to emit structured metric events. Every event is:
 *
 *   1. Written to the standard structured logger (`log.info/warn/error`)
 *      with a stable `metric` discriminator so log pipelines
 *      (Datadog, CloudWatch Insights, Grafana Loki, Better Stack) can
 *      build dashboards and alerts without parsing free-form text.
 *   2. Recorded in a lightweight in-process counter registry so the
 *      `/api/internal/cennik-cache-stats` endpoint can surface
 *      instantaneous hit/miss/stale ratios per tier for synthetic
 *      monitoring.
 *   3. Attached as breadcrumbs / tags on the Sentry scope when available,
 *      so any downstream error inherits tier context for faster triage.
 *
 * The helper is safe to call from any server context — it never throws.
 * Counters are reset on process restart (Vercel cold starts are fine;
 * dashboards should prefer `metric` log events for long-window queries).
 */

import * as Sentry from '@sentry/nextjs';

import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/**
 * Logical identifier of a `/cennik` tier. Matches the `x-cache-tag` values
 * emitted by the caching adapter plus a "price-list" alias for the Tier 3
 * fetch path that doesn't route through the adapter.
 */
export type PriceListTier =
    | 'procedure-categories'
    | 'pricing-doctors'
    | 'section-backgrounds'
    | 'price-list';

/**
 * Orchestrator tier outcome. Mirrors `TierStatus` from the orchestrator
 * service, plus a `partial` bucket for orchestration-level aggregates.
 */
export type TierOutcomeStatus = 'ok' | 'degraded' | 'timeout' | 'error';

/**
 * Cache-layer outcome. Shape chosen to align with `web-vitals.js`
 * `metric.rating` convention so dashboards can reuse the same colour
 * palette.
 */
export type CacheOutcome = 'hit' | 'miss' | 'stale' | 'bypass' | 'error';

export interface TierMetricInput {
    tier: PriceListTier;
    status: TierOutcomeStatus;
    durationMs: number;
    cacheOutcome?: CacheOutcome;
    errorMessage?: string;
    /** Optional locale to keep dashboards slice-able by language. */
    locale?: string;
    /** Optional request correlation id (from `x-request-id`). */
    requestId?: string;
}

export interface CacheMetricInput {
    tier: PriceListTier;
    outcome: CacheOutcome;
    durationMs: number;
    /** `FRESH` | `COALESCED` from the price-list route, or undefined. */
    xCache?: string | null;
    requestId?: string;
    locale?: string;
}

export interface OrchestrationMetricInput {
    totalDurationMs: number;
    locale?: string;
    tiers: Record<
        PriceListTier,
        {
            status: TierOutcomeStatus;
            durationMs: number;
        }
    >;
}

/** Phase 6 rollout-decision metric. */
export type RolloutCodePath = 'orchestrator' | 'legacy';

export interface RolloutDecisionMetricInput {
    codePath: RolloutCodePath;
    percent: number;
    /** Discriminator for how the decision was reached. */
    source: string;
    locale?: string;
    bucket?: number | null;
    bucketHash?: string | null;
    requestId?: string;
}

export interface TierCounters {
    /** Total invocations observed since the last reset. */
    invocations: number;
    /** Number of invocations that returned `status: 'ok'`. */
    ok: number;
    /** Number of invocations that returned `status: 'degraded'`. */
    degraded: number;
    /** Number of invocations that hit the per-tier timeout budget. */
    timeout: number;
    /** Number of invocations that failed upstream. */
    error: number;
    /** Cache-layer outcomes observed for this tier. */
    cache: Record<CacheOutcome, number>;
    /** Mean duration across all observed invocations (ms). */
    meanDurationMs: number;
    /** Maximum observed duration (ms). */
    maxDurationMs: number;
}

export interface CennikCacheStatsSnapshot {
    /** ISO timestamp of the snapshot. */
    generatedAt: string;
    /** Uptime of the in-memory counter registry (ms since process start). */
    uptimeMs: number;
    /** Orchestrator-level aggregates. */
    orchestration: {
        invocations: number;
        /** Fraction of orchestrations where every tier reported `ok`. */
        fullySuccessfulRatio: number;
        meanDurationMs: number;
        maxDurationMs: number;
    };
    /** Per-tier counters. */
    tiers: Record<PriceListTier, TierCounters>;
    /** Phase 6 rollout code-path split. */
    rollout: {
        orchestratorCount: number;
        legacyCount: number;
        total: number;
        orchestratorRatio: number;
    };
}

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

const PROCESS_STARTED_AT = Date.now();

const TIER_KEYS: PriceListTier[] = [
    'procedure-categories',
    'pricing-doctors',
    'section-backgrounds',
    'price-list',
];

const CACHE_KEYS: CacheOutcome[] = ['hit', 'miss', 'stale', 'bypass', 'error'];

type MutableTierCounters = TierCounters & { __totalDurationMs: number };

function createTierCounters(): MutableTierCounters {
    const cache = CACHE_KEYS.reduce<Record<CacheOutcome, number>>(
        (acc, key) => {
            acc[key] = 0;
            return acc;
        },
        {} as Record<CacheOutcome, number>
    );

    return {
        invocations: 0,
        ok: 0,
        degraded: 0,
        timeout: 0,
        error: 0,
        cache,
        meanDurationMs: 0,
        maxDurationMs: 0,
        __totalDurationMs: 0,
    };
}

const tierCounters: Record<PriceListTier, MutableTierCounters> = TIER_KEYS.reduce(
    (acc, tier) => {
        acc[tier] = createTierCounters();
        return acc;
    },
    {} as Record<PriceListTier, MutableTierCounters>
);

interface OrchestrationCounters {
    invocations: number;
    fullySuccessful: number;
    totalDurationMs: number;
    maxDurationMs: number;
}

const orchestrationCounters: OrchestrationCounters = {
    invocations: 0,
    fullySuccessful: 0,
    totalDurationMs: 0,
    maxDurationMs: 0,
};

interface RolloutCounters {
    orchestrator: number;
    legacy: number;
}

const rolloutCounters: RolloutCounters = {
    orchestrator: 0,
    legacy: 0,
};

// ---------------------------------------------------------------------------
// Sentry breadcrumb helper (never throws)
// ---------------------------------------------------------------------------

function safeAddBreadcrumb(
    category: string,
    message: string,
    data: Record<string, unknown>
): void {
    try {
        Sentry.addBreadcrumb({
            category,
            message,
            level: 'info',
            data,
        });
    } catch {
        // Sentry may be uninitialised in tests / early bootstrap — ignore.
    }
}

// ---------------------------------------------------------------------------
// Public emitters
// ---------------------------------------------------------------------------

/**
 * Emit a per-tier metric event. Safe to call inside hot paths; never throws.
 *
 * The log event always carries:
 *   - `metric: 'cennik.tier'` discriminator
 *   - `tier`, `status`, `durationMs`
 *   - `cacheOutcome`, `locale`, `requestId` when provided
 *   - `errorMessage` when `status !== 'ok'`
 *
 * Counters are updated atomically in the same call.
 */
export function recordTierOutcome(input: TierMetricInput): void {
    const counters = tierCounters[input.tier];
    if (!counters) return;

    counters.invocations += 1;
    counters[input.status] = (counters[input.status] ?? 0) + 1;

    const duration = Math.max(0, Math.round(input.durationMs));
    counters.__totalDurationMs += duration;
    counters.meanDurationMs = Math.round(
        counters.__totalDurationMs / counters.invocations
    );
    counters.maxDurationMs = Math.max(counters.maxDurationMs, duration);

    if (input.cacheOutcome) {
        counters.cache[input.cacheOutcome] =
            (counters.cache[input.cacheOutcome] ?? 0) + 1;
    }

    const payload: Record<string, unknown> = {
        metric: 'cennik.tier',
        tier: input.tier,
        status: input.status,
        durationMs: duration,
        cacheOutcome: input.cacheOutcome ?? null,
        locale: input.locale ?? null,
        requestId: input.requestId ?? null,
        errorMessage: input.status === 'ok' ? null : input.errorMessage ?? null,
    };

    if (input.status === 'ok') {
        log.info('cennik.tier', payload);
    } else if (input.status === 'degraded') {
        log.warn('cennik.tier.degraded', payload);
    } else {
        log.warn('cennik.tier.failed', payload);
    }

    safeAddBreadcrumb('cennik.tier', `${input.tier}:${input.status}`, payload);
}

/**
 * Record a cache-layer outcome for a tier. Called by route handlers and
 * the orchestrator to attribute L1/L2/edge cache hits vs misses.
 */
export function recordCacheOutcome(input: CacheMetricInput): void {
    const counters = tierCounters[input.tier];
    if (!counters) return;

    counters.cache[input.outcome] = (counters.cache[input.outcome] ?? 0) + 1;

    const duration = Math.max(0, Math.round(input.durationMs));

    const payload: Record<string, unknown> = {
        metric: 'cennik.cache',
        tier: input.tier,
        outcome: input.outcome,
        durationMs: duration,
        xCache: input.xCache ?? null,
        locale: input.locale ?? null,
        requestId: input.requestId ?? null,
    };

    if (input.outcome === 'error') {
        log.warn('cennik.cache.error', payload);
    } else {
        log.info('cennik.cache', payload);
    }

    safeAddBreadcrumb('cennik.cache', `${input.tier}:${input.outcome}`, payload);
}

/**
 * Record the aggregate outcome of a full orchestration (one `/cennik`
 * page render). Produces a single `metric=cennik.orchestration` event
 * plus updates the aggregate counters.
 */
export function recordOrchestrationOutcome(input: OrchestrationMetricInput): void {
    const allOk = TIER_KEYS.every(
        (tier) => input.tiers[tier]?.status === 'ok'
    );

    const duration = Math.max(0, Math.round(input.totalDurationMs));

    orchestrationCounters.invocations += 1;
    if (allOk) {
        orchestrationCounters.fullySuccessful += 1;
    }
    orchestrationCounters.totalDurationMs += duration;
    orchestrationCounters.maxDurationMs = Math.max(
        orchestrationCounters.maxDurationMs,
        duration
    );

    const payload: Record<string, unknown> = {
        metric: 'cennik.orchestration',
        totalDurationMs: duration,
        allTiersOk: allOk,
        locale: input.locale ?? null,
        tiers: input.tiers,
    };

    if (allOk) {
        log.info('cennik.orchestration', payload);
    } else {
        log.warn('cennik.orchestration.degraded', payload);
    }

    safeAddBreadcrumb(
        'cennik.orchestration',
        `allOk=${String(allOk)} ${duration}ms`,
        payload
    );
}

/**
 * Record which code path served this `/cennik` request (orchestrator vs.
 * legacy). Called by the page component after consulting the rollout
 * flag. Emits `metric=cennik.rollout` plus Sentry breadcrumb so every
 * metric downstream (tier, cache, orchestration, web-vitals) can be
 * sliced by code-path in dashboards.
 */
export function recordRolloutDecision(input: RolloutDecisionMetricInput): void {
    if (input.codePath === 'orchestrator') {
        rolloutCounters.orchestrator += 1;
    } else {
        rolloutCounters.legacy += 1;
    }

    const payload: Record<string, unknown> = {
        metric: 'cennik.rollout',
        codePath: input.codePath,
        percent: input.percent,
        source: input.source,
        locale: input.locale ?? null,
        bucket: input.bucket ?? null,
        bucketHash: input.bucketHash ?? null,
        requestId: input.requestId ?? null,
    };

    log.info('cennik.rollout', payload);
    safeAddBreadcrumb(
        'cennik.rollout',
        `${input.codePath} (${input.percent}% rollout, src=${input.source})`,
        payload
    );
}

// ---------------------------------------------------------------------------
// Snapshot API
// ---------------------------------------------------------------------------

/**
 * Produce a sanitized, externally-safe snapshot of the counter registry.
 * Called by the internal `/api/internal/cennik-cache-stats` endpoint and
 * by unit tests. Never exposes mutable internal accumulators.
 */
export function getCennikCacheStatsSnapshot(): CennikCacheStatsSnapshot {
    const now = Date.now();

    const tiers: Record<PriceListTier, TierCounters> = TIER_KEYS.reduce(
        (acc, tier) => {
            const source = tierCounters[tier];
            acc[tier] = {
                invocations: source.invocations,
                ok: source.ok,
                degraded: source.degraded,
                timeout: source.timeout,
                error: source.error,
                cache: { ...source.cache },
                meanDurationMs: source.meanDurationMs,
                maxDurationMs: source.maxDurationMs,
            };
            return acc;
        },
        {} as Record<PriceListTier, TierCounters>
    );

    const fullySuccessfulRatio =
        orchestrationCounters.invocations > 0
            ? orchestrationCounters.fullySuccessful / orchestrationCounters.invocations
            : 0;

    const meanDurationMs =
        orchestrationCounters.invocations > 0
            ? Math.round(
                  orchestrationCounters.totalDurationMs / orchestrationCounters.invocations
              )
            : 0;

    const rolloutTotal = rolloutCounters.orchestrator + rolloutCounters.legacy;
    const orchestratorRatio =
        rolloutTotal > 0 ? rolloutCounters.orchestrator / rolloutTotal : 0;

    return {
        generatedAt: new Date(now).toISOString(),
        uptimeMs: now - PROCESS_STARTED_AT,
        orchestration: {
            invocations: orchestrationCounters.invocations,
            fullySuccessfulRatio,
            meanDurationMs,
            maxDurationMs: orchestrationCounters.maxDurationMs,
        },
        tiers,
        rollout: {
            orchestratorCount: rolloutCounters.orchestrator,
            legacyCount: rolloutCounters.legacy,
            total: rolloutTotal,
            orchestratorRatio,
        },
    };
}

/**
 * Testing-only helper: reset all counters. Not exported from the barrel
 * and guarded with a `process.env.NODE_ENV === 'test'` gate so production
 * code cannot accidentally wipe metrics.
 */
export function __resetCennikObservabilityCountersForTests(): void {
    if (process.env.NODE_ENV !== 'test') {
        throw new Error('Counter reset is only available in test environments');
    }

    for (const tier of TIER_KEYS) {
        tierCounters[tier] = createTierCounters();
    }

    orchestrationCounters.invocations = 0;
    orchestrationCounters.fullySuccessful = 0;
    orchestrationCounters.totalDurationMs = 0;
    orchestrationCounters.maxDurationMs = 0;

    rolloutCounters.orchestrator = 0;
    rolloutCounters.legacy = 0;
}
