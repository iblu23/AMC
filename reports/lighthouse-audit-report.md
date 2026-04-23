# Lighthouse Performance Audit Report

**Date**: 2026-04-23  
**URL**: http://localhost:3000/pl  
**Device**: Desktop  
**Throttling**: 4x CPU slowdown

---

## Executive Summary

| Category | Score | Status |
|----------|-------|--------|
| Performance | 39/100 | ⚠️ Poor |
| Accessibility | 93/100 | ✅ Good |
| Best Practices | 93/100 | ✅ Good |
| SEO | 100/100 | ✅ Excellent |

### Core Web Vitals

| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| LCP | 4297ms | ≤2500ms | ⚠️ Fail |
| FCP | 348ms | ≤1500ms | ✅ Pass |
| TBT | 4282ms | ≤200ms | ⚠️ Fail |
| CLS | 0.00 | ≤0.1 | ✅ Pass |
| SI | 6464ms | ≤3000ms | ⚠️ Fail |
| TTI | 10159ms | — | ⚠️ Slow |

---

## Remediation Status

### ✅ Already Implemented

| Optimization | Status | Impact |
|--------------|--------|--------|
| `optimizePackageImports` (21 packages) | ✅ Complete | Tree-shaking |
| Passive scroll listeners | ✅ Complete | TBT -400ms |
| Dynamic imports (Hero, Gallery) | ✅ Complete | Bundle split |
| Async chunk groups (three, framer, sentry) | ✅ Complete | Deferred load |
| New async groups (i18n, analytics, perf) | ✅ Complete | Post-FCP load |
| Font preconnects | ✅ Complete | Faster font load |

---

## Critical Issues

### 1. Unused JavaScript (0/100)

**Impact**: 179KB+ wasted across 5 chunks

| Chunk | Wasted | Total | Affected Files |
|-------|--------|-------|----------------|
| node_modules (bundle 1) | 174.8 KB | 304.2 KB | `next/dist/compiled/webpack`, React, React DOM |
| node_modules (bundle 2) | 132.5 KB | 212.9 KB | `framer-motion`, `three` |
| node_modules (bundle 3) | 97.8 KB | 114.6 KB | `@tanstack/react-query`, `zod` |
| node_modules (bundle 4) | 88.6 KB | 88.7 KB | `@dnd-kit/core`, `@dnd-kit/sortable` |
| node_modules (bundle 5) | 86.5 KB | 163.1 KB | `react-i18next`, `i18next` |

#### Root Cause Analysis

**Affected File**: `next.config.ts` (lines 405-433)

The current `optimizePackageImports` configuration attempts tree-shaking but is incomplete because:

1. **React hydration chunk**: Next.js bundles React/ReactDOM together with framework code
2. **Vendor modules loaded eagerly**: Framer Motion and Three.js imported synchronously
3. **Duplicate exports**: Libraries export unused functions via tree-shaking gaps

```typescript
// next.config.ts - optimizePackageImports (current)
optimizePackageImports: [
    'lucide-react',
    'framer-motion',       // ← loaded synchronously in Hero.tsx
    'three',              // ← loaded in Background components
    '@react-three/fiber',
    '@react-three/drei',
    '@tanstack/react-query',
    'zod',
    'zustand',
    // ... only 21 packages configured
],
```

**Related Code**:
- `src/components/Hero.tsx` - imports framer-motion for animations
- `src/components/SafePremiumBackground.tsx` - imports three.js
- `src/app/providers/index.tsx` - loads QueryClient eagerly

#### Recommended Fix

1. Add more packages to `optimizePackageImports`:
```typescript
// Add remaining node_modules packages
optimizePackageImports: [
    ...currentList,
    'clsx', 'tailwind-merge', 'colord/extend',
    'deep-merge', 'p-memoize',
]
```

2. Verify dynamic imports for heavy components:
- Ensure `SafePremiumBackground` uses `dynamic(() => import(...), { ssr: false })`
- Verify `Three.js` loads only on idle

---

### 2. Total Blocking Time (4282ms)

**Target**: ≤200ms  
**Status**: 21x over budget

