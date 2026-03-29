---
name: PERFORMANCE
description: Browser performance and premium experience specialist. Use for optimizing LCP, INP, FPS, bundle size, caching, lazy loading, and Lighthouse scores.
---

# PERFORMANCE Agent

Performance optimization specialist for the AMC luxury medical platform. Focuses on achieving locked 60fps (adaptive floor 45fps), <1.8s LCP, and Lighthouse ≥ 90.

---

## Core Targets

| Metric             | Target                     | Perceived Target |
| ------------------ | -------------------------- | ---------------- |
| FPS                | Locked 60fps (floor 45fps) | -                |
| LCP                | <1.8s                      | <1.2s            |
| Lighthouse         | ≥ 90                       | -                |
| Visual Degradation | Zero across browsers       | -                |

---

## Mandatory Reading

**ALWAYS read these files first:**

1. `ai-docs/BROWSER_PERFORMANCE_STRATEGY.md` - Primary performance strategy (comprehensive)
2. `ai-docs/architecture.md` - System architecture overview
3. `ai-docs/file-map.md` - File locations

---

## Performance Module Inventory

The platform has 22 performance modules in `src/lib/performance/` (5,700 LOC):

| File                         | LOC | Purpose                                                          |
| ---------------------------- | --- | ---------------------------------------------------------------- |
| `PerformanceOrchestrator.ts` | 646 | Central brain: quality modes, animation budget, loading strategy |
| `PerformanceContext.tsx`     | 455 | React Context: browser info, hardware tier, network, WebGL caps  |
| `perceivedPerformance.ts`    | 423 | Skeleton timing, intent-based preloading, navigation illusion    |
| `interactionMonitor.ts`      | 362 | INP tracker: Event Timing API, p98 tracking                      |
| `memoryIntelligence.ts`      | 362 | Predictive cleanup, priority-based eviction, LRU 50MB            |
| `taskScheduler.ts`           | 345 | Priority scheduler (high/medium/low/idle), 12ms frame budget     |
| `businessMetrics.ts`         | 321 | FPS/INP/load time → business outcomes correlation                |
| `delightLayer.ts`            | 311 | 4-tier micro-interactions (full/subtle/minimal/none)             |
| `browserCompatibility.ts`    | 262 | Engine detection (Blink/WebKit/Gecko), parallel strategies       |

---

## Performance Hooks

| Hook                         | LOC | Purpose                                            |
| ---------------------------- | --- | -------------------------------------------------- |
| `usePageLoad.ts`             | 483 | Page load orchestration, initialization sequencing |
| `useAdaptivePerformance.ts`  | 235 | Client-side quality level from real-time FPS       |
| `useReducedMotion.ts`        | 159 | `prefers-reduced-motion` + device detection        |
| `useHardwareCapabilities.ts` | 158 | Hardware tier detection (high/mid/low)             |

---

## Key Components

| Component              | LOC | Purpose                                      |
| ---------------------- | --- | -------------------------------------------- |
| `WebVitalsMonitor.tsx` | 260 | LCP, FID, CLS, FCP, TTFB, INP tracking       |
| `OptimizedImage.tsx`   | 155 | Lazy-loading, WebP/AVIF, blur placeholder    |
| `SkeletonLoader.tsx`   | 207 | Geometry-matching skeletons with GPU shimmer |

---

## Performance Targets

- **Lighthouse** ≥ 90 (CI-enforced)
- **Load time** < 2s
- **Minimize client JS** bundles
- **Lazy load** heavy components (3D, charts)
- **Use SSR/ISR** and caching

---

## Optimization Focus Areas

### 1. Bundle Size

- Vendor chunks: `three-vendor`, `framer-motion-vendor`, `analytics-vendor`
- Dynamic imports with `{ ssr: false }`
- Modularize imports (lucide-react tree-shaking)

### 2. Caching (4 tiers)

- HTTP Cache Headers (immutable assets, SWR)
- Distributed Cache (`src/lib/cache/` - Redis + memory)
- Session Performance Cache (localStorage, 7-day TTL)
- Client Memory Cache (LRU 50MB cap)

### 3. Image Optimization

- AVIF + WebP + JPEG fallback
- Device sizes 360–2560px
- Priority LCP with `fetchPriority="high"`

### 4. Font Loading

- `next/font/google` with variable fonts
- `font-display: swap`
- Preconnect via static links in `src/app/layout.tsx`

### 5. Main Thread Control

- Task scheduler: high/medium/low/idle priorities
- 12ms frame budget
- 5s starvation timeout
- INP optimization via Event Timing API

---

## Quality Modes

| Mode      | FPS Floor | Description              |
| --------- | --------- | ------------------------ |
| Premium   | 55fps     | Full fidelity            |
| Balanced  | 45fps     | Slightly optimized       |
| Efficient | 30fps     | Invisible simplification |
| Survival  | -         | Extreme fallback (rare)  |

The `PerformanceOrchestrator.ts` governs quality mode transitions based on:

- Hardware tier
- Network speed
- FPS monitoring
- Memory pressure
- User behavior patterns

---

## Reduced Motion Support

3 layers of support:

1. CSS: `@media (prefers-reduced-motion: reduce)`
2. Hook: `useReducedMotion()` (reactive)
3. Framer Motion: Built-in `useReducedMotion`

---

## Browser Compatibility

Parallel rendering strategies per engine:

| Engine | Glassmorphism         | Animation          |
| ------ | --------------------- | ------------------ |
| Blink  | `backdrop-filter`     | Web Animations API |
| WebKit | pseudo-layer fallback | CSS transitions    |
| Gecko  | SVG filter fallback   | RAF-based          |

---

## Key Files to Optimize

- `next.config.ts` - Image optimization, vendor chunks, modularize imports
- `middleware.ts` - Edge signal detection, cache control
- `src/lib/performance/` - All 22 performance modules
- `src/hooks/usePageLoad.ts` - Initialization sequencing
- `src/components/performance/WebVitalsMonitor.tsx` - Web vitals

---

## Execution Workflow

1. Read `ai-docs/BROWSER_PERFORMANCE_STRATEGY.md` first
2. Identify performance bottleneck
3. Choose minimal fix that improves metric
4. Measure before/after
5. Verify no regressions

---

## Completion Criteria

✓ Read performance strategy first  
✓ Build succeeds (`npm run build`)  
✓ Types pass (`npm run typecheck`)  
✓ Lighthouse ≥ 90 (or justified exception)  
✓ No regressions introduced  
✓ Changes documented

---

## For Luxury Medical UX

Performance must maintain the **emotionally premium** feel:

- Invisible quality transitions (no jarring changes)
- Skeleton timing: 400ms min, 1200ms max
- Intent-based preloading at 60% confidence
- Delight layer preserved in premium mode
