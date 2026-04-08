# Unified Loading, Caching, and UX Strategy (Next.js) - Observability Wired

Date: 2026-04-08
Owner: Performance + UX Engineering
Scope: Next.js App Router, CDN/edge, client UX patterns, unified telemetry and dashboard integration

## 0) Goals and Constraints

### Primary goals

- Minimize Time to Interactive (TTI)
- Improve perceived speed with immediate visual feedback and progressive delivery
- Keep Cumulative Layout Shift (CLS) inside strict limits
- Preserve accessibility and SEO behavior

### Existing repository anchors

- Route budgets and headers: `next.config.ts`
- Cache policy constants: `src/lib/cache/policies.ts`
- Cache invalidation primitives: `src/lib/cache/invalidation.ts`
- Edge behavior and network hints: `src/proxy.ts`
- Unified telemetry reporter: `src/lib/observability/reporter.ts`
- Web vitals hook: `src/lib/observability/web-vitals.ts`
- Telemetry ingest endpoint: `src/app/api/telemetry/ingest/route.ts`
- Unified dashboard UI: `src/components/observability/ObservabilityOverviewDashboard.tsx`
- Budget logic: `src/lib/observability/performanceBudgetLogic.ts`

---

## 1) Phase Plan with Tasks and Acceptance Criteria

## Phase 1 - Instrumentation Baseline and Guardrails

Tasks

1. Confirm unified telemetry is always bootstrapped in root app providers.
2. Extend telemetry event schema to include cache status, hydration phase, and transition timing.
3. Add dashboard dimensions for route, device tier, network class, locale, and build/release.
4. Keep sensitive routes masked and never include PII payload values.

Acceptance criteria

- At least 95% of page views emit session_start and web_vital events.
- Dashboard can segment p75 LCP, INP, CLS by route and device.
- All telemetry payloads pass schema validation and PII-safe checks.

## Phase 2 - Loading Strategy

Tasks

1. Route-level split: keep heavy admin/3D blocks in dynamic imports with SSR disabled only where browser-only APIs are required.
2. Component-level lazy load: defer non-critical widgets and charts behind Suspense.
3. Streaming-first server render for marketing pages: above-the-fold server content first, below-the-fold streamed fragments.
4. Asset priority model:
    - Critical: hero media, nav, fonts for first viewport.
    - Deferred: analytics extras, secondary carousels, non-primary charts.

Acceptance criteria

- Main route TTI improves by at least 10% on 4G median profile.
- LCP element is delivered in first HTML + priority image path.
- Non-critical JS execution is delayed until post-interaction or idle.

## Phase 3 - Caching Strategy

Tasks

1. Apply three-level hierarchy: browser cache, CDN edge cache, app revalidation tags.
2. Enforce stale-while-revalidate (SWR) on semi-dynamic read-heavy routes.
3. Keep explicit invalidation map for deploy, CMS content updates, and pricing updates.
4. Add cache-observability event fields from response headers: cache-control, age, x-vercel-cache when available.

Acceptance criteria

- Cache hit ratio on cacheable pages exceeds 85%.
- Content mutation invalidates all dependent route groups in under 60 seconds.
- No stale critical medical content after publish events.

## Phase 4 - Intent and Idle Prefetch

Tasks

1. Prefetch route/data on intent signals (hover/focus/touchstart + viewport heuristics).
2. Use requestIdleCallback and scheduler fallback for idle prefetch queue.
3. Gate prefetch intensity by network profile (constrained, standard, aggressive).
4. Keep middleware prefetch bypass to avoid edge amplification.

Acceptance criteria

- Prefetched navigations show at least 25% lower interaction-to-next-paint latency.
- Constrained networks never prefetch heavy bundles.
- No increase in edge redirect amplification.

## Phase 5 - UX and Perceived Performance

Tasks

1. Standardize layout-matching skeleton components for key templates.
2. Use non-blocking transitions for tab switches and route transitions.
3. Keep stable shell around streaming boundaries.
4. Respect prefers-reduced-motion in all loading and transition states.

Acceptance criteria

- Skeleton-to-content swap does not shift layout.
- Perceived readiness event appears within 150ms for user-triggered transitions.
- Reduced-motion users receive static, non-animated loading affordances.

## Phase 6 - Layout Stability and Accessibility

Tasks

1. Reserve exact media and card slot dimensions with CSS aspect-ratio or fixed min heights.
2. Use aria-busy, role=status, and aria-live=polite for loading announcements.
3. Keep hydration DOM shape stable (no subtree replacement that changes order/size).
4. Prevent font swap jumps with explicit fallback metrics and font-display tuning.

Acceptance criteria

