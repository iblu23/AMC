# Performance Orchestrator: Production Deployment Checklist

**Status**: Phase 1 Complete ✅ | Phase 2 Complete ✅ | Phase 3 Complete ✅ | Phase 4-6 TODO  
**Last Updated**: April 21, 2026

---

## 📋 Overview

This checklist tracks the implementation of the Performance Orchestrator pattern for the `/cennik` page. The architecture is complete and production-ready; remaining items are integration/validation tasks.

---

## ✅ Phase 1: Architecture & Implementation (COMPLETE)

### Core Components

- [x] **Orchestrator Service** (`src/server/services/priceListOrchestratorService.ts`)
    - [x] Tiered caching logic (3 tiers)
    - [x] Parallel data fetching
    - [x] Error handling & fallbacks
    - [x] Comprehensive logging
    - [x] Type-safe interfaces

- [x] **Repository Layer** (`src/server/repositories/priceListRepository.ts`)
    - [x] Database abstraction interface
    - [x] Query method stubs (Drizzle-ready)
    - [x] Error handling
    - [x] Logging

- [x] **Caching Helpers** (`src/lib/cache/cachingStrategyAdapter.ts`)
    - [x] Three-tier cache functions
    - [x] HTTP header application
    - [x] Ready-to-use in endpoints

- [x] **Type System** (`src/lib/cache/cacheTierTypes.ts`)
    - [x] Cache tier enum
    - [x] Configuration interfaces
    - [x] Validation helpers
    - [x] Data model definitions

### Integration

- [x] **Page Refactoring** (`src/app/[locale]/(marketing)/cennik/page.tsx`)
    - [x] Removed inline fetch functions
    - [x] Implemented orchestrator pattern
    - [x] Cleaner architecture

### Documentation

- [x] **Architecture Documentation** (`PERFORMANCE_ORCHESTRATOR_CENNIK_DOCUMENTATION.md`)
    - [x] Overview & principles
    - [x] Tiered caching strategy
    - [x] Performance targets
    - [x] Integration guide
    - [x] Monitoring & observability
    - [x] Troubleshooting

- [x] **Implementation Summary** (`PERFORMANCE_ORCHESTRATOR_IMPLEMENTATION_SUMMARY.md`)
    - [x] Executive summary
    - [x] Architecture overview
    - [x] Tier details
    - [x] Performance impact
    - [x] Integration checklist
    - [x] Extensibility guide

- [x] **Database Wiring Guide** (`PERFORMANCE_ORCHESTRATOR_DATABASE_WIRING_GUIDE.md`)
    - [x] Complete examples with Drizzle ORM
    - [x] Schema definitions
    - [x] Query optimization tips
    - [x] Error handling patterns

### Quality Assurance

- [x] **Build Verification**
    - [x] TypeScript: No errors
    - [x] ESLint: No errors
    - [x] Next.js Build: Success

---

## ✅ Phase 2: Database Integration (COMPLETE)

### Database Queries

#### TIER 1: Procedure Categories

- [x] Implement `getProcedureCategories()` in repository
    - [x] Query: Select all active categories (`is_active = 1`) with order
    - [x] Uses Drizzle `db.query.procedureCategories.findMany` with covering columns
    - [x] Deterministic ordering (`order_index ASC, id ASC`)
    - [x] Logs query duration + row count; fails soft to `[]`
    - [x] Test: Verify data matches `ProcedureCategory` contract

- [x] Schema verified (no migration needed)
    - [x] `procedure_categories` table present in `src/db/schema.ts`
    - [x] Columns: `id, name, slug, description, background_image_url, icon_url, order_index, is_active, created_at, updated_at`
    - [x] Unique index on `slug` already present

#### TIER 2a: Pricing Doctors

- [x] Implement `getPricingDoctors()` in repository
    - [x] Delegates to `listPricingDoctors()` which joins staff ↔ `price_catalog_doctor_overrides`
    - [x] Filters: `is_active = 1`, `is_doctor = 1`, non-archived entries only
    - [x] Counts overrides + procedure pairs (with legacy `staff_procedures` fallback)
    - [x] Founder-first ordering, then `order_index`, then name (pl-aware)
    - [x] Test: Verifies `PricingDoctor` DTO normalization