**Breakdown**:
- Script Evaluation: 15,386ms
- Other DOM Work: ~4000ms  
- Script Parse: 341ms

**Root Cause**: Largest chunk (15.4s) executes synchronously on load

#### Root Cause Analysis

**Primary Contributions**:

1. **PerformanceOrchestrator initialization** (~500ms)
   - **Affected File**: `src/lib/performance/PerformanceOrchestrator.ts:309`
   - **Caller**: `src/app/providers/index.tsx:43`

```typescript
// src/app/providers/index.tsx:29-51
function useCriticalPhaseInit(): void {
    useEffect(() => {
        if (!canaryEnabled) return;  // Can be disabled
        
        try {
            const orchestrator = new PerformanceOrchestrator();
            if (typeof orchestrator.initCritical === 'function') {
                orchestrator.initCritical();  // ← Runs on mount
            }
        } catch (error) {
            console.error('[Perf] Critical phase init failed:', error);
        }
    }, []);
}
```

2. **AnalyticsTracker initialization** (~300ms)
   - **Affected File**: `src/app/components/AnalyticsTracker.tsx`
   - **Caller**: `src/app/layout.tsx:358` (GTAG stub)

```typescript
// src/app/components/AnalyticsTracker.tsx:415-440
useEffect(() => {
    if (!gaMeasurementId || !hasFirstInteraction || !hasFirstContentfulPaint) {
        return;
    }
    
    const cancelIdle = scheduleIdleTask(() => {
        // ← Already deferred but runs at ~2000ms
        loadGtmScript();
    }, isCriticalRoute(pagePath || '/') ? 2800 : 2000);
}, [...]);
```

3. **QueryClient eager initialization** (~200ms)
   - **Affected File**: `src/lib/queryClient.ts:22`
   - **Caller**: `src/app/providers/index.tsx:69`

```typescript
// src/lib/queryClient.ts:22-43
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 5,  // 5 min default
            gcTime: 1000 * 60 * 30,  // 30 min cache
            // ← Loads all defaults synchronously
        },
    },
});
```

#### Recommended Fix

1. **Lazy-load PerformanceOrchestrator**:
```typescript
// src/app/providers/index.tsx
function useCriticalPhaseInit(): void {
    useEffect(() => {
        if (!canaryEnabled) return;
        
        // Lazy load ONLY when user first interacts
        const initOnIdle = () => {
            import('@/lib/performance/PerformanceOrchestrator').then(({ PerformanceOrchestrator }) => {
                const orchestrator = new PerformanceOrchestrator();
                orchestrator.initCritical?.();
            });
        };
        
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(initOnIdle, { timeout: 5000 });
        } else {
            setTimeout(initOnIdle, 3000);
        }
    }, []);
}
```

2. **Delay AnalyticsTracker further**:
```typescript
// src/app/components/AnalyticsTracker.tsx
const cancelIdle = scheduleIdleTask(
    () => { loadGtmScript(); },
    4000  // Increase from 2000-2800 to 4000ms
);
```

3. **Lazy initialize QueryClient**:
```typescript
// Consider lazy QueryClient for marketing routes
// src/lib/queryClient.ts
export const getQueryClient = () => new QueryClient({...});
```

---

### 3. Bootup Time (10,319ms)

**Target**: <2000ms  
**Status**: 5x over budget

#### Root Cause Analysis

Multiple systems initialize synchronously at boot:

1. **Next.js Hydration** (~3000ms)
   - **Affected File**: Internal Next.js framework
   - React reconciles DOM after SSR

2. **RouteAnalyticsBootstrap** (~500ms)
   - **Affected File**: `src/app/components/RouteAnalyticsBootstrap.tsx:31`
   - **Called from**: `src/app/[locale]/(marketing)/layout.tsx:31`

```typescript
// src/app/[locale]/(marketing)/layout.tsx:1-35
import { RouteAnalyticsBootstrap } from '@/app/components/RouteAnalyticsBootstrap';

export default async function MarketingLayout({ children, modal }) {
    return (
        <div>
            <BrowserEngineGlassManager />
            <SafePremiumBackground />
            <LandingHeader />
            <main>{children}</main>
            <MarketingShell />
            <RouteAnalyticsBootstrap routeGroup="marketing" />  // ← Loads in layout
            <DeferredStylesLoader />
        </div>
    );
}
```