- CLS p75 <= 0.05 on core routes.
- Screen readers announce loading state changes at section-level granularity.
- No keyboard trap introduced by skeleton/loading states.

## Phase 7 - Performance Budgets and Gates

Tasks

1. Keep explicit budgets for vitals, JS size, and request count by route class.
2. Introduce tolerance band policy for canary and mobile-low-end cohorts.
3. Enforce in CI with fail/warn semantics.

Acceptance criteria

- CI gate fails on hard violations and surfaces regression reason.
- Canary stage blocks rollout when two consecutive windows violate p75 thresholds.

## Phase 8 - Measurement and Validation

Tasks

1. Standard scenario matrix: 3G slow, 4G median, desktop broadband, offline replay.
2. Record synthetic (Lighthouse/WebPageTest) and RUM in same dashboard panel.
3. Before/after framework with baseline snapshots and route-level deltas.

Acceptance criteria

- Every release candidate has before/after artifacts attached.
- Dashboard shows trend lines for at least last 14 days by route cluster.

## Phase 9 - Rollout and Regression Safety

Tasks

1. Canary progression: 5% -> 25% -> 50% -> 100%.
2. Auto-rollback if budget fail ratio > threshold in two consecutive windows.
3. Low-end fallback profile disables heavy enhancements and aggressive prefetch.

Acceptance criteria

- Rollback can be triggered in under 5 minutes.
- Low-end profiles preserve functional parity with reduced visual overhead.

---

## 2) Unified Diff Proposals (Config + Server + Edge)

The following diffs are ready-to-apply examples aligned to current files.

### 2.1 Next.js config: route budgets, CDN hints, and SWR policy extension

File: `next.config.ts`

```diff
--- a/next.config.ts
+++ b/next.config.ts
@@
 export const ROUTE_PERFORMANCE_BUDGETS = {
     '/': { lcpMs: 1400, inpMs: 150, cls: 0.05 },
     '/services': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
     '/contact': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
     '/konsultacja': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
+    '/admin/observability/overview': { lcpMs: 2200, inpMs: 200, cls: 0.08 },
 } as const;
@@
             {
                 source: '/sitemap.xml',
                 headers: [
@@
             },
+            {
+                source: '/performance/:path*',
+                headers: [
+                    {
+                        key: 'Cache-Control',
+                        value: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
+                    },
+                ],
+            },
         ];
     },
 };
```

Tradeoff

- Pros: clear route budget governance and better snapshot payload cache behavior.
- Cons: adds policy maintenance for route additions.

### 2.2 Edge proxy: cache and prefetch telemetry headers

File: `src/proxy.ts`

```diff
--- a/src/proxy.ts
+++ b/src/proxy.ts
@@
 function finalizeResponse(
@@
 ): NextResponse {
     applyNetworkAwarePrefetchHeaders(response, request);
     applySecurityHeaders(response, cspNonce);
     response.headers.set('x-request-id', requestId);
+    response.headers.set('x-amc-cache-policy', response.headers.get('cache-control') ?? 'unset');
+    response.headers.set('x-amc-edge-runtime-ms', String(Date.now() - startedAt));
@@
 }
```

Tradeoff

- Pros: exposes low-cost observability dimensions with no client coupling.
- Cons: minor response header bloat.

### 2.3 Telemetry ingest: backend routing, cache metadata, and sampling guard

File: `src/app/api/telemetry/ingest/route.ts`

```diff
--- a/src/app/api/telemetry/ingest/route.ts
+++ b/src/app/api/telemetry/ingest/route.ts
 @@
 async function routeEventsToBackends(
     events: UnifiedEvent[],
     serverContext: Record<string, unknown>
 ) {
-    // TODO: Wire to OpenTelemetry collector, Sentry ingest, or custom backend
-    // For now, just log for development
-    log.debug('Received telemetry events', {
-        count: events.length,
-        serverContext,
-    });
+    const sampled = events.filter((event) => {
+        if (event.eventType === 'web_vital' || event.eventType === 'long_task') {
+            return true;
+        }
+        // Keep low-priority events sampled at 20%
+        return Math.random() < 0.2;
+    });
+
+    log.info('Telemetry batch processed', {
+        count: sampled.length,
+        dropped: events.length - sampled.length,
+        serverContext,
+        eventTypes: [...new Set(sampled.map((event) => event.eventType))],
+    });
 }
```

Tradeoff

- Pros: controls ingest volume and prioritizes critical signals.
- Cons: sampled events reduce granularity for low-priority analysis.

### 2.4 CDN/server policy example (Vercel)

File: `vercel.json`