- [x] Schema verified
    - [x] `staff`, `procedures`, `price_catalog_entries`, `price_catalog_doctor_overrides` in schema
    - [x] Legacy compatibility tables (`staff_procedures`, `price_catalog_entry_staff`) detected at runtime
    - [x] Runtime guard: `assertProcedureDoctorPricingSchemaReady()` fails fast on missing columns

#### TIER 2b: Section Backgrounds

- [x] Implement `getSectionBackground()` in repository
    - [x] Direct unique lookup by `page_key` via Drizzle `findFirst`
    - [x] Returns stored URL or null when row absent
    - [x] Input validation: empty/invalid `pageKey` → null without touching DB
    - [x] Fails soft to `null` on query error

- [x] Schema verified
    - [x] `section_backgrounds` table already present in `src/db/schema.ts`
    - [x] Columns: `id, page_key, filename, original_name, url, size, mime_type, width, height, created_at, updated_at`
    - [x] `uniqueIndex('section_backgrounds_page_key_idx')` on `page_key`

### Repository Testing

- [x] Unit test `getProcedureCategoriesFromDb()`
    - [x] Mock `db.query.procedureCategories.findMany`
    - [x] DTO mapping with `Date`, string, and malformed timestamp inputs
    - [x] Empty result + query-throws → `[]`

- [x] Unit test `getPricingDoctorsFromDb()`
    - [x] Mock `listPricingDoctors`
    - [x] Verifies `PricingDoctor` normalization (title/specialization/image_url defaults)
    - [x] Preserves `override_count` / `procedure_count`
    - [x] Fails soft on exception

- [x] Unit test `getSectionBackgroundFromDb()`
    - [x] Mock `db.query.sectionBackgrounds.findFirst`
    - [x] Found / not-found / invalid-input / error paths
    - [x] URL extraction verified

- [x] Unit test `PriceListRepositoryImpl` class delegates all three methods

### Orchestrator Hardening (Cross-Phase Alignment)

- [x] Per-tier `Promise.all` execution with explicit independence
- [x] Per-tier timeout budgets (2.0s–3.5s) via `withTimeout` + `AbortController`
- [x] Fail-soft wrappers: every tier returns a `TierOutcome` with `status ∈ {ok, degraded, timeout, error}`
- [x] Tier-status metadata exposed on `PriceListOrchestratorResult.tiers` for UI contextual messaging
- [x] Per-tier + total `durationMs` captured for observability dashboards
- [x] Invalidation path (`invalidateAllPriceListCaches`) wrapped so mutation handlers never crash on cache bus failures

### Orchestrator Testing

- [x] 14 unit tests covering:
    - [x] Parallel tier execution + single payload composition
    - [x] `cacheFetch` integration (tier TTLs, tier cache keys)
    - [x] Locale-aware real-time URL construction (`pl` vs non-`pl`)
    - [x] Single-tier failure isolation (no page crash)
    - [x] Slow-tier timeout → fallback with `status: 'timeout'`
    - [x] External `AbortSignal` honoured across tiers
    - [x] Missing `baseUrl` → skip real-time fetch safely
    - [x] Invalidation delegation + error swallowing

### Quality Gates

- [x] `npx vitest run` — 27/27 tests passing
- [x] `npx tsc --noEmit --skipLibCheck` — no new errors
- [x] `npx eslint` — no errors on touched files

---

## ✅ Phase 3: Apply to API Endpoints (COMPLETE)

### Caching Adapter Upgrade

- [x] Widened `CacheableResponse = NextResponse | Response` so both `NextResponse` and the `success()`/`error()` helpers from `@/db/drizzle` are supported
- [x] Added `Vary` option with safe defaults (`Accept-Encoding` for static; `Accept-Language, Accept-Encoding` for semi-static and real-time)
- [x] Added `tag` option → sets `x-cache-tag` header for observability
- [x] TIER 2 options now accept `revalidateSeconds`, `browserMaxAgeSeconds`, `staleWhileRevalidateSeconds` with input clamping

### Update Endpoint: `/api/procedures/price-list` (TIER 3)

