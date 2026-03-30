/**
 * Endpoint tier classification for per-endpoint API latency tracking.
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

const TIER_PREFIXES: ReadonlyArray<readonly [string, EndpointTier]> = [
    ['/api/auth/', 'critical'],
    ['/api/bookings/', 'critical'],
    ['/api/consent', 'critical'],
    ['/api/privacy/', 'critical'],
    ['/api/patients/', 'critical'],
    ['/api/contact', 'critical'],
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
    ['/api/health/', 'internal'],
    ['/api/health', 'internal'],
    ['/api/dashboard/', 'internal'],
    ['/api/admin/', 'internal'],
    ['/api/sitemap/', 'internal'],
    ['/api/sentry-example-api', 'internal'],
    ['/api/security/', 'internal'],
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