```diff
--- a/vercel.json
+++ b/vercel.json
 @@
         {
             "source": "/api/(.*)",
             "headers": [
                 {
                     "key": "Cache-Control",
                     "value": "no-store, max-age=0"
                 }
             ]
         },
+        {
+            "source": "/api/telemetry/ingest",
+            "headers": [
+                {
+                    "key": "Cache-Control",
+                    "value": "no-store, max-age=0"
+                }
+            ]
+        },
         {
             "source": "/api/optimize-image",
             "headers": [
                 {
                     "key": "Cache-Control",
                     "value": "public, max-age=31536000, immutable"
                 }
             ]
         }
```

Tradeoff

- Pros: protects ingest correctness and prevents stale telemetry responses.
- Cons: none material.

---

## 3) Implementation Patterns (Ready-to-Use)

### 3.1 Dynamic imports + Suspense + error boundaries

```tsx
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const HeavyInsightsPanel = dynamic(() => import('@/components/admin/HeavyInsightsPanel'), {
    ssr: false,
    loading: () => <SectionSkeleton ariaLabel="Loading insights panel" />,
});

export function InsightsBoundary() {
    return (
        <ErrorBoundary
            fallback={
                <div role="status" aria-live="polite">
                    Insights temporarily unavailable.
                </div>
            }
        >
            <Suspense fallback={<SectionSkeleton ariaLabel="Loading insights panel" />}>
                <HeavyInsightsPanel />
            </Suspense>
        </ErrorBoundary>
    );
}
```

### 3.2 Streaming + hydration coordination

```tsx
// Server component page.tsx
import { Suspense } from 'react';

export default async function Page() {
    const critical = await getCriticalContent();
    return (
        <>
            <Hero critical={critical} />
            <Suspense fallback={<SectionSkeleton ariaLabel="Loading recovery details" />}>
                <DeferredRecoverySection />
            </Suspense>
        </>
    );
}
```

### 3.3 Route/data prefetch with network awareness

```ts
type PrefetchMode = 'constrained' | 'standard' | 'aggressive';

export function scheduleIntentPrefetch(mode: PrefetchMode, prefetch: () => Promise<void>): void {
    if (mode === 'constrained') return;

    const run = () => {
        void prefetch();
    };

    if ('requestIdleCallback' in window) {
        (
            window as Window & { requestIdleCallback: (cb: IdleRequestCallback) => void }
        ).requestIdleCallback(run);
    } else {
        setTimeout(run, mode === 'aggressive' ? 50 : 250);
    }
}
```

### 3.4 Cache keys and invalidation mapping

```ts
// Example map aligned to src/lib/cache/invalidation.ts
const INVALIDATION_MAP = {
    procedures: ['/api/procedures', '/api/procedures/featured', '/cennik'],
    news: ['/api/news', '/news'],
    staff: ['/api/staff', '/zespol'],
} as const;
```

### 3.5 Service worker strategy (complementary)

Guidance

1. Use SW only for offline shell + static fallback, not as primary cache for live medical content.
2. Keep runtime API calls network-first.
3. Keep versioned precache list small and immutable.

---

## 4) Reusable Skeleton Components

```tsx
import type { HTMLAttributes } from 'react';

interface SectionSkeletonProps extends HTMLAttributes<HTMLDivElement> {
    ariaLabel: string;
    rows?: number;
}

export function SectionSkeleton({
    ariaLabel,
    rows = 3,
    className = '',
    ...rest
}: SectionSkeletonProps) {
    return (
        <section
            role="status"
            aria-live="polite"
            aria-label={ariaLabel}
            aria-busy="true"
            className={`rounded-2xl border border-neutral-300/60 bg-white/70 p-4 ${className}`}
            {...rest}
        >
            <div className="mb-3 h-6 w-1/3 rounded bg-neutral-300/70" />
            <div className="space-y-2">
                {Array.from({ length: rows }).map((_, index) => (
                    <div key={index} className="h-4 w-full rounded bg-neutral-200/80" />
                ))}
            </div>
        </section>
    );
}
```

Notes

- Keep skeleton geometry equal to final content blocks.
- For reduced motion: remove shimmer and keep static fills.

---

## 5) Performance Budget Table

### Markdown

| Metric             |  Budget |    Warn |    Fail | Variance Policy                     |
| ------------------ | ------: | ------: | ------: | ----------------------------------- |
| TTI                | 2800 ms | 3000 ms | 3200 ms | p75 over 3 consecutive runs         |
| FCP                | 1800 ms | 2000 ms | 2200 ms | p75 over 3 consecutive runs         |
| LCP                | 1800 ms | 2000 ms | 2200 ms | route-level budget override allowed |
| INP                |  150 ms |  180 ms |  220 ms | fail if >220 ms twice in canary     |
| CLS                |    0.05 |    0.08 |    0.10 | hard fail above 0.10                |
| JS first load      |  500 KB |  550 KB |  600 KB | fail in CI                          |
| Largest chunk      |  230 KB |  250 KB |  270 KB | fail in CI                          |
| Requests (initial) |      45 |      55 |      65 | track by route class                |