- [x] Import caching adapter + `PRICE_LIST_CACHE_CONFIG`
- [x] Apply TIER 3 (real-time) caching on both paths
    - [x] FRESH path: `applyRealTimeContentCaching(response, { tag: ...PRICE_LIST.tag })`
    - [x] COALESCED path: same adapter call (previously inline ad-hoc headers)
    - [x] Verified: `Cache-Control: no-store, no-cache, must-revalidate`, `CDN-Cache-Control: no-store`, `Pragma: no-cache`, `Vary: Accept-Language, Accept-Encoding`, `x-cache-tag: price-list:contents`
- [x] `export const dynamic = 'force-dynamic'` retained
- [x] Existing request coalescing (`inFlightRequests` map) preserved and verified by integration test

### Update Endpoint: `/api/procedures/doctors` (TIER 2a)

- [x] Import caching adapter + `PRICE_LIST_CACHE_CONFIG`
- [x] Apply TIER 2a (semi-static) caching **only when `response.ok`** so 5xx responses stay uncached
    - [x] `revalidateSeconds: 1800` (from `PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS.revalidateSeconds`)
    - [x] Tag: `price-list:pricing-doctors`
    - [x] Verified: `Cache-Control: public, max-age=300, s-maxage=1800, stale-while-revalidate=600`
- [x] `export const dynamic = 'force-dynamic'` (route needs runtime controller)

### Update Endpoint: `/api/section-backgrounds/[pageKey]` (TIER 2b)

- [x] Import caching adapter + `PRICE_LIST_CACHE_CONFIG`
- [x] Apply TIER 2b on GET success path (both populated and null rows)
    - [x] Mutations (POST/DELETE) remain uncached
    - [x] Tag: `price-list:section-backgrounds`
    - [x] Verified: same ISR headers as TIER 2a

### Update Endpoint: `/api/section-backgrounds` (list, TIER 2b)

- [x] Apply TIER 2b for consistency across the surface
- [x] Error path stays uncached

### Update Endpoint: `/api/procedure-categories` (TIER 1)

- [x] Import caching adapter + `PRICE_LIST_CACHE_CONFIG`
- [x] Apply TIER 1 (static) caching on GET success path only
    - [x] `Cache-Control: public, max-age=31536000, immutable`
    - [x] `CDN-Cache-Control: max-age=31536000, immutable`
    - [x] `Vary: Accept-Language, Accept-Encoding` (lists differ per locale when filtered)
    - [x] Tag: `price-list:procedure-categories`
- [x] Admin mutations (POST) unchanged — they still call `invalidateProceduresContent()` via mutation flows

### Phase 3 Testing

- [x] `src/lib/cache/__tests__/cachingStrategyAdapter.test.ts` — 13 tests
    - [x] Default TIER 1 / 2 / 3 headers
    - [x] All option overrides (revalidate, browser max-age, SWR window, tag, vary)
    - [x] Input clamping (negative/fractional/zero inputs)
    - [x] `applyCachingStrategyForTier` dispatcher coverage
    - [x] `Response.json()` ↔ `NextResponse` compatibility
    - [x] Idempotency (later call overrides earlier directives)
- [x] `src/app/api/__tests__/cennik-routes-caching.test.ts` — 7 integration tests
    - [x] TIER 1: `/api/procedure-categories` success → static headers
    - [x] TIER 2a: `/api/procedures/doctors` success → ISR headers
    - [x] TIER 2a: error response leaves cache-control unset
    - [x] TIER 2b: `/api/section-backgrounds/[pageKey]` success → ISR headers (populated + null)
    - [x] TIER 2b: list endpoint `/api/section-backgrounds` → ISR headers
    - [x] TIER 3: `/api/procedures/price-list` FRESH path → no-store headers + `x-cache: FRESH`

### Phase 3 Quality Gates

- [x] `npx vitest run` — 20/20 new Phase 3 tests passing (47/47 cumulative Phase 2+3)
- [x] `npx tsc --noEmit --skipLibCheck` — clean
- [x] `npx eslint` — clean on all touched files

---

## 🧪 Phase 4: Testing & Validation (TODO)

### Unit Tests

