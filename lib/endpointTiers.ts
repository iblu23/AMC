/**
 * Endpoint tier classification for per-endpoint API latency tracking.
 *
 * Tiers determine latency budgets and log severity on threshold breach.
 *
 * | Tier     | p50    | p95    | p99     |
 * |----------|--------|--------|---------|
 * | critical | <100ms | <500ms | <1500ms |
 * | high     | <80ms  | <300ms | <800ms  |
 * | standard | <50ms  | <200ms | <500ms  |
 * | internal | <30ms  | <100ms | <300ms  |
 */

export type EndpointTier = 'critical' | 'high' | 'standard' | 'internal';

export interface LatencyBudget {
    p95WarnMs: number;
    p99ErrorMs: number;
}

const LATENCY_BUDGETS: Record<EndpointTier, LatencyBudget> = {
    critical: { p95WarnMs: 500, p99ErrorMs: 1500 },
    high: { p95WarnMs: 300, p99ErrorMs: 800 },
    standard: { p95WarnMs: 200, p99ErrorMs: 500 },
    internal: { p95WarnMs: 100, p99ErrorMs: 300 },
};

/**
 * Prefix-based tier mapping.  Longest-prefix-first matching.
 * Routes are matched against the normalised pathname after `/api/`.
 */
const TIER_PREFIXES: ReadonlyArray<readonly [string, EndpointTier]> = [
    // critical — auth, booking, payment, consent, privacy
    ['/api/auth/', 'critical'],
    ['/api/bookings/', 'critical'],
    ['/api/consent', 'critical'],
    ['/api/privacy/', 'critical'],
    ['/api/patients/', 'critical'],
    ['/api/contact', 'critical'],

    // high — procedures, pricing, staff, locations, services, exchange-rates
    ['/api/procedures/', 'high'],
    ['/api/procedures', 'high'],
    ['/api/price-management/', 'high'],
    ['/api/price-management', 'high'],
    ['/api/price-catalog/', 'high'],
    ['/api/exchange-rates/', 'high'],
    ['/api/exchange-rates', 'high'],
    ['/api/staff/', 'high'],
    ['/api/staff', 'high'],
    ['/api/locations/', 'high'],
    ['/api/locations', 'high'],
    ['/api/services/', 'high'],
    ['/api/services', 'high'],
    ['/api/procedure-categories/', 'high'],
    ['/api/procedure-categories', 'high'],
    ['/api/availability', 'high'],
    ['/api/specialties/', 'high'],
    ['/api/specialties', 'high'],

    // internal — health, dashboard, admin, sitemap, sentry, security
    ['/api/health/', 'internal'],
    ['/api/health', 'internal'],
    ['/api/dashboard/', 'internal'],
    ['/api/admin/', 'internal'],
    ['/api/sitemap/', 'internal'],
    ['/api/sentry-example-api', 'internal'],
    ['/api/security/', 'internal'],

    // standard is the fallback — news, gallery, testimonials, images, chatbot, etc.
];

export function classifyEndpoint(route: string): EndpointTier {
    for (const [prefix, tier] of TIER_PREFIXES) {
        if (route.startsWith(prefix)) {
            return tier;
        }
    }
    return 'standard';
}

export function getLatencyBudget(tier: EndpointTier): LatencyBudget {
    return LATENCY_BUDGETS[tier];
}
