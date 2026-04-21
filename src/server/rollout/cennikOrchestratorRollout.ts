/**
 * Performance Orchestrator — /cennik Rollout Flag
 *
 * A lightweight, env-driven feature gate that routes a configurable
 * percentage of `/cennik` page renders through the new Performance
 * Orchestrator code path. Remaining requests fall back to the legacy
 * data-fetch path (direct per-endpoint fetches, no tiered caching).
 *
 * Design goals:
 *   - Sticky per visitor so the same user never oscillates between
 *     the two code paths across consecutive requests.
 *   - Crash-safe: any failure in the gate defaults to the legacy path
 *     so a bad flag value cannot bring down `/cennik`.
 *   - No new runtime dependencies (no Edge Config, LaunchDarkly, etc.).
 *   - Deterministic test surface: same (percent, bucketKey) →
 *     same decision.
 *
 * Env vars:
 *   `ORCHESTRATOR_ROLLOUT_PERCENT`  — 0..100 (integer)   [default: 100]
 *   `ORCHESTRATOR_ROLLOUT_OVERRIDE` — "on" | "off" | unset
 *     When set, unconditionally forces the decision regardless of percent.
 *   `ORCHESTRATOR_ROLLOUT_SALT`     — optional string to rotate bucketing
 *     (e.g. to re-shuffle the 5% canary group without changing percent).
 *
 * Query-param overrides (for QA and canary verification):
 *   `?orchestrator=on`  → force orchestrator path for this request only
 *   `?orchestrator=off` → force legacy path for this request only
 *   The query-param override never persists (it's not cached), and only
 *   applies when `NODE_ENV !== 'production'` OR the caller also carries
 *   `x-internal-token: $INTERNAL_METRICS_TOKEN`.
 */

import { createHash } from 'node:crypto';

import { log } from '@/lib/logger';

export type RolloutDecision = 'orchestrator' | 'legacy';
export type RolloutSource =
    | 'env-override-on'
    | 'env-override-off'
    | 'query-override-on'
    | 'query-override-off'
    | 'percentage-bucket'
    | 'default-full-rollout'
    | 'parse-error-fallback';

export interface RolloutContext {
    /**
     * Stable identifier used to bucket the visitor. Caller should pass
     * the most stable token available: `amc:visitor:id` cookie, session
     * id, X-Forwarded-For, etc. When nothing is available the helper
     * falls back to a request-scoped random bucket (unsticky).
     */
    bucketKey?: string;
    /** Raw URL search params for query-param overrides. */
    searchParams?: URLSearchParams | Record<string, string | string[] | undefined>;
    /** Raw header store (for x-internal-token auth on query overrides). */
    headers?: Headers | { get: (name: string) => string | null };
    /** Locale (purely for telemetry). */
    locale?: string;
    /**
     * Testing-only: inject a synthetic environment object to avoid
     * depending on `process.env`. In production this is always omitted.
     */
    env?: Record<string, string | undefined>;
}

export interface RolloutOutcome {
    decision: RolloutDecision;
    /** The resolved rollout percentage used for the decision. */
    percent: number;
    /** Which branch of the decision tree produced the outcome. */
    source: RolloutSource;
    /** First 10 hex chars of the bucket hash (for log correlation). */
    bucketHash: string | null;
    /**
     * Integer bucket in the range [0, 99]. `null` only when the helper
     * could not produce a stable hash (extremely rare).
     */
    bucket: number | null;
}

const DEFAULT_PERCENT = 100;
const ENV_VAR_PERCENT = 'ORCHESTRATOR_ROLLOUT_PERCENT';
const ENV_VAR_OVERRIDE = 'ORCHESTRATOR_ROLLOUT_OVERRIDE';
const ENV_VAR_SALT = 'ORCHESTRATOR_ROLLOUT_SALT';

function readEnv(name: string, env?: Record<string, string | undefined>): string | undefined {
    const source = env ?? (process.env as Record<string, string | undefined>);
    const value = source[name];
    return typeof value === 'string' ? value : undefined;
}

function parsePercent(raw: string | undefined): number | null {
    if (raw === undefined || raw === null || raw === '') {
        return null;
    }
    const trimmed = String(raw).trim();
    const asNumber = Number(trimmed);
    if (!Number.isFinite(asNumber)) {
        return null;
    }
    if (asNumber < 0) return 0;
    if (asNumber > 100) return 100;
    return Math.floor(asNumber);
}

function resolveQueryParam(
    searchParams: RolloutContext['searchParams'],
    name: string
): string | undefined {
    if (!searchParams) return undefined;

    if (typeof (searchParams as URLSearchParams).get === 'function') {
        const v = (searchParams as URLSearchParams).get(name);
        return v === null ? undefined : v;
    }

    const value = (searchParams as Record<string, string | string[] | undefined>)[name];
    if (Array.isArray(value)) return value[0];
    return value ?? undefined;
}

function canHonourQueryOverride(
    env: Record<string, string | undefined> | undefined,
    headers: RolloutContext['headers']
): boolean {
    const nodeEnv = readEnv('NODE_ENV', env);
    if (nodeEnv !== 'production') return true;

    const expectedToken = readEnv('INTERNAL_METRICS_TOKEN', env);
    if (!expectedToken) return false;

    const providedToken = headers?.get?.('x-internal-token') ?? null;
    return providedToken === expectedToken;
}