- [ ] Create `src/server/services/__tests__/priceListOrchestratorService.test.ts`
    - [ ] Test TIER 1 caching (24 hours)
    - [ ] Test TIER 2a caching (1 hour server, 30 min ISR)
    - [ ] Test TIER 2b caching (1 hour server, 30 min ISR)
    - [ ] Test TIER 3 caching (60s server, no-store browser)
    - [ ] Test error handling & fallbacks
    - [ ] Test parallel fetch execution

- [ ] Create `src/server/repositories/__tests__/priceListRepository.test.ts`
    - [ ] Mock database queries
    - [ ] Test getProcedureCategories()
    - [ ] Test getPricingDoctors()
    - [ ] Test getSectionBackground()
    - [ ] Test error scenarios

### Integration Tests

- [ ] Create `tests/e2e/cennik-orchestrator.spec.ts`
    - [ ] Navigate to /pl/cennik
    - [ ] Verify all data loads
    - [ ] Check Cache-Control headers
    - [ ] Verify page renders correctly

- [ ] Create `tests/e2e/cennik-caching.spec.ts`
    - [ ] First visit: Fetch all data
    - [ ] Second visit (within 5 min): Check cache hit
    - [ ] Verify categories served from cache
    - [ ] Verify doctors served from ISR
    - [ ] Verify prices always fresh

### Performance Tests

- [ ] Lighthouse audit on staging
    - [ ] Take baseline (before deployment)
    - [ ] Deploy changes
    - [ ] Re-run Lighthouse
    - [ ] Verify improvement: LCP, INP, CLS, TTFB

- [ ] Synthetic monitoring
    - [ ] Monitor API response times
    - [ ] Track cache hit ratios
    - [ ] Monitor server CPU/memory
    - [ ] Alert on anomalies

### Browser DevTools Validation

- [ ] Check /api/procedures/price-list
    - [ ] Verify: Cache-Control = no-store
    - [ ] Verify: Pragma = no-cache
    - [ ] Verify: Response time < 500ms

- [ ] Check /api/procedures/doctors
    - [ ] Verify: Cache-Control includes public, max-age=300, s-maxage=3600
    - [ ] Verify: CDN-Cache-Control header present

- [ ] Check /api/procedure-categories
    - [ ] Verify: Cache-Control = public, max-age=31536000, immutable
    - [ ] Verify: Request served from CDN cache

### Real-World Testing

- [ ] Staging deployment
    - [ ] Deploy code to staging
    - [ ] Verify builds successfully
    - [ ] Run full test suite
    - [ ] Manual QA on all pages

- [ ] Production canary (5% traffic)
    - [ ] Deploy with feature flag at 5%
    - [ ] Monitor error rate
    - [ ] Monitor performance metrics
    - [ ] Monitor cache hit ratios

- [ ] Production full rollout
    - [ ] Increase to 25% traffic
    - [ ] Monitor for 2 hours
    - [ ] Increase to 100% traffic
    - [ ] Monitor for 24 hours

---

## 📊 Phase 5: Monitoring & Observability (TODO)

### Performance Metrics

- [ ] Set up Lighthouse monitoring
    - [ ] Baseline: Capture before/after
    - [ ] Target: LCP ≤ 2.0s
    - [ ] Target: INP ≤ 150ms
    - [ ] Target: CLS ≤ 0.05
    - [ ] Target: TTFB ≤ 800ms

- [ ] Set up Real User Monitoring (RUM)
    - [ ] Track Core Web Vitals in production
    - [ ] Set up alerting (LCP regression > 10%)
    - [ ] Create dashboard for monitoring

- [ ] Set up API monitoring
    - [ ] Track response times per tier
    - [ ] Track error rates
    - [ ] Track request deduplication ratio
    - [ ] Track cache hit/miss/stale per tier and region
    - [ ] Alert on timeout spikes and invalidation lag

### Cache Analytics

- [ ] Set up cache hit ratio tracking
    - [ ] Categories (target: 99%+)
    - [ ] Doctors (target: 95%+)
    - [ ] Backgrounds (target: 95%+)
    - [ ] Price list (target: 70%+)

