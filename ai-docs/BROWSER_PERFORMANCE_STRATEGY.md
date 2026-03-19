# Browser Performance & Premium Experience Strategy

**Version**: 1.0
**Date**: 2026-03-19
**Status**: Implementation Plan
**Target**: 60fps, <2s load, Lighthouse ≥ 90, zero visual degradation across all browsers

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Current State Audit](#2-current-state-audit)
3. [Browser Compatibility Matrix](#3-browser-compatibility-matrix)
4. [Implementation Phases](#4-implementation-phases)
    - Phase 1: Foundation — Hardware & Browser Intelligence
    - Phase 2: Performance Core — Loading & Delivery
    - Phase 3: Animation Engine — 60fps Guarantee
    - Phase 4: Browser Compatibility — Zero-Degradation Fallbacks
    - Phase 5: Adaptive Performance Runtime
    - Phase 6: Monitoring, Telemetry & Self-Healing
5. [File Map & Architecture](#5-file-map--architecture)
6. [Testing & Verification](#6-testing--verification)
7. [Rollout Order](#7-rollout-order)
8. [Risk Register](#8-risk-register)

---

## 1. Executive Summary

This strategy transforms the AMC luxury medical platform into a universally premium experience that **never** degrades visually, **never** drops frames, and **always** feels fast — regardless of the user's browser (Chrome, Firefox, Safari, Brave, Vivaldi, Opera GX, Edge, Arc, Samsung Internet) or hardware capability.

### Core Principles

| Principle                           | Description                                                                                           |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Premium Always**                  | Visual fidelity is non-negotiable — fallbacks must match the original design intent                   |
| **Detect, Don't Guess**             | Use real hardware signals (WebGL, GPU renderer, device memory, core count) to make informed decisions |
| **Degrade Computation, Not Design** | Reduce rendering complexity while preserving aesthetics (e.g., CSS glass instead of shader glass)     |
| **60fps or Adapt**                  | If we can't maintain 60fps, automatically reduce complexity until we can                              |
| **Measure Everything**              | Every optimization must have before/after metrics                                                     |

---

## 2. Current State Audit

### What Already Exists (Strengths)

| Module                     | File                                      | Status                                                                                |
| -------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------- |
| Browser detection          | `src/utils/browserDetection.ts`           | ✅ Comprehensive — Chrome, Firefox, Safari, Brave, Vivaldi, Opera, Edge, Arc, Samsung |
| WebGL capabilities         | `src/utils/webgl.ts`                      | ✅ Renderer string, max texture size, WebGL2 detection                                |
| Hardware capabilities hook | `src/hooks/useHardwareCapabilities.ts`    | ✅ Core count, DPR, refresh rate, device memory, WebGPU, tier classification          |
| Reduced motion hook        | `src/hooks/useReducedMotion.ts`           | ✅ prefers-reduced-motion + mobile/breakpoint detection                               |
| 3D adaptive quality        | `src/components/3d/adaptiveQuality.tsx`   | ✅ Tier profiles (high/mid/low), DPR scaling, performance monitor                     |
| Long task observer         | `src/lib/performance/longTaskObserver.ts` | ✅ Main thread blocking detection with flush intervals                                |
| Web Vitals monitoring      | `src/utils/performanceMonitoring.ts`      | ✅ FCP, LCP, FID, CLS, TTFB tracking with budgets                                     |
| Animation variants         | `src/constants/animations.ts`             | ✅ GPU-optimized transforms, mobile-aware duration multiplier                         |
| CSS feature detection      | `src/utils/browserDetection.ts`           | ✅ Backdrop filter, grid, flex gap, container queries, color-mix                      |
| Image format detection     | `src/utils/browserDetection.ts`           | ✅ WebP, AVIF support detection                                                       |
| Deferred sections          | `src/components/DeferredHomeSections.tsx` | ✅ Below-fold lazy loading                                                            |
| PremiumBackground adaptive | `src/components/3d/PremiumBackground.tsx` | ✅ Auto-quality, network pressure, frame timing, context recovery                     |
| Web Worker offloading      | `src/workers/photoGridRows.worker.ts`     | ✅ Photo grid calculations                                                            |

### Gaps to Address

| Gap                                                                       | Impact                                                                            | Priority |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------- |
| No unified `PerformanceOrchestrator` — detection modules are disconnected | Each component re-detects capabilities independently                              | P0       |
| No browser-specific GPU rendering quirk handling                          | Brave's shield, Opera GX limiters, Safari WebGL differences cause inconsistencies | P0       |
| No CSS-only glassmorphism fallback pipeline                               | Low-GPU devices get degraded visuals instead of equivalent CSS alternatives       | P0       |
| No real-time frame rate governor for 2D animations                        | Only 3D PremiumBackground adapts to framerate; Framer Motion animations don't     | P1       |
| No connection-aware asset delivery                                        | Images/fonts load the same size on 3G as on fiber                                 | P1       |
| No preload/prefetch strategy for critical assets                          | No `<link rel=preload>` for hero images, fonts, critical CSS chunks               | P1       |
| No animation batching system                                              | Multiple Framer Motion `IntersectionObserver`s compete for attention              | P2       |
| No per-browser visual regression testing                                  | No automated screenshot comparison across Brave, Vivaldi, Opera GX                | P2       |
| No Service Worker for offline shell caching                               | No offline experience for returning patients                                      | P3       |

---

## 3. Browser Compatibility Matrix

### Target Browsers & Known Quirks

| Browser              | Engine | Key Quirks                                                                                                                                         | Glassmorphism | WebGL                           | GPU Accel           | Custom Handling Needed                                           |
| -------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------- | ------------------- | ---------------------------------------------------------------- |
| **Chrome 120+**      | Blink  | Baseline reference                                                                                                                                 | ✅ Full       | ✅ Full                         | ✅ Full             | None (reference)                                                 |
| **Firefox 121+**     | Gecko  | `backdrop-filter` needs no prefix; color function differences; WebGL shader compilation slower                                                     | ✅ Full       | ✅ Full (slower shader compile) | ✅ Full             | Shader warm-up, `will-change` budget                             |
| **Safari 17+**       | WebKit | `-webkit-backdrop-filter` prefix required; `rgba()` with CSS vars requires specific format; WebGL context limits; aggressive `will-change` culling | ⚠️ Prefix     | ⚠️ Context limits               | ⚠️ Selective        | Safari color format, WebGL context pooling, `will-change` budget |
| **Brave**            | Blink  | Fingerprint randomization affects `canvas.getContext()` results; Shields block some WebGL debug extensions; `navigator.brave` API                  | ✅ Full       | ⚠️ Fingerprint noise            | ✅ Full             | Graceful WebGL info fallback, Shields-aware detection            |
| **Vivaldi**          | Blink  | Standard Chromium behavior; custom tab stacking may affect viewport; `Vivaldi/` in UA                                                              | ✅ Full       | ✅ Full                         | ✅ Full             | Minimal — standard Blink path                                    |
| **Opera GX**         | Blink  | **GX Corner CPU/RAM/Network limiters** can throttle rendering; `OPR/` in UA; Network limiter can simulate slow connections                         | ✅ Full       | ✅ Full                         | ⚠️ Can be throttled | Performance budget awareness, limiter detection                  |
| **Edge**             | Blink  | Standard Chromium; sleeping tabs can suspend timers; `Edg/` in UA                                                                                  | ✅ Full       | ✅ Full                         | ✅ Full             | Sleeping tab resume handler                                      |
| **Arc**              | Blink  | Standard Chromium; boost mode may affect resource allocation                                                                                       | ✅ Full       | ✅ Full                         | ✅ Full             | Minimal                                                          |
| **Samsung Internet** | Blink  | Mobile-first; night mode can alter colors; `SamsungBrowser/` in UA                                                                                 | ✅ Full       | ✅ Mobile                       | ⚠️ Mobile           | Night mode color preservation                                    |

### CSS Feature Support Map

| Feature                  | Chrome  | Firefox | Safari             | Brave | Vivaldi | Opera GX |
| ------------------------ | ------- | ------- | ------------------ | ----- | ------- | -------- |
| `backdrop-filter`        | ✅      | ✅      | ✅ (`-webkit-`)    | ✅    | ✅      | ✅       |
| `color-mix()`            | ✅      | ✅      | ✅ 16.2+           | ✅    | ✅      | ✅       |
| `oklch()`                | ✅      | ✅      | ✅ 15.4+           | ✅    | ✅      | ✅       |
| Container queries        | ✅      | ✅      | ✅ 16+             | ✅    | ✅      | ✅       |
| View Transitions         | ✅      | ❌      | ❌                 | ✅    | ✅      | ✅       |
| `@property` (Houdini)    | ✅      | ✅ 128+ | ✅ 15.4+           | ✅    | ✅      | ✅       |
| Scroll-driven animations | ✅ 115+ | ✅ 110+ | ❌                 | ✅    | ✅      | ✅       |
| `will-change`            | ✅      | ✅      | ⚠️ Aggressive cull | ✅    | ✅      | ✅       |

---

## 4. Implementation Phases

---

### Phase 1: Foundation — Hardware & Browser Intelligence

**Goal**: Unified capability detection that all components consume from a single source of truth.

**Duration**: Week 1
**Dependencies**: None (foundation layer)

#### 1.1 Unified Performance Context

**File**: `src/lib/performance/PerformanceContext.tsx`

Create a React Context + Provider that runs all detection once at mount and exposes results to the entire component tree. Eliminates redundant detection across components.

```
PerformanceProvider
├── Browser identification (from browserDetection.ts)
├── Hardware tier (from useHardwareCapabilities)
├── WebGL capabilities (from webgl.ts)
├── CSS feature support snapshot
├── Network quality (effectiveType, saveData, downlink)
├── Animation budget (computed from all signals)
└── Derived flags:
    ├── enableGlassmorphism: boolean
    ├── enableParallax: boolean
    ├── enable3D: boolean
    ├── enableSpringAnimations: boolean
    ├── imageQuality: 'high' | 'medium' | 'low'
    ├── maxConcurrentAnimations: number
    └── targetFps: 60 | 30
```

**Implementation details**:

- Wrap existing hooks (`useHardwareCapabilities`, `useReducedMotion`) into a single provider
- Add `navigator.connection` (Network Information API) detection with fallback
- Add Opera GX limiter detection: measure a Web Worker computation benchmark to detect CPU throttling
- Add Brave Shields detection: attempt `WEBGL_debug_renderer_info` extension — if blocked, flag as Brave Shields active and use conservative GPU tier
- Store results in a `useRef` to prevent re-renders; expose via `usePerformanceContext()` hook
- Initialize in `src/app/providers/index.tsx` as the outermost performance-aware provider

#### 1.2 Enhanced GPU Detection

**File**: `src/utils/gpuDetection.ts`

Extend `src/utils/webgl.ts` with deeper GPU analysis:

```typescript
interface GPUProfile {
    renderer: string; // "ANGLE (NVIDIA GeForce RTX 3080)"
    vendor: string; // "Google Inc. (NVIDIA)"
    tier: 'integrated' | 'discrete' | 'mobile' | 'unknown';
    estimatedVRAM: 'high' | 'medium' | 'low';
    maxTextureSize: number;
    maxRenderbufferSize: number;
    maxViewportDims: [number, number];
    fragmentShaderPrecision: 'highp' | 'mediump' | 'lowp';
    supportsFloatTextures: boolean;
    supportsInstancing: boolean;
    unmaskedRenderer: string | null; // null when blocked (Brave)
}
```

**GPU tier classification heuristics**:

- Parse `WEBGL_debug_renderer_info` unmasked renderer string
- Known discrete GPU patterns: `RTX`, `GTX`, `Radeon RX`, `Arc A`, `M1 Pro`, `M1 Max`, `M2`, `M3`
- Known integrated GPU patterns: `Intel HD`, `Intel UHD`, `Intel Iris`, `Mali`, `Adreno`, `Apple GPU`
- Fallback when renderer string is blocked (Brave): Use `maxTextureSize`, `maxRenderbufferSize`, fragment shader precision as proxy signals
- Estimate VRAM category: `maxTextureSize >= 16384` → high, `>= 8192` → medium, else → low

#### 1.3 Network-Aware Detection

**File**: `src/lib/performance/networkDetection.ts`

```typescript
interface NetworkProfile {
    effectiveType: '4g' | '3g' | '2g' | 'slow-2g' | 'unknown';
    downlinkMbps: number;
    rtt: number;
    saveData: boolean;
    isOffline: boolean;
    metered: boolean;
}
```

- Use `navigator.connection` (Chrome/Edge/Opera/Brave/Vivaldi) with full fallback for Firefox/Safari
- Fallback strategy: measure `performance.timing.responseEnd - performance.timing.requestStart` for first resource as RTT proxy
- Detect Opera GX Network Limiter: if measured throughput is dramatically lower than `effectiveType: 4g` suggests, flag as throttled
- React to `change` events on `navigator.connection` to update in real-time
- Expose `shouldPreloadHeavyAssets()`, `getImageQualityPreset()`, `getFontLoadingStrategy()`

---

### Phase 2: Performance Core — Loading & Delivery

**Goal**: Fastest possible perceived load with optimal asset delivery for every network condition.

**Duration**: Week 2
**Dependencies**: Phase 1 (network/hardware detection)

#### 2.1 Critical Asset Preloading

**File**: `src/app/[locale]/layout.tsx` (modifications) + `src/lib/performance/preloadStrategy.ts`

Implement intelligent `<link rel="preload">` injection:

| Asset Type           | Strategy                                         | Condition                                         |
| -------------------- | ------------------------------------------------ | ------------------------------------------------- |
| Hero image           | `preload` as `image` with `fetchpriority="high"` | Always (above-fold)                               |
| Primary font (WOFF2) | `preload` as `font` with `crossorigin`           | Always                                            |
| Logo SVG             | `preload` as `image`                             | Always                                            |
| Critical CSS chunk   | `preload` as `style`                             | Always                                            |
| 3D background shader | `prefetch` as `fetch`                            | `enable3D === true` only                          |
| Below-fold images    | `prefetch`                                       | `saveData === false` AND `effectiveType === '4g'` |

**Implementation**:

- Generate preload hints server-side in the locale layout's `<head>`
- Use `next/head` metadata API for type-safe link injection
- Condition 3D asset preloading on the hardware tier cookie (set on first visit, read on subsequent SSR)

#### 2.2 Advanced Code Splitting

**File**: `src/lib/performance/dynamicImports.ts`

Create a smart dynamic import wrapper that respects the performance context:

```typescript
function performanceAwareImport<T>(
    importFn: () => Promise<T>,
    options: {
        ssr?: boolean;
        priority?: 'critical' | 'high' | 'low' | 'idle';
        fallback?: React.ComponentType;
        minTier?: HardwareTier;
    }
): React.LazyExoticComponent<T>;
```

**Splitting strategy by component weight**:

| Component              | Bundle ~Size      | Load Strategy                                |
| ---------------------- | ----------------- | -------------------------------------------- |
| Hero + Header          | 15KB              | Inline (critical path)                       |
| GlassPanel             | 8KB               | Inline (used everywhere)                     |
| Services, Testimonials | 12KB each         | Eager dynamic import (viewport prefetch)     |
| 3D PremiumBackground   | 180KB+ (Three.js) | Lazy + idle callback + tier gate             |
| Admin dashboard        | 200KB+            | Route-level split, never in marketing bundle |
| Framer Motion          | 45KB              | Shared chunk (extracted by Next.js)          |
| Map/Rich embeds        | 100KB+            | IntersectionObserver trigger                 |

**New splitting rules**:

- Gate Three.js imports behind `enable3D` from PerformanceContext — if low tier, never load the 3D bundle at all
- Use `requestIdleCallback` (with 2000ms timeout fallback) for `priority: 'idle'` imports
- Implement route-level prefetching: when user hovers a nav link, start fetching that route's chunk

#### 2.3 Image Delivery Pipeline

**File**: `src/components/images/AdaptiveImage.tsx` (new wrapper around existing `ResponsiveImage`)

Enhanced image component that integrates with PerformanceContext:

| Signal                   | Effect                                                     |
| ------------------------ | ---------------------------------------------------------- |
| `saveData: true`         | Load at 50% resolution, skip AVIF attempt                  |
| `effectiveType: '2g'`    | Load placeholder only, full image on interaction           |
| `imageQuality: 'low'`    | Serve at 60% quality JPEG, skip WebP/AVIF                  |
| `imageQuality: 'medium'` | Serve WebP at 80% quality                                  |
| `imageQuality: 'high'`   | Serve AVIF → WebP → JPEG cascade at 90–95% quality         |
| DPR > 2                  | Cap at 2x resolution to save bandwidth without visual loss |

**Implementation**:

- Use `<picture>` element with `<source>` tags for format cascade
- Generate `srcset` with 3 breakpoints (640w, 1024w, 1920w)
- Integrate with existing `/api/optimize-image` endpoint
- Add blur-up placeholder via server-rendered inline base64 (10×10 pixel, CSS blur)
- Lazy load via `loading="lazy"` + IntersectionObserver for browsers that don't support native lazy

#### 2.4 Font Loading Optimization

**File**: `src/lib/performance/fontStrategy.ts`

```
Strategy by network condition:
├── Fast network (4g, >2Mbps): font-display: optional + preload WOFF2
├── Slow network (3g or below): font-display: swap + system font fallback stack
├── Save data: System fonts only, skip custom font load entirely
└── All: Generate size-adjusted fallback via CSS @font-face size-adjust
```

- Eliminate FOUT/FOIT by using `font-display: optional` on fast connections (font either loads in 100ms or uses fallback permanently — no flash)
- On slow connections, `font-display: swap` with carefully tuned `size-adjust`, `ascent-override`, `descent-override` for the system font to minimize CLS
- Provide 3 font weights only: 400, 500, 700 (subset to Latin + Polish characters)

---

### Phase 3: Animation Engine — 60fps Guarantee

**Goal**: Every animation runs at 60fps (or 120fps on high-refresh displays) with zero jank, across all browsers.

**Duration**: Week 3
**Dependencies**: Phase 1 (hardware tier), Phase 2 (code splitting)

#### 3.1 Animation Budget System

**File**: `src/lib/performance/animationBudget.ts`

Central animation governor that prevents too many simultaneous animations from overwhelming the GPU composite thread:

```typescript
interface AnimationBudget {
    maxConcurrent: number; // 8 (high), 5 (mid), 3 (low)
    maxGPULayers: number; // 20 (high), 12 (mid), 6 (low)
    allowTransformOrigin: boolean; // false on low (forces 0 0 0 origin)
    allowBoxShadowAnimation: boolean; // false on low-mid (expensive)
    allowFilterAnimation: boolean; // false on low (expensive)
    springStiffness: number; // Reduced on lower tiers
    maxParallaxElements: number; // 6 (high), 3 (mid), 0 (low)
}
```

**Rules**:

- Track all active animations via a registration system (`registerAnimation()` / `unregisterAnimation()`)
- When `maxConcurrent` is reached, queue new animations and play them when a slot opens
- For viewport-triggered animations: batch animations within the same scroll frame and stagger them 50ms apart to avoid paint storms
- Safari-specific: limit `will-change` layers to 6 (Safari aggressively composites and can exhaust GPU memory)

#### 3.2 CSS Hardware Acceleration Layer

**File**: `src/styles/gpu-acceleration.css` + Tailwind plugin

Create CSS utility classes that guarantee GPU-composited animations:

```css
/* Promote to own compositing layer without paint overhead */
.gpu-accelerated {
    will-change: transform;
    transform: translateZ(0);
    backface-visibility: hidden;
}

/* For opacity-only transitions (lightest GPU path) */
.gpu-opacity {
    will-change: opacity;
    contain: layout style paint;
}

/* For transform + opacity (standard animation path) */
.gpu-transform {
    will-change: transform, opacity;
    contain: layout style;
    transform: translate3d(0, 0, 0);
}

/* Isolate compositing layer to prevent repaint propagation */
.paint-containment {
    contain: paint;
    isolation: isolate;
}

/* Safari-safe variant (avoid will-change; use transform instead) */
.gpu-safari {
    -webkit-transform: translateZ(0);
    transform: translateZ(0);
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
}
```

**Tailwind integration**:

- Add `gpu`, `gpu-opacity`, `gpu-transform`, `gpu-safari` as utility classes in `tailwind.config.js`
- Add `contain-paint`, `contain-layout`, `contain-strict` utilities

#### 3.3 Framer Motion Optimization Layer

**File**: `src/lib/performance/motionConfig.ts`

Create a unified Framer Motion configuration that adapts to hardware tier:

```typescript
function getMotionConfig(tier: HardwareTier, browser: BrowserInfo) {
    return {
        // Transition defaults
        transition: {
            type: tier === 'low' ? 'tween' : 'spring',
            duration: tier === 'low' ? 0.2 : undefined,
            stiffness: tier === 'high' ? 300 : 200,
            damping: tier === 'high' ? 25 : 30, // more damping = fewer oscillations
        },

        // Safari needs simpler easing
        easingOverride: browser.isSafari ? 'easeOut' : undefined,

        // Viewport animation settings
        viewport: {
            once: true,
            margin: tier === 'high' ? '-100px' : '-50px',
            amount: 0.2,
        },

        // Reduce simultaneous props animated
        animateProps:
            tier === 'low'
                ? ['opacity'] // Only opacity on low tier
                : tier === 'mid'
                  ? ['opacity', 'y'] // Opacity + translateY on mid
                  : ['opacity', 'y', 'scale', 'rotateX'], // Full set on high
    };
}
```

**Key optimizations**:

- On low-tier devices: replace all spring animations with simple `tween` (CSS transition-like, single frame calculation)
- On mid-tier: use springs but with higher damping (fewer oscillation frames)
- Replace `layout` animations with `layoutId` where possible (less work for Framer Motion's layout projection)
- Avoid animating `width`, `height`, `top`, `left` — only `transform` and `opacity`
- Batch staggered children: use `staggerChildren` instead of individual delays

#### 3.4 requestAnimationFrame Optimization

**File**: `src/lib/performance/rafScheduler.ts`

Create a centralized rAF scheduler that prevents multiple independent rAF loops:

```typescript
class RAFScheduler {
    private callbacks: Map<string, FrameCallback>;
    private rafId: number | null;
    private lastTimestamp: number;
    private frameTimeHistory: number[]; // Rolling 30-frame window

    register(id: string, callback: FrameCallback, priority: 'high' | 'normal' | 'low'): void;
    unregister(id: string): void;

    // Frame time monitoring
    getAverageFPS(): number;
    isJanking(): boolean; // true if >10% of recent frames exceeded 16.67ms

    // Auto-throttle: if janking, skip low-priority callbacks every other frame
    private tick(timestamp: number): void;
}
```

**Optimizations**:

- Single `requestAnimationFrame` loop for all animation callbacks (header scroll, parallax, cursor effects)
- Priority-based execution: `high` runs every frame, `normal` every frame unless janking, `low` every other frame
- Frame budget detection: if a frame takes >12ms of JS, defer `low` priority to next frame
- Auto-pause when tab is hidden (`document.visibilityState === 'hidden'`)
- Auto-resume with smooth catch-up (don't replay missed frames)

#### 3.5 Scroll-Triggered Animation Orchestrator

**File**: `src/lib/performance/scrollAnimations.ts`

Replace individual `IntersectionObserver` instances with a single shared observer:

```typescript
class ScrollAnimationOrchestrator {
    private observer: IntersectionObserver;
    private elements: Map<Element, ScrollAnimationConfig>;
    private activeAnimations: Set<string>;
    private budget: AnimationBudget;

    observe(element: Element, config: ScrollAnimationConfig): void;
    unobserve(element: Element): void;

    // Batch animations entering viewport in same frame
    private handleIntersections(entries: IntersectionObserverEntry[]): void;
}
```

**Behavior**:

- Single `IntersectionObserver` with `rootMargin: '0px 0px -10% 0px'` (trigger slightly before element enters viewport)
- When multiple elements enter viewport simultaneously, stagger their animation start by 60ms each
- Respect `animationBudget.maxConcurrent` — queue excess animations
- On `prefers-reduced-motion`: instantly show all elements (no animation, just fade opacity 0→1 with 150ms transition)
- Use `once: true` for all marketing page animations (animate in, then stay)

---

### Phase 4: Browser Compatibility — Zero-Degradation Fallbacks

**Goal**: Every visual effect has a browser-specific fallback that **matches** the design intent. No browser sees a degraded version.

**Duration**: Week 4
**Dependencies**: Phase 1 (browser detection), Phase 3 (animation engine)

#### 4.1 Glassmorphism Compatibility Layer

**File**: `src/lib/glassmorphism/compatibility.ts`

Three rendering paths for the glassmorphism design system that are visually equivalent:

```
Path A: Full GPU (Chrome, Firefox, Brave, Vivaldi, Opera GX, Edge)
├── backdrop-filter: blur(20px) saturate(180%)
├── Multi-layer gradients with rgba
├── SVG noise texture filter
├── Box-shadow with spread for ambient glow
└── Will-change: transform for compositing

Path B: WebKit Optimized (Safari)
├── -webkit-backdrop-filter: blur(20px) saturate(180%)
├── Multi-layer gradients with Safari-safe rgba(var(--token-rgb), alpha)
├── CSS-only noise (repeating-conic-gradient micro-pattern)
├── Reduced box-shadow layers (Safari < 16 has shadow perf issues)
└── Transform: translateZ(0) instead of will-change

Path C: Pure CSS Fallback (no backdrop-filter, legacy, low GPU)
├── Semi-transparent background with frosted appearance via:
│   ├── background: linear-gradient with low-opacity white stops
│   ├── Pseudo-element ::before with inherited background + blur via filter
│   └── border: 1px solid rgba(255,255,255,0.2)
├── No backdrop-filter dependency
├── Noise via inline SVG data URI in background-image
└── Visually equivalent glass effect through layered gradients
```

**Implementation**:

- `GlassPanel` detects support via `supportsBackdropFilter()` at mount
- Render path selected once and cached in context
- All three paths produce visually indistinguishable results from 3 feet away — verified through screenshot comparison

#### 4.2 Animation Compatibility Layer

**File**: `src/lib/animations/compatibility.ts`

Browser-specific animation adjustments:

| Browser      | Adjustment                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Safari**   | Replace `will-change: transform, opacity` with only `will-change: transform` (Safari composites both together); use `-webkit-transform` for 3D transforms; avoid `filter` animations (expensive on Safari's GPU process) |
| **Firefox**  | Avoid `transform: rotate3d()` in scroll animations (causes sub-pixel rendering artifacts); use `rotateZ()` instead; add `image-rendering: optimizeSpeed` on animated images                                              |
| **Brave**    | Standard Blink path; detect Shields blocking canvas fingerprinting and fall back to CSS tier classification instead of WebGL-based                                                                                       |
| **Opera GX** | Detect CPU/RAM limiter state via performance benchmark; if throttled, pre-downgrade animation tier by one level                                                                                                          |
| **All**      | `@supports` queries in CSS for progressive enhancement; JS feature detection as failsafe                                                                                                                                 |

#### 4.3 3D Background Fallback Chain

**File**: `src/components/3d/BackgroundFallback.tsx`

Three-tier fallback for the 3D premium background:

```
Tier 1: Full 3D (Three.js WebGL)
  Condition: enable3D === true AND webglSupported === true
  Renders: PremiumBackground with adaptive quality

Tier 2: CSS Animated Background
  Condition: enable3D === false OR webglSupported === false, BUT CSS supports animation
  Renders: CSS-only premium background with:
  ├── 3 animated gradient layers using @keyframes
  ├── Organic movement via CSS translate + rotate transforms
  ├── Color palette matches Three.js version exactly
  ├── Blur layers for depth simulation
  └── Performance: ~2% CPU vs ~15% for WebGL version

Tier 3: Static Gradient Background
  Condition: prefers-reduced-motion OR extremely low hardware
  Renders: Static multi-stop gradient that captures the essence of the animated version
  ├── background: linear-gradient(135deg, ...)
  ├── Subtle noise texture overlay
  └── Zero CPU overhead
```

**Key**: All three tiers use the **same** color palette from theme tokens (`--beige-richest-hex`, `--dark-plum`, etc.) and are designed to be aesthetically cohesive so that no user ever sees an "inferior" version — just a different rendering path to the same visual destination.

#### 4.4 Safari-Specific Fixes

**File**: `src/styles/safari-fixes.css`

Collected Safari-specific adjustments:

```css
/* Safari rgba with CSS custom properties */
@supports (-webkit-backdrop-filter: blur(1px)) {
    .glass-panel {
        background: rgba(255, 255, 255, calc(var(--glass-opacity) * 1));
        -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
        backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
    }
}

/* Safari compositing layer budget management */
@media not all and (min-resolution: 0.001dpcm) {
    @supports (-webkit-appearance: none) {
        .will-change-auto {
            will-change: auto !important;
        }
    }
}
```

- Fix Safari's `rgba(var(--color-rgb), alpha)` calculation issue by using pre-computed values
- Limit `will-change` to maximum 6 elements simultaneously
- Use `contain: layout style` on scroll containers to prevent Safari's excessive repainting
- Fix Safari's `position: sticky` + `backdrop-filter` interaction bug

---

### Phase 5: Adaptive Performance Runtime

**Goal**: The app continuously monitors its own performance and automatically adjusts to maintain premium experience.

**Duration**: Week 5
**Dependencies**: Phases 1–4

#### 5.1 Real-Time Performance Governor

**File**: `src/lib/performance/performanceGovernor.ts`

Central runtime system that continuously evaluates performance and makes adjustments:

```typescript
class PerformanceGovernor {
    private currentLevel: QualityLevel; // 'premium' | 'balanced' | 'efficient'
    private fpsHistory: RingBuffer<number>; // Last 120 frames
    private longTaskCount: number;
    private memoryPressure: boolean;

    // Runs every 2 seconds
    evaluate(): void {
        const avgFps = this.fpsHistory.average();
        const p5Fps = this.fpsHistory.percentile(5); // Worst 5% of frames

        if (p5Fps < 30)
            this.downgrade(); // Critical: heavy jank
        else if (avgFps < 50)
            this.downgrade(); // Moderate: not hitting 60fps
        else if (avgFps > 58 && p5Fps > 45) this.upgrade(); // Stable: try upgrading
    }

    private downgrade(): void {
        /* reduce animation complexity, image quality, effects */
    }
    private upgrade(): void {
        /* restore toward premium if stable for 10s */
    }
}
```

**Quality levels**:

| Level         | Animations                      | Images            | Effects                                 | 3D Background               |
| ------------- | ------------------------------- | ----------------- | --------------------------------------- | --------------------------- |
| **Premium**   | Full springs, parallax, stagger | AVIF/WebP, 2x DPR | Full glassmorphism, shadows, glow       | Full Three.js               |
| **Balanced**  | Reduced springs, no parallax    | WebP, 1.5x DPR    | Standard glassmorphism, reduced shadows | Reduced Three.js (mid tier) |
| **Efficient** | Tween only, minimal stagger     | JPEG 80%, 1x DPR  | CSS-only glass, no box-shadow animation | CSS animated gradient       |

**Upgrade/downgrade rules**:

- Downgrade immediately on sustained jank (>2 seconds below 45fps)
- Upgrade only after 10 seconds of sustained good performance
- Never upgrade more than one level at a time
- Never downgrade more than one level per evaluation cycle
- Log all transitions to telemetry for analysis

#### 5.2 Memory Pressure Detection

**File**: `src/lib/performance/memoryMonitor.ts`

Monitor JavaScript heap usage and respond to memory pressure:

```typescript
function monitorMemory(options: {
    highWaterMark: number; // 80% of jsHeapSizeLimit
    criticalMark: number; // 90% of jsHeapSizeLimit
    onHighWater: () => void;
    onCritical: () => void;
    onRecovered: () => void;
}): Disposable;
```

**Actions on memory pressure**:

- **High water (80%)**: Dispose off-screen 3D geometries, clear image caches, reduce animation concurrent limit
- **Critical (90%)**: Switch to CSS-only rendering, dispose all WebGL contexts, clear all non-essential caches
- **Recovered (<70%)**: Gradually restore features

**Browser compatibility**:

- Chrome/Edge/Brave/Opera/Vivaldi: `performance.memory` API available
- Firefox/Safari: Fallback to monitoring GC pauses (sudden drops in `performance.now()` continuity) as proxy for memory pressure
- Device memory (`navigator.deviceMemory`): Use as initial budget for cache sizes

#### 5.3 Viewport-Aware Resource Management

**File**: `src/lib/performance/viewportManager.ts`

Only keep resources active that the user can see:

- **Below viewport**: Pause all Framer Motion animations, reduce 3D render to 1fps
- **Far below viewport (>200vh)**: Unload images (replace with placeholder), dispose animation listeners
- **Above viewport (scrolled past)**: Keep rendered (SSR content) but pause all client-side animations
- **Entering viewport**: Restore full animation budget, start IntersectionObserver-triggered animations

```typescript
class ViewportResourceManager {
    private zones: Map<Element, ViewportZone>;

    registerZone(
        element: Element,
        config: {
            onEnter: () => void;
            onExit: () => void;
            onFarAway: () => void;
            margin: string;
        }
    ): Disposable;
}
```

#### 5.4 Network-Adaptive Loading

**File**: `src/lib/performance/adaptiveLoader.ts`

Respond to real-time network changes:

| Network State             | Action                                                     |
| ------------------------- | ---------------------------------------------------------- |
| `4g` + `downlink > 5Mbps` | Full quality, prefetch next sections                       |
| `4g` + `downlink < 5Mbps` | Standard quality, lazy load everything below fold          |
| `3g`                      | Reduced quality images, skip font preload, no 3D prefetch  |
| `2g`                      | Placeholder images only, system fonts, disable 3D entirely |
| `saveData: true`          | Minimal loading — critical content only                    |
| Goes offline              | Show cached content, queue interactions, offline banner    |
| Reconnects                | Gradually load deferred content                            |

---

### Phase 6: Monitoring, Telemetry & Self-Healing

**Goal**: Continuous visibility into real user performance across all browsers with automated alerting.

**Duration**: Week 6
**Dependencies**: Phases 1–5

#### 6.1 Real User Monitoring (RUM) Enhancement

**File**: `src/lib/performance/rum.ts`

Extend existing `performanceMonitoring.ts` with browser-segmented telemetry:

```typescript
interface RUMEvent {
    // Existing
    vitals: CoreWebVitals;
    // New
    browser: string;
    browserVersion: string;
    hardwareTier: HardwareTier;
    gpuTier: 'discrete' | 'integrated' | 'mobile' | 'unknown';
    qualityLevel: QualityLevel;
    qualityTransitions: number; // How many up/downgrade events occurred
    animationDroppedFrames: number;
    longTaskMs: number;
    memoryPressureEvents: number;
    timeToInteractive: number;
    networkType: string;
}
```

- Send RUM beacon on page hide via `navigator.sendBeacon`
- Aggregate client-side (no PII) before sending
- Segment dashboards by browser for identifying browser-specific regressions

#### 6.2 Performance Budget CI Gate

**File**: `lighthouserc.json` (enhancement) + `.github/workflows/perf-budget.yml`

Automated Lighthouse CI with browser-specific thresholds:

```json
{
    "ci": {
        "collect": {
            "numberOfRuns": 3,
            "settings": {
                "chromeFlags": "--no-sandbox --headless"
            }
        },
        "assert": {
            "assertions": {
                "first-contentful-paint": ["error", { "maxNumericValue": 1800 }],
                "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
                "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
                "total-blocking-time": ["error", { "maxNumericValue": 200 }],
                "speed-index": ["error", { "maxNumericValue": 3400 }]
            }
        }
    }
}
```

Additionally:

- Add Playwright visual regression tests running in Chromium, Firefox, and WebKit
- Compare screenshots against golden files with < 0.1% pixel diff threshold
- Run on every PR to catch browser-specific visual regressions

#### 6.3 Self-Healing Mechanisms

**File**: `src/lib/performance/selfHealing.ts`

Automated recovery from runtime failures:

| Failure                 | Detection                               | Recovery                                                                   |
| ----------------------- | --------------------------------------- | -------------------------------------------------------------------------- |
| WebGL context lost      | `webglcontextlost` event                | Switch to CSS background, attempt context restoration after 5s             |
| Animation jank storm    | >3 seconds below 30fps                  | Emergency downgrade to `efficient` quality, pause non-essential animations |
| Memory critical         | Heap > 90% limit                        | Dispose all caches, switch to CSS-only mode, show lightweight UI           |
| Network degradation     | `effectiveType` drops below 3g          | Pause image loading, show placeholders, queue updates                      |
| Infinite animation loop | Single animation callback exceeds 100ms | Kill offending animation, log error, continue with remaining               |
| Font loading timeout    | > 3s without font loaded                | Apply fallback font permanently via `font-display: optional`               |

---

## 5. File Map & Architecture

### New Files

```
src/lib/performance/
├── PerformanceContext.tsx          # Phase 1.1 — Unified React context + provider
├── networkDetection.ts            # Phase 1.3 — Network quality detection
├── preloadStrategy.ts             # Phase 2.1 — Critical asset preloading
├── dynamicImports.ts              # Phase 2.2 — Performance-aware code splitting
├── fontStrategy.ts                # Phase 2.4 — Adaptive font loading
├── animationBudget.ts             # Phase 3.1 — Concurrent animation governor
├── motionConfig.ts                # Phase 3.3 — Tier-aware Framer Motion config
├── rafScheduler.ts                # Phase 3.4 — Centralized rAF loop
├── scrollAnimations.ts            # Phase 3.5 — Shared IntersectionObserver
├── performanceGovernor.ts         # Phase 5.1 — Real-time quality governor
├── memoryMonitor.ts               # Phase 5.2 — Heap/memory pressure tracking
├── viewportManager.ts             # Phase 5.3 — Viewport-aware resource management
├── adaptiveLoader.ts              # Phase 5.4 — Network-adaptive loading
├── rum.ts                         # Phase 6.1 — Enhanced RUM telemetry
├── selfHealing.ts                 # Phase 6.3 — Automated failure recovery
└── index.ts                       # Barrel export

src/utils/
├── gpuDetection.ts                # Phase 1.2 — Enhanced GPU profiling (extends webgl.ts)
└── (browserDetection.ts)          # EXISTS — extend with Opera GX limiter detection

src/lib/glassmorphism/
├── compatibility.ts               # Phase 4.1 — Three-path glassmorphism renderer
└── index.ts                       # Barrel export

src/lib/animations/
├── compatibility.ts               # Phase 4.2 — Browser-specific animation adjustments
└── index.ts                       # Barrel export

src/components/3d/
├── BackgroundFallback.tsx          # Phase 4.3 — CSS animated background fallback
└── (PremiumBackground.tsx)         # EXISTS — integrate with PerformanceGovernor
└── (adaptiveQuality.tsx)           # EXISTS — integrate with PerformanceContext

src/styles/
├── gpu-acceleration.css            # Phase 3.2 — GPU compositing utility classes
└── safari-fixes.css                # Phase 4.4 — Safari-specific fixes

src/components/images/
├── AdaptiveImage.tsx               # Phase 2.3 — Network-aware image component
└── (ResponsiveImage.tsx)           # EXISTS — AdaptiveImage wraps this
```

### Modified Files

| File                                      | Modification                                   |
| ----------------------------------------- | ---------------------------------------------- |
| `src/app/providers/index.tsx`             | Add `PerformanceProvider` as outermost wrapper |
| `src/app/[locale]/layout.tsx`             | Add dynamic preload hints in `<head>`          |
| `src/components/shared/GlassPanel.tsx`    | Integrate glassmorphism compatibility layer    |
| `src/components/3d/PremiumBackground.tsx` | Connect to PerformanceGovernor via context     |
| `src/constants/animations.ts`             | Consume motion config from PerformanceContext  |
| `tailwind.config.js`                      | Add GPU acceleration utility classes           |
| `lighthouserc.json`                       | Tighten performance budgets                    |
| `next.config.ts`                          | Add font subsetting, preload hints config      |

---

## 6. Testing & Verification

### Test Matrix

| Test Type            | Tool             | Browsers                                          | Frequency   |
| -------------------- | ---------------- | ------------------------------------------------- | ----------- |
| Unit tests           | Vitest           | N/A (logic only)                                  | Every PR    |
| Visual regression    | Playwright       | Chromium, Firefox, WebKit                         | Every PR    |
| Performance budget   | Lighthouse CI    | Chromium                                          | Every PR    |
| Cross-browser manual | Real browsers    | Chrome, Firefox, Safari, Brave, Vivaldi, Opera GX | Per release |
| RUM analysis         | Custom telemetry | All (real users)                                  | Continuous  |

### Key Test Scenarios

| Scenario                                        | Expected Behavior                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| Low-end device (4 cores, 4GB, integrated GPU)   | `balanced` quality, CSS glassmorphism, no 3D, 60fps                  |
| High-end desktop (16 cores, 32GB, discrete GPU) | `premium` quality, full 3D, springs, parallax, 60fps                 |
| Safari on MacBook Air                           | WebKit path, `-webkit-backdrop-filter`, limited `will-change`, 60fps |
| Brave with Shields aggressive                   | Graceful WebGL fallback, no canvas errors, full visual quality       |
| Opera GX with CPU limiter at 25%                | Auto-detect throttling, pre-downgrade to `efficient`, no jank        |
| 3G network connection                           | Reduced images, system fonts, no 3D prefetch, < 3s load              |
| Tab hidden for 5 minutes                        | All animations paused, minimal CPU, instant resume                   |
| WebGL context lost mid-session                  | Seamless switch to CSS background, no visible glitch                 |
| `prefers-reduced-motion: reduce`                | Instant content display, no animation, full visual design            |

### Playwright Visual Tests

```typescript
// tests/visual/cross-browser-glass.spec.ts
const browsers = ['chromium', 'firefox', 'webkit'];

for (const browserType of browsers) {
    test(`glassmorphism renders correctly on ${browserType}`, async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveScreenshot(`homepage-${browserType}.png`, {
            maxDiffPixelRatio: 0.001,
        });
    });
}
```

---

## 7. Rollout Order

Implementation strictly follows this order. Each phase must pass verification before proceeding.

```
Week 1: Phase 1 — Foundation
  ├── 1.1 PerformanceContext.tsx + PerformanceProvider
  ├── 1.2 gpuDetection.ts (extend webgl.ts)
  ├── 1.3 networkDetection.ts
  ├── Verification: Unit tests for all detectors
  └── Gate: npm run typecheck && npm run lint && npm run build

Week 2: Phase 2 — Loading & Delivery
  ├── 2.1 preloadStrategy.ts + layout.tsx integration
  ├── 2.2 dynamicImports.ts + code splitting audit
  ├── 2.3 AdaptiveImage.tsx
  ├── 2.4 fontStrategy.ts
  ├── Verification: Lighthouse CI run, LCP < 2.5s, CLS < 0.1
  └── Gate: npm run typecheck && npm run lint && npm run build

Week 3: Phase 3 — Animation Engine
  ├── 3.1 animationBudget.ts
  ├── 3.2 gpu-acceleration.css + Tailwind plugin
  ├── 3.3 motionConfig.ts
  ├── 3.4 rafScheduler.ts
  ├── 3.5 scrollAnimations.ts
  ├── Verification: Manual 60fps check (DevTools Performance tab)
  └── Gate: npm run typecheck && npm run lint && npm run build

Week 4: Phase 4 — Browser Compatibility
  ├── 4.1 glassmorphism/compatibility.ts
  ├── 4.2 animations/compatibility.ts
  ├── 4.3 BackgroundFallback.tsx
  ├── 4.4 safari-fixes.css
  ├── Verification: Playwright visual regression across Chromium/Firefox/WebKit
  └── Gate: npm run typecheck && npm run lint && npm run build

Week 5: Phase 5 — Adaptive Runtime
  ├── 5.1 performanceGovernor.ts
  ├── 5.2 memoryMonitor.ts
  ├── 5.3 viewportManager.ts
  ├── 5.4 adaptiveLoader.ts
  ├── Verification: Simulated throttling tests, quality transitions verified
  └── Gate: npm run typecheck && npm run lint && npm run build

Week 6: Phase 6 — Monitoring & Self-Healing
  ├── 6.1 rum.ts enhancement
  ├── 6.2 Lighthouse CI + Playwright visual regression in CI
  ├── 6.3 selfHealing.ts
  ├── Verification: End-to-end test of failure scenarios
  └── Gate: Full test suite + manual cross-browser verification
```

---

## 8. Risk Register

| Risk                                                      | Probability | Impact                                      | Mitigation                                                                                      |
| --------------------------------------------------------- | ----------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Three.js bundle size bloat from fallback paths            | Medium      | High (LCP regression)                       | Tree-shake aggressively; CSS fallback loads zero Three.js code                                  |
| Safari `will-change` layer explosion                      | High        | Medium (GPU memory crash on older MacBooks) | Hard limit of 6 `will-change` elements; cleanup on exit viewport                                |
| Brave Shields breaks detection entirely                   | Low         | Medium (wrong tier selected)                | Conservative default: if detection fails, assume `mid` tier                                     |
| Opera GX CPU limiter causes false low-tier classification | Medium      | Low (unnecessarily reduced quality)         | Benchmark runs 3 times, take median; decay back toward detected hardware tier over 30s          |
| Performance Governor oscillates (upgrade/downgrade loop)  | Medium      | Medium (visual flickering)                  | Hysteresis: require 10s stability before upgrade; debounce downgrades to 2s minimum intervals   |
| Firefox shader compilation stall on first 3D load         | Medium      | Medium (blank frame flash)                  | Pre-compile shaders during idle time; show CSS background as placeholder until first frame      |
| Memory leak from animation registration not cleaning up   | Low         | High (tab crash)                            | WeakRef for element references; mandatory `Disposable` return from all registration functions   |
| Network detection inaccurate on VPN/corporate proxy       | Medium      | Low (suboptimal image quality)              | Self-correct based on actual load times; upgrade image quality if images consistently load fast |

---

## Appendix A: Browser-Specific Testing Checklist

### For Each Browser (Chrome, Firefox, Safari, Brave, Vivaldi, Opera GX)

- [ ] Homepage loads in < 2 seconds
- [ ] Glassmorphism panels render identically (screenshot compare)
- [ ] Hero section animation is smooth (60fps in DevTools)
- [ ] Scroll-triggered animations fire correctly
- [ ] 3D background renders (or CSS fallback activates gracefully)
- [ ] No console errors or warnings
- [ ] Fonts render without FOUT/FOIT flash
- [ ] Images load progressively with blur-up placeholder
- [ ] Reduced motion: all animations disabled, content visible immediately
- [ ] Tab hidden → tab restored: animations resume smoothly
- [ ] Memory stays below 200MB after 5 minutes of browsing
- [ ] No layout shift during page load (CLS < 0.1)

### Brave-Specific

- [ ] Standard Shields: all features work
- [ ] Aggressive Shields: WebGL detection degrades gracefully, no canvas errors
- [ ] Fingerprint randomization: hardware tier still classifies correctly

### Opera GX-Specific

- [ ] No CPU limiter: full premium experience
- [ ] CPU limiter at 50%: `balanced` quality, no jank
- [ ] CPU limiter at 25%: `efficient` quality, still smooth
- [ ] Network limiter at 1Mbps: reduced images, system fonts

### Safari-Specific

- [ ] `-webkit-backdrop-filter` renders correctly
- [ ] Color variables in `rgba()` compute correctly
- [ ] No `will-change` layer explosion (check GPU process memory)
- [ ] `position: sticky` header works with blur

---

## Appendix B: Performance Budget Reference

| Metric         | Target  | Good    | Needs Improvement | Poor     |
| -------------- | ------- | ------- | ----------------- | -------- |
| FCP            | < 1.5s  | < 1.8s  | < 3.0s            | ≥ 3.0s   |
| LCP            | < 2.0s  | < 2.5s  | < 4.0s            | ≥ 4.0s   |
| FID            | < 50ms  | < 100ms | < 300ms           | ≥ 300ms  |
| CLS            | < 0.05  | < 0.1   | < 0.25            | ≥ 0.25   |
| TTFB           | < 400ms | < 600ms | < 1500ms          | ≥ 1500ms |
| TBT            | < 150ms | < 200ms | < 600ms           | ≥ 600ms  |
| INP            | < 100ms | < 200ms | < 500ms           | ≥ 500ms  |
| Bundle (main)  | < 150KB | < 200KB | < 350KB           | ≥ 350KB  |
| Bundle (total) | < 400KB | < 500KB | < 800KB           | ≥ 800KB  |
| Frame rate     | 60fps   | ≥ 55fps | ≥ 45fps           | < 45fps  |
| Memory         | < 150MB | < 200MB | < 400MB           | ≥ 400MB  |

---

_This document is the single source of truth for all browser performance and compatibility work on the AMC platform. Update it as implementations are completed and new browser versions introduce changes._