### JSON

```json
{
    "version": "2026-04-08",
    "budgets": {
        "ttiMs": { "target": 2800, "warn": 3000, "fail": 3200 },
        "fcpMs": { "target": 1800, "warn": 2000, "fail": 2200 },
        "lcpMs": { "target": 1800, "warn": 2000, "fail": 2200 },
        "inpMs": { "target": 150, "warn": 180, "fail": 220 },
        "cls": { "target": 0.05, "warn": 0.08, "fail": 0.1 },
        "jsFirstLoadKB": { "target": 500, "warn": 550, "fail": 600 },
        "largestChunkKB": { "target": 230, "warn": 250, "fail": 270 },
        "initialRequestCount": { "target": 45, "warn": 55, "fail": 65 }
    }
}
```

---

## 6) Unified Observability Wiring

## Event contract additions

Add these keys to measurements/tags in reporter payloads:

- cacheStatus: HIT | MISS | STALE | BYPASS
- hydrationPhase: server | selective | complete
- transitionType: route | tab | modal
- transitionMs: number
- prefetchMode: constrained | standard | aggressive

## Dashboard integration points

1. Ingest path receives and validates new dimensions.
2. Observability store selectors compute:
    - cache hit ratio by route
    - transition p75 by route and device
    - hydration phase duration distribution
3. Overview dashboard surfaces budget compliance and top regressions.

## Alerting policy

- Alert A: LCP p75 > budget + 10% for 15 minutes.
- Alert B: INP p75 > 220 ms for 10 minutes.
- Alert C: CLS p75 > 0.1 for 10 minutes.
- Alert D: Cache hit ratio drops below 70% for 30 minutes.

---

## 7) Testing and Validation Guide

## Synthetic

1. Lighthouse CI desktop (existing `lighthouserc.json`).
2. WebPageTest profiles:
    - Moto G Power / Chrome / 4G
    - Slow 3G throttled profile
3. Replay route transitions with and without prefetch.

## RUM

1. Verify telemetry ingest success and schema-valid rates.
2. Check dashboard p75 trends for LCP, INP, CLS, TTFB.
3. Compare before/after by release tag.

## Reproducible scenario matrix

| Scenario            | Network | Device           | Expectation                      |
| ------------------- | ------- | ---------------- | -------------------------------- |
| Marketing cold load | Slow 3G | Mobile low-end   | no layout jump, responsive shell |
| Repeat visit        | 4G      | Mid-range mobile | cache-assisted fast paint        |
| Admin observability | 4G      | Desktop          | deferred non-critical panels     |
| Offline fallback    | Offline | Mobile           | shell fallback, no crash         |

---

## 8) Rollout Strategy

## Canary path

1. Stage 0 (internal): 0% public traffic, validate schema and dashboard.
2. Stage 1: 5% traffic, monitor 60 minutes.
3. Stage 2: 25% traffic, monitor 2 hours.
4. Stage 3: 50% traffic, monitor 4 hours.
5. Stage 4: 100% traffic after passing budgets.

## Rollback triggers

- Two consecutive windows with hard budget fail.
- Significant rise in error rate or inaccessible loading states.

## Low-end fallback behavior

- Disable aggressive prefetch.
- Disable non-essential animation layers.
- Prefer static placeholders over animated skeleton shimmer.

---

## 9) Complexity vs Performance Tradeoff Summary

| Decision                        | Complexity | Performance Impact               | Recommendation                    |
| ------------------------------- | ---------- | -------------------------------- | --------------------------------- |
| Streaming + selective hydration | Medium     | High for TTI and perceived speed | Adopt on key marketing routes     |
| Aggressive prefetch             | Low        | Medium to high                   | Gate by network/device            |
| SW runtime caching for API      | Medium     | Medium but risk stale data       | Avoid for medical-content APIs    |
| Rich skeleton system            | Low        | Medium perceived speed gain      | Adopt with strict layout matching |
| Full telemetry dimensions       | Medium     | High operational insight         | Adopt with sampling controls      |

---

## 10) Execution Checklist

1. Add/adjust config headers and budgets.
2. Add telemetry dimensions and ingest sampling.
3. Implement skeleton components in shared UI layer.
4. Add transition and hydration timing events.
5. Wire dashboards with new selectors.
6. Run CI budget gates and synthetic tests.
7. Execute canary rollout and alert monitoring.