- [ ] Set up cache miss analysis
    - [ ] Track miss reasons (invalidation, timeout, etc.)
    - [ ] Alert on unexpected miss spikes
    - [ ] Track stale-if-error serve rate and recovery duration

### Business Metrics

- [ ] Set up conversion tracking
    - [ ] Track consultation form submissions
    - [ ] Track booking page views
    - [ ] Monitor bounce rate on /cennik

- [ ] Set up cost tracking
    - [ ] Measure database query reduction
    - [ ] Calculate server costs saved
    - [ ] Track bandwidth savings

---

## 🚀 Phase 6: Deployment (TODO)

### Pre-deployment

- [ ] Final code review
    - [ ] Review: priceListOrchestratorService.ts
    - [ ] Review: priceListRepository.ts
    - [ ] Review: Page refactor
    - [ ] Approve: All tests passing

- [ ] Update documentation
    - [ ] Add Performance Orchestrator to ADR (Architecture Decision Record)
    - [ ] Update CONTRIBUTING.md with pattern
    - [ ] Create runbook for troubleshooting

### Staging Deployment

- [ ] Merge to staging branch
- [ ] Deploy to staging environment
- [ ] Run E2E tests in staging
- [ ] Manual QA sign-off

### Production Deployment (Phased)

**Phase 1: Feature Flag (Disabled)**

- [ ] Deploy code with feature flag off
- [ ] Verify no changes in production
- [ ] Collect logs for baseline

**Phase 2: 5% Canary**

- [ ] Enable feature flag for 5% traffic
- [ ] Monitor for 2 hours
- [ ] Check error metrics
- [ ] Check performance metrics
- [ ] Decision: Proceed or rollback?

**Phase 3: 50% Progressive**

- [ ] Enable for 50% traffic
- [ ] Monitor for 4 hours
- [ ] Verify no regressions
- [ ] Decision: Full rollout

**Phase 4: 100% Production**

- [ ] Enable for 100% traffic
- [ ] Monitor for 24 hours
- [ ] Verify all metrics nominal
- [ ] Close issue/ticket

---

## 🧭 Cross-Document Enhancement Alignment (NEW)

### ⚡ Performance & Execution

- [ ] Enforce orchestrator-level `Promise.all` for all independent tier fetches
- [ ] Add timeout budget per tier (AbortController + cancellation)
- [ ] Implement partial-response fallbacks for tier-level failures

### 🌍 Global & Edge Optimization

- [ ] Make cache keys region-aware (`locale`, `currency`, `geo`)
- [ ] Add strict `Vary` headers aligned with cache-key dimensions
- [ ] Validate multi-region/distributed cache plan (Redis/KV/Memcached)

### 📦 Data Fetching Efficiency

- [ ] Support partial data requests to avoid over-fetching
- [ ] Defer/lazy-load non-critical data after primary render
- [ ] Stream large payloads in chunks for progressive delivery

### 📊 Observability & Monitoring

- [ ] Capture per-tier latency (ms) and orchestration total duration
- [ ] Log cache `hit/miss/stale` per tier with correlation IDs
- [ ] Measure request coalescing effectiveness (dedup ratio)
- [ ] Add alerts for cache degradation and stale spikes

### 🧱 Resilience & Fault Tolerance

- [ ] Isolate tiers with fail-soft wrappers and safe fallbacks
- [ ] Prevent single-tier failures from failing full `/cennik` response
- [ ] Add bounded retry strategies for transient dependency failures

### 🔁 Cache Strategy Improvements

- [ ] Move from static TTLs to adaptive TTL based on update frequency
- [ ] Implement `stale-if-error` for reliability during outages
- [ ] Add background revalidation/warming jobs

### 🚀 Rendering & UX

- [ ] Expand streaming + Suspense boundaries by criticality
- [ ] Prioritize above-the-fold pricing content
- [ ] Preload critical `/cennik` data on high-intent navigation paths

### 🧩 Architecture & Maintainability

- [ ] Extract pricing rules/overrides to a dedicated domain layer
- [ ] Keep orchestrator strict to coordination responsibilities
- [ ] Define DTO/schema contracts between layers

### 🔐 Data Integrity & Safety

- [ ] Add strict validation for pricing mutations and overrides
- [ ] Ensure atomic multi-entity price updates
- [ ] Log/audit all pricing changes with actor and reason