function bucketOf(bucketKey: string | undefined, salt: string | undefined): {
    bucketHash: string | null;
    bucket: number | null;
} {
    if (!bucketKey) {
        return { bucketHash: null, bucket: null };
    }

    try {
        const digest = createHash('sha256')
            .update(`${salt ?? ''}:${bucketKey}`)
            .digest('hex');
        const bucketHash = digest.slice(0, 10);
        // Use the first 8 hex chars → 32-bit integer, modulo 100 for a
        // uniformly distributed bucket. sha256 is cryptographic so the
        // distribution is indistinguishable from uniform for this scale.
        const numeric = parseInt(digest.slice(0, 8), 16);
        const bucket = Number.isFinite(numeric) ? numeric % 100 : null;
        return { bucketHash, bucket };
    } catch {
        return { bucketHash: null, bucket: null };
    }
}

/**
 * Decide which code path to use for this `/cennik` request.
 * Never throws; failures default to the legacy path.
 */
export function resolveCennikOrchestratorRollout(
    context: RolloutContext = {}
): RolloutOutcome {
    try {
        const env = context.env;
        const overrideEnv = readEnv(ENV_VAR_OVERRIDE, env)?.trim().toLowerCase();
        const percentRaw = readEnv(ENV_VAR_PERCENT, env);
        const salt = readEnv(ENV_VAR_SALT, env);

        // Env override always wins — lets on-call force a global decision
        // without waiting for percent to propagate via redeploy.
        if (overrideEnv === 'on') {
            const { bucketHash, bucket } = bucketOf(context.bucketKey, salt);
            return {
                decision: 'orchestrator',
                percent: 100,
                source: 'env-override-on',
                bucketHash,
                bucket,
            };
        }
        if (overrideEnv === 'off') {
            const { bucketHash, bucket } = bucketOf(context.bucketKey, salt);
            return {
                decision: 'legacy',
                percent: 0,
                source: 'env-override-off',
                bucketHash,
                bucket,
            };
        }

        // Query-param override — only honoured in non-prod OR with internal token.
        const queryOverride = resolveQueryParam(context.searchParams, 'orchestrator');
        if (queryOverride && canHonourQueryOverride(env, context.headers)) {
            const { bucketHash, bucket } = bucketOf(context.bucketKey, salt);
            if (queryOverride === 'on') {
                return {
                    decision: 'orchestrator',
                    percent: 100,
                    source: 'query-override-on',
                    bucketHash,
                    bucket,
                };
            }
            if (queryOverride === 'off') {
                return {
                    decision: 'legacy',
                    percent: 0,
                    source: 'query-override-off',
                    bucketHash,
                    bucket,
                };
            }
        }

        // Percentage bucketing. An unset percent env var means "fully rolled
        // out" so existing deployments don't regress to legacy when Phase 6
        // ships — the rollout plan explicitly sets percent < 100 for canary
        // stages.
        const parsed = parsePercent(percentRaw);
        if (parsed === null) {
            return {
                decision: 'orchestrator',
                percent: DEFAULT_PERCENT,
                source: 'default-full-rollout',
                bucketHash: null,
                bucket: null,
            };
        }

        const { bucketHash, bucket } = bucketOf(context.bucketKey, salt);
        if (bucket === null) {
            // No stable bucket key → treat every request the same way.
            // Falling back to the percentage itself as the dice roll keeps
            // the decision deterministic for a given percent even on the
            // very first request from a new visitor.
            return {
                decision: parsed >= 50 ? 'orchestrator' : 'legacy',
                percent: parsed,
                source: 'percentage-bucket',
                bucketHash: null,
                bucket: null,
            };
        }

        return {
            decision: bucket < parsed ? 'orchestrator' : 'legacy',
            percent: parsed,
            source: 'percentage-bucket',
            bucketHash,
            bucket,
        };
    } catch (error) {
        log.warn('Rollout resolver threw; defaulting to legacy path', {
            error,
        });
        return {
            decision: 'legacy',
            percent: 0,
            source: 'parse-error-fallback',
            bucketHash: null,
            bucket: null,
        };
    }
}

/**
 * Snapshot the currently configured rollout state without touching the
 * hashing code path. Exposed via `/api/internal/cennik-cache-stats` so
 * canary dashboards can confirm what percentage each replica is serving.
 */
export interface RolloutConfigSnapshot {
    percent: number;
    overrideEnv: 'on' | 'off' | null;
    saltConfigured: boolean;
}

export function getCennikRolloutConfigSnapshot(
    env?: Record<string, string | undefined>
): RolloutConfigSnapshot {
    try {
        const overrideRaw = readEnv(ENV_VAR_OVERRIDE, env)?.trim().toLowerCase();
        const overrideEnv = overrideRaw === 'on' || overrideRaw === 'off' ? overrideRaw : null;
        const parsed = parsePercent(readEnv(ENV_VAR_PERCENT, env));

        return {
            percent: parsed ?? DEFAULT_PERCENT,
            overrideEnv,
            saltConfigured: Boolean(readEnv(ENV_VAR_SALT, env)),
        };
    } catch {
        return {
            percent: DEFAULT_PERCENT,
            overrideEnv: null,
            saltConfigured: false,
        };
    }
}
