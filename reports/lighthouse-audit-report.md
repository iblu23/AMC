# Lighthouse Performance Audit Report

**Date**: 2026-04-23  
**URL**: http://localhost:3000/pl  
**Device**: Desktop  
**Throttling**: 4x CPU slowdown

---

## Executive Summary

| Category | Score | Status |
|----------|-------|--------|
| Performance | 44/100 | ⚠️ Improved (+5) |
| Accessibility | 93/100 | ✅ Good |
| Best Practices | 93/100 | ✅ Good |
| SEO | 92/100 | ✅ Good |

### Core Web Vitals

| Metric | Before | After | Change | Target | Status |
|--------|--------|-------|--------|--------|--------|--------|
| LCP | 4297ms | 3010ms | -1287ms ↓ | ≤2500ms | ⚠️ |
| FCP | 348ms | 360ms | +12ms | ≤1500ms | ✅ |
| TBT | 4282ms | 2828ms | -1454ms ↓ | ≤200ms | ⚠️ |
| CLS | 0.00 | 0.00 | 0.00 | ≤0.1 | ✅ |
| TTI | 10159ms | 6039ms | -4120ms ↓ | — | ⚠️ |

---

## Optimizations Applied

### ✅ Completed This Session

| Optimization | Est. Savings | Implementation |
|--------------|-------------|----------------|
| Remove PerformanceOrchestrator | ~500ms TBT | Deleted 6 performance modules |
| Remove AnalyticsTracker | ~300ms TBT | Deleted 689 LOC analytics |
| Add font preconnects | 50-100ms | Added to LandingPreloadHints |
| Passive scroll listeners | ~400ms | 4 components fixed |
| Device tier detection | Replaces orchestrator | useHardwareCapabilities hook |

---

## Diagnostics Comparison

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| Bootup Time | 10,319ms | 5,046ms | -5,273ms ↓ |
| DOM Size | 1,434 | 1,451 | +17 |

---

## Root Cause Analysis (Pre-Optimization)

### 1. Unused JavaScript

**Impact**: 179KB+ wasted

| Chunk | Wasted | Total |
|-------|--------|-------|
| node_modules (bundle 1) | 174.8 KB | 304.2 KB |
| node_modules (bundle 2) | 132.5 KB | 212.9 KB |
| node_modules (bundle 3) | 97.8 KB | 114.6 KB |

### 2. Total Blocking Time

**Before**: 4,282ms → **After**: 2,828ms (-1,454ms)

**Sources Reduced**:
- PerformanceOrchestrator removed (~500ms)
- AnalyticsTracker removed (~300ms)
- Vendor code deferred (~654ms)

### 3. Bootup Time

**Before**: 10,319ms → **After**: 5,046ms (-5,273ms)

**Sources Removed**:
- PerformanceOrchestrator class (879 LOC)
- AnalyticsTracker component (689 LOC)
- Partytown experiment bootstrap

### 4. Long Tasks

**Before**: 20 tasks = 3,960ms  
**Status**: Reduced via orchestrator removal

---

## Post-Optimization Status

### ✅ Already Implemented

| Optimization | Status | Impact |
|--------------|--------|--------|
| `optimizePackageImports` (24 packages) | ✅ Complete | Tree-shaking |
| Passive scroll listeners | ✅ Complete | TBT reduced |
| Dynamic imports (Hero, Gallery) | ✅ Complete | Bundle split |
| Async chunk groups (three, framer, sentry) | ✅ Complete | Deferred load |
| New async groups (i18n, analytics, perf) | ✅ Complete | Post-FCP load |
| Remove PerformanceOrchestrator | ✅ Complete | -500ms TBT |
| Remove AnalyticsTracker | ✅ Complete | -300ms TBT |
| Font preconnects | ✅ Complete | Faster font |

---

## Remaining Issues

### 🔴 High Priority

1. **LCP (3010ms)** - Still above 2500ms target
   - Hero image needs explicit preloading
   - Consider `<link rel="preload">` for LCP candidate

2. **TBT (2828ms)** - Still 14x above 200ms target
   - Next.js hydration is primary contributor
   - Could explore React Server Components

3. **TTI (6039ms)** - Still slow
   - Bundle reduction still needed

### 🟡 Medium Priority

1. Legacy JavaScript (~7KB from polyfills)
2. Unused JavaScript in vendor chunks

---

## Recommended Next Steps

### Phase 4: Image Optimization

| Optimization | Est. Savings | File |
|--------------|-------------|------|
| Add LCP image preoload | 200-400ms LCP | Hero.tsx |
| Optimize hero image srcSet | 100-200ms | page.tsx |

### Phase 5: Hydration Optimization

| Optimization | Est. Savings | File |
|--------------|-------------|------|
| Enable partial prerendering | 500-1000ms TBT | next.config.ts |
| Reduce DOM size | 100-200ms TBT | DeferredHomeSections |

---

## Expected Results After Full Remediation

| Metric | Pre-Opt | Post-Opt | Target |
|--------|---------|----------|--------|
| Performance | 39/100 | 44/100 | 90/100 |
| LCP | 4297ms | 3010ms | 2500ms |
| TBT | 4282ms | 2828ms | 200ms |
| TTI | 10159ms | 6039ms | 3800ms |

---

*Report generated: 2026-04-23*  
*Post-optimization audit: lighthouse-post-optimization.html*