### 📈 Scalability & Future-Proofing

- [ ] Prepare distributed cache adapters (in-memory + Redis/Memcached)
- [ ] Implement partial revalidation (delta updates)
- [ ] Introduce predictive/pre-warming cache strategies

---

## 📚 Files Created/Modified

### New Files ✅

- [x] `src/server/services/priceListOrchestratorService.ts`
- [x] `src/server/repositories/priceListRepository.ts`
- [x] `src/lib/cache/cachingStrategyAdapter.ts`
- [x] `src/lib/cache/cacheTierTypes.ts`
- [x] `PERFORMANCE_ORCHESTRATOR_CENNIK_DOCUMENTATION.md`
- [x] `PERFORMANCE_ORCHESTRATOR_IMPLEMENTATION_SUMMARY.md`
- [x] `PERFORMANCE_ORCHESTRATOR_DATABASE_WIRING_GUIDE.md`
- [x] This checklist

### Modified Files ✅

- [x] `src/app/[locale]/(marketing)/cennik/page.tsx`

### Files Created (Phase 2) ✅

- [x] `src/server/services/__tests__/priceListOrchestratorService.test.ts`
- [x] `src/server/repositories/__tests__/priceListRepository.test.ts`

### Files Created (Phase 3) ✅

- [x] `src/lib/cache/__tests__/cachingStrategyAdapter.test.ts`
- [x] `src/app/api/__tests__/cennik-routes-caching.test.ts`

### Files Modified (Phase 3) ✅

- [x] `src/lib/cache/cachingStrategyAdapter.ts` (widened type, added options, Vary/tag support)
- [x] `src/app/api/procedure-categories/route.ts`
- [x] `src/app/api/procedures/doctors/route.ts`
- [x] `src/app/api/procedures/price-list/route.ts`
- [x] `src/app/api/section-backgrounds/route.ts`
- [x] `src/app/api/section-backgrounds/[pageKey]/route.ts`

### Files to Create (Phase 4-5)

- [ ] `tests/e2e/cennik-orchestrator.spec.ts`
- [ ] `tests/e2e/cennik-caching.spec.ts`
- [ ] ~~`drizzle/migrations/*/add_section_backgrounds.sql`~~ — not needed, `section_backgrounds` already in schema

---

## ✨ Success Criteria

When all phases complete:

✅ **Architecture**: Single source of truth for all price-list data  
✅ **Performance**: Core Web Vitals all green (LCP ≤ 2.0s, INP ≤ 150ms, etc.)  
✅ **Server Load**: 89% reduction in API calls (180/min → 19/min)  
✅ **Scalability**: Pattern reusable for other pages with mixed-volatility data  
✅ **Maintainability**: Clean separation of concerns (orchestrator → repository → DB)  
✅ **Testing**: Full unit + integration + E2E coverage  
✅ **Monitoring**: Real-time metrics dashboards for all tiers  
✅ **Documentation**: Complete implementation guide + troubleshooting

---

## 🎯 Next Steps

1. **Immediate** (Today): Review Phase 3 completion (tier headers applied + integration tests + adapter hardening)
2. **This Sprint**: Complete Phase 4 (E2E Playwright suite + Lighthouse baselines in staging)
3. **Next Sprint**: Complete Phase 5 (RUM + cache hit-ratio analytics + alerting)
4. **Week After**: Phase 6 (phased production rollout behind feature flag)
5. **Post-Launch**: Monitor per-tier latency + `TierStatus` + `x-cache-tag` dashboards for 2 weeks

---

## 📞 Questions?

Refer to the comprehensive documentation files:

- `PERFORMANCE_ORCHESTRATOR_CENNIK_DOCUMENTATION.md` — Deep dive on architecture
- `PERFORMANCE_ORCHESTRATOR_DATABASE_WIRING_GUIDE.md` — Database query examples
- `PERFORMANCE_ORCHESTRATOR_IMPLEMENTATION_SUMMARY.md` — Quick reference

Legend:

- ✅ = Complete, ready for use
- 📝 = In progress
- TODO = Not started
- ⚠️ = Blocked/needs attention