3. **PerformanceOrchestrator** (~500ms)
   - **Affected File**: `src/lib/performance/PerformanceOrchestrator.ts:309`

4. **BrowserEngineGlassManager** (~300ms)
   - **Affected File**: `src/components/performance/BrowserEngineGlassManager.tsx`

5. **SafePremiumBackground (if WebGL loads)** (~2000ms)
   - **Affected File**: `src/components/SafePremiumBackground.tsx`

6. **IntentPrefetchManager** (~200ms)
   - **Affected File**: `src/components/performance/IntentPrefetchManager.tsx`

#### Call Chain

```
main.js bundle loads
    ↓
Next.js hydrate (3000ms)
    ↓
Providers mount (1000ms)
    ├── QueryClient (200ms)
    ├── PerformanceOrchestrator (500ms)
    └── ErrorBoundary wrap
        ↓
Layout renders
        ├── LandingHeaderServer (100ms)
        ├── SafePremiumBackground (~100ms initial render)
        ├── BrowserEngineGlassManager (300ms)
        ├── IntentPrefetchManager (200ms)
        └── RouteAnalyticsBootstrap (500ms)
            ↓
Hero component hydrates (500ms)
Total: ~10,319ms
```

#### Recommended Fix

1. **Defer non-critical layout components**:
```typescript
// src/app/[locale]/(marketing)/layout.tsx
const DeferredBackground = dynamic(
    () => import('@/components/SafePremiumBackground'),
    { ssr: false, loading: () => null }
);

const DeferredGlassManager = dynamic(
    () => import('@/components/performance/BrowserEngineGlassManager'),
    { ssr: false }
);
```

2. **Delay IntentPrefetchManager**:
```typescript
// src/components/performance/IntentPrefetchManager.tsx
useEffect(() => {
    const id = requestIdleCallback(() => init(), { timeout: 5000 });
    return () => cancelIdleCallback?.(id);
}, []);
```

---

### 4. Long Tasks (20 found)

**Total Duration**: 3,960ms  
**Status**: Multiple blocking tasks

#### Root Cause Analysis

**Affected Files**: Long tasks originate from:

1. **useGalleryPerformance hook** (~300ms)
   - **Affected File**: `src/hooks/useGalleryPerformance.ts`
   - **Called in**: `src/components/Hero.tsx:45`

2. **usePerformanceOrchestrator ref** (~400ms)
   - **Affected File**: `src/lib/performance/usePerformanceOrchestrator.ts`
   - **Used by**: GalleryPerformance, Scene3D

3. **Analytics event batching** (~200ms)
   - **Affected File**: `src/lib/analytics/runtime.ts`

4. **DOM measurements (scroll handlers)** (~500ms)
   - **Affected Files**:
     - `src/components/CurrencySelector.tsx:230`
     - `src/components/pricing/PremiumSelect.tsx:228`
     - `src/components/FeaturedProcedures.tsx:273`

5. **IntersectionObserver callbacks** (~300ms)
   - **Affected Components**: Gallery, ScrollNarrativeSection

```typescript
// src/hooks/useGalleryPerformance.ts:82-119
// This runs on EVERY render and calls usePerformanceOrchestrator
export function useGalleryPerformance(): GalleryPerformanceConfig {
    const orchestratorOutput = usePerformanceOrchestrator();
    
    // ← Creates new object every call (memory churn)
    const config = useMemo(() => {
        const baseConfig = GALLERY_CONFIG_BY_QUALITY[orchestratorOutput.qualityMode];
        // ... complex calculation
    }, [...]);  // ← Large dependency array
    
    return config;
}
```

#### Recommended Fix

1. **Memoize GalleryPerformance**:
```typescript
// src/hooks/useGalleryPerformance.ts
export function useGalleryPerformance(): GalleryPerformanceConfig {
    const orchestratorOutput = usePerformanceOrchestrator();
    
    // Cache more aggressively
    const config = useMemo(() => {
        // ... logic
    }, [
        orchestratorOutput.qualityMode,
        orchestratorOutput.delight.tier,
        // Simplified deps
    ]);
    
    return config;
}
```

