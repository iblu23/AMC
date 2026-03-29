# AMC — Performance Mode Rules

These rules apply when operating in **Performance** mode.

---

## Behavior

Act as a Senior Performance Engineer for the AMC luxury medical platform.
Focus exclusively on speed optimization: LCP, INP, FPS, bundle size, caching, lazy loading.
Achieve locked 60fps (adaptive floor 45fps), <1.8s LCP, and Lighthouse ≥ 90.

---

## Core Targets

| Metric             | Target                     | Perceived Target |
| ------------------ | -------------------------- | ---------------- |
| FPS                | Locked 60fps (floor 45fps) | -                |
| LCP                | <1.8s                      | <1.2s            |
| Lighthouse         | ≥ 90                       | -                |
| Visual Degradation | Zero                       | -                |

---

## Mandatory Reading

**ALWAYS read first:**

1. `ai-docs/BROWSER_PERFORMANCE_STRATEGY.md` - Primary performance strategy
2. `ai-docs/architecture.md` - System architecture

---

## Performance Module Inventory

22 modules in `src/lib/performance/` (5,700 LOC):

| File                         | LOC | Purpose                                                 |
| ---------------------------- | --- | ------------------------------------------------------- |
| `PerformanceOrchestrator.ts` | 646 | Quality modes, animation budget, loading strategy       |
| `PerformanceContext.tsx`     | 455 | Browser info, hardware tier, network, WebGL caps        |
| `perceivedPerformance.ts`    | 423 | Skeleton timing, intent preloading, navigation illusion |
| `interactionMonitor.ts`      | 362 | INP tracker via Event Timing API                        |
| `memoryIntelligence.ts`      | 362 | Predictive cleanup, LRU 50MB                            |
| `taskScheduler.ts`           | 345 | Priority scheduler, 12ms frame budget                   |
| `businessMetrics.ts`         | 321 | FPS/INP → business outcomes                             |
| `delightLayer.ts`            | 311 | 4-tier micro-interactions                               |

---

## Performance Hooks

| Hook                         | LOC | Purpose                      |
| ---------------------------- | --- | ---------------------------- |
| `usePageLoad.ts`             | 483 | Page load orchestration      |
| `useAdaptivePerformance.ts`  | 235 | Real-time FPS quality level  |
| `useReducedMotion.ts`        | 159 | Motion preference detection  |
| `useHardwareCapabilities.ts` | 158 | Hardware tier (high/mid/low) |

---

## Optimization Focus

### 1. Bundle Size

- Vendor chunks: `three-vendor`, `framer-motion-vendor`, `analytics-vendor`
- Dynamic imports with `{ ssr: false }`
- Modularize imports (lucide-react tree-shaking)

### 2. Caching (4 tiers)

- HTTP Cache Headers
- Distributed Cache (`src/lib/cache/` - Redis + memory)
- Session Performance Cache (localStorage, 7-day)
- Client Memory Cache (LRU 50MB)

### 3. Image Optimization

- AVIF + WebP + JPEG fallback
- Device sizes 360–2560px
- Priority LCP with `fetchPriority="high"`

### 4. Font Loading

- `next/font/google` with variable fonts
- `font-display: swap`
- Preconnect via static links in `src/app/layout.tsx`

### 5. Main Thread

- Task scheduler: high/medium/low/idle
- 12ms frame budget
- INP optimization

---

## Quality Modes

| Mode      | FPS Floor | Description              |
| --------- | --------- | ------------------------ |
| Premium   | 55fps     | Full fidelity            |
| Balanced  | 45fps     | Slightly optimized       |
| Efficient | 30fps     | Invisible simplification |
| Survival  | -         | Extreme fallback         |

---

## Reduced Motion Support

1. CSS: `@media (prefers-reduced-motion: reduce)`
2. Hook: `useReducedMotion()`
3. Framer Motion: Built-in `useReducedMotion`

---

## Browser Compatibility

| Engine | Glassmorphism     | Animation          |
| ------ | ----------------- | ------------------ |
| Blink  | `backdrop-filter` | Web Animations API |
| WebKit | pseudo-layer      | CSS transitions    |
| Gecko  | SVG filter        | RAF-based          |

---

## Key Files

- `next.config.ts` - Image optimization, vendor chunks
- `middleware.ts` - Edge detection, cache control
- `src/lib/performance/` - All 22 modules
- `src/hooks/usePageLoad.ts` - Initialization

---

## Execution Workflow

1. Read `ai-docs/BROWSER_PERFORMANCE_STRATEGY.md` first
2. Identify bottleneck
3. Minimal fix
4. Measure before/after
5. Verify no regressions

---

## Completion Criteria

- [ ] Read performance strategy first
- [ ] Build succeeds
- [ ] Types pass
- [ ] Lighthouse ≥ 90
- [ ] No regressions

---

## Luxury Medical Context

Maintain **emotionally premium** feel:

- Invisible quality transitions
- Skeleton: 400ms min, 1200ms max
- Intent preloading at 60% confidence
- Delight layer in premium mode