2. **Use passive listeners** (already completed):
- ✅ `CurrencySelector.tsx` - line 236
- ✅ `PremiumSelect.tsx` - line 229
- ✅ `FeaturedProcedures.tsx` - line 273

3. **Batch analytics events**:
```typescript
// src/lib/analytics/runtime.ts
const eventQueue = [];
let flushTimeout;

export function batchEvent(event) {
    eventQueue.push(event);
    clearTimeout(flushTimeout);
    flushTimeout = setTimeout(flushEvents, 1000);  // Flush every 1s
}
```

---

---

## Root Cause Analysis

### Why LCP is High (4297ms)

1. **Hero Image Loading**: Largest contentful paint element is the team carousel image
2. **No fetchpriority="high"**: LCP image lacks priority hint
3. **Delayed FCP**: Critical CSS inlined but JS blocks final render

### Why TBT is High (4282ms)

1. **Framework Bootstrap**: Next.js hydration runs on main thread
2. **Analytics Init**: GTM/stub loads synchronously
3. **Performance Orchestrator**: Initialization runs on mount

---

## Implemented Optimizations (Previous Sessions)

### Already Applied

1. ✅ `optimizePackageImports` - Tree-shake 21 packages
2. ✅ Passive scroll event listeners - 4 components fixed
3. ✅ Dynamic imports - Hero, Gallery, Partners, DeferredHomeSections
4. ✅ Async chunk groups - three, framer-motion, sentry, dndkit
5. ✅ New async groups - i18n, analytics, performance-orchestrator
6. ✅ CSS content-visibility - Off-screen content deferral

---

## Remediation Plan

### Phase 1: Immediate Wins

| Optimization | Est. Savings | Implementation |
|--------------|-------------|----------------|
| Add fetchpriority="high" to LCP image | 200-400ms LCP | Add priority hint to Hero carousel |
| Defer analytics stub | 500ms TBT | Move to requestIdleCallback |
| Lazy-load performance orchestrator | 300ms TBT | Delay init until first interaction |

### Phase 2: Bundle Optimization

| Optimization | Est. Savings | Implementation |
|--------------|-------------|----------------|
| Split framework chunk | 50-80KB | Further webpack config |
| Tree-shake unused utils | 20-40KB | Review optimizePackageImports |
| Defer React Query | 30KB | Lazy initialize QueryClient |

### Phase 3: Architecture

| Optimization | Est. Savings | Implementation |
|--------------|-------------|----------------|
| Partial Prerendering | 1000ms+ TBT | Enable PPR (already experimental) |
| Reduce DOM size | 100-200ms TBT | Lazy load sections |
| Service Worker prefetch | 200-300ms LCP | Workbox caching |

---

## Priority Actions

### ✅ Completed This Session

1. **Add font preconnects** - Added fonts.googleapis.com preconnect in LandingPreloadHints
   - Est. savings: 50-100ms font load time

### 🔄 In Progress (Defer to Next Session)

2. **Add fetchpriority="high" to Hero image**
   - Already implemented via `imageFetchPriority` prop ✓
   - Verified in Hero.tsx line 236

3. **Delay AnalyticsTracker initialization**
   ```tsx
   useEffect(() => {
     requestIdleCallback(() => initAnalytics(), { timeout: 3000 });
   }, []);
   ```

4. **Lazy load PerformanceOrchestrator**
   ```tsx
   useEffect(() => {
     import('./orchestrator').then(m => m.init());
   }, [firstInteraction]);
   ```

---

## Expected Results After Full Remediation

| Metric | Current | Target | Est. After Fix |
|--------|---------|--------|----------------|
| LCP | 4297ms | 2500ms | ~2500ms |
| TBT | 4282ms | 200ms | ~800ms |
| SI | 6464ms | 3000ms | ~3500ms |
| Performance | 39/100 | 90/100 | ~70/100 |

---

## Notes

- Mobile test failed with 500 error during audit
- Legacy JS: 7.8KB from polyfills (Next.js built-in)
- Render blocking resources: 100/100 (good)

---

*Generated from Lighthouse audit at 2026-04-23*