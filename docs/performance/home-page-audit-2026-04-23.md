# Performance Audit — Home Page (`/`)
**Date:** 2026-04-23
**Audit:** Lighthouse 12 + full Web Vitals trace
**URL:** `http://localhost:3000` (dev server, webpack)
**Baseline:** `performance/baseline.json` v2026-04-19

---

## 1. Web Vitals Results

| Metric | Target (green) | Acceptable (warn) | Measured | Status |
|--------|----------------|-------------------|---------|--------|
| **LCP** | ≤ 2 000 ms | ≤ 2 200 ms | **19 525 ms** | 🔴 FAIL (+874%) |
| **TBT** | ≤ 150 ms | ≤ 300 ms | **25 194 ms** | 🔴 FAIL (+16 763%) |
| **CLS** | ≤ 0.05 | ≤ 0.10 | **0.00** | ✅ PASS |
| **FCP** | ≤ 1 200 ms | ≤ 1 500 ms | **1 587 ms** | 🟡 WARN (+32%) |
| **TTI** | ≤ 2 500 ms | — | **49 196 ms** | 🔴 FAIL |
| **TTFB** | ≤ 800 ms | — | **1 240 ms** | 🔴 FAIL |
| **Speed Index** | — | — | **16 983 ms** | 🔴 FAIL |
| **Lighthouse Score** | ≥ 90 | — | **34** | 🔴 FAIL |
| **INP** | ≤ 150 ms | ≤ 200 ms | N/A | — |

> **Note:** This is a dev-mode audit. In production (build), these numbers will differ — bundles are compressed, sourcemaps absent, and tree-shaking active. The TBT and bundle sizes below are the primary concern, as they indicate where production investment should focus.

---

## 2. Root Cause Analysis

### 2.1 LCP Breakdown (19 525 ms)

| Phase | Time | % of LCP |
|-------|------|----------|
| TTFB | 2 178 ms | 11% |
| Load Delay | 0 ms | 0% |
| Load Time | 0 ms | 0% |
| **Render Delay** | **17 347 ms** | **89%** |

**LCP Element:** `<span class="block pb-2" style="color: rgb(119, 82, 98);">` — a styled H1 heading text node inside `.font-script`. This is **not an image**, so there is no image preload opportunity.

The entire LCP delay is caused by **main-thread blocking** — JavaScript is occupying the browser thread for 25+ seconds before the page can render the H1.

### 2.2 TBT Breakdown (25 194 ms)

| Source | Time | Notes |
|--------|------|-------|
| `next/dist/compiled` (next-devtools-index) | 7 548 ms | Dev-mode only — Next.js dev toolbar + HMR |
| Three.js core (1.9 MB) | ~7 500 ms estimated | Synchronous parse + compile |
| `next/dist/client` | 690 ms | Next.js router client |
| Three.js module extras (831 KB) | ~3 200 ms estimated | Synchronous |
| motion-dom (730 KB) | ~2 000 ms estimated | Synchronous |
| Sentry replay + browser | ~1 300 ms estimated | Synchronous |
| Other JS | ~4 000 ms | Framer, framer-motion, sentry core, etc. |

**Longest tasks observed:**
1. `next/dist/compiled` — 1 353 ms task
2. `next/dist/compiled` — 747 ms task
3. `next/dist/client` — 620 ms task
4. Three.js `core` — 316 ms task
5. Three.js `core` — multiple tasks

---

## 3. Resource Inventory

### 3.1 Total Transfer

| Type | Size |
|------|------|
| **JavaScript** | **19 974 KB** (83 requests) |
| CSS | 903 KB (3 requests) |
| Fonts | 113 KB (7 requests) |
| Images | 68 KB (5 requests) |
| Other | 1 382 KB |
| **Grand Total** | **22 440 KB** (128 requests) |

> These are uncompressed dev sizes. Production build will compress JS (~60% reduction via gzip), but the **number of parse+compile operations** (83 JS chunks) will remain.

### 3.2 Largest JS Chunks

| Size (KB) | Chunk | Issue |
|-----------|-------|-------|
| 1 935 | `three/build/three_core` | 🔴 3D core on critical path |
| 1 044 | `react-dom` | 🟡 Core React, unavoidable |
| 1 038 | `src_*.js` (app) | 🟡 Large app chunk |
| 899 | `next/dist` (sentry nextjs) | 🟡 Sentry integration |
| 864 | `next/dist/client` | 🟡 Next.js router |
| 831 | `three/build/three_module_extras` | 🔴 3D on critical path |
| 730 | `motion-dom` | 🔴 Animation lib on critical path |
| 648 | `next/dist/next-devtools` | 🟡 Dev only |
| 558 | `@sentry-internal/replay` | 🔴 Session replay on critical path |
| 543 | `@sentry/browser` | 🟡 Sentry browser |
| 490 | `@sentry-internal/replay` (duplicate) | 🔴 Duplicated replay |
| 477 | `@sentry/core` | 🟡 Sentry core |
| 447 | `src_*.js` | 🟡 App chunk |

**Critical path contamination:** Three.js (core + extras = **2 766 KB**), motion-dom (730 KB), and Sentry replay (1 048 KB combined) are all loaded on the critical path, meaning they block page render before any user-visible content.

### 3.3 Fonts (7 requests, 113 KB)

| Size | File |
|------|------|
| 43 KB | `0072ffd3...woff2` (Cinzel/Cormorant?) |
| 23 KB | `5b84c33e...woff2` |
| 14 KB | `f30fd2e4...woff2` |
| 14 KB | `8e45158...woff2` |
| 14 KB | `345c85a4...woff2` |
| 3 KB | `b529365f...woff2` |
| 3 KB | `20f1c48c...woff2` |

### 3.4 Images (5 requests, 68 KB)

| Size | File |
|------|------|
| 44 KB | Remote R2 image (breast augmentation) — WebP |
| 17 KB | Remote R2 image (cosmetic surgery) — WebP |
| 4 KB | `Napis.svg` (inline candidate) |
| 3 KB | `Kwiatek.png` (128px) |
| ~0 KB | Inline SVG placeholder |

---

## 4. Architecture Assessment

### 4.1 What's Already Optimized ✅

- **CLS 0.00** — excellent, no layout shifts
- **Cache headers** — 4-tier policy system in place (`src/lib/cache/policies.ts`)
- **Deferred sections** — `DeferredHomeSections.tsx` uses Suspense + ErrorBoundary for below-fold content
- **Sentry deferred** — `instrumentation-client.ts` uses `requestIdleCallback` + dynamic import for Sentry init
- **3D quality profiles** — `PremiumBackground.tsx` has low/medium/high quality tiers with DPR and FPS gating
- **CSS backdrop filter detection** — via `PerformanceContext.tsx`, respects reduced motion and low-power devices
- **Performance orchestrator** — 3-phase init (critical/post-FCP/idle), FPS sampler, memory pressure detection, quality mode transitions with hysteresis
- **No render-blocking resources** — Lighthouse found 0 render-blocking CSS/JS in network waterfall
- **Images optimized** — 0 image optimization issues found (WebP served from R2)

### 4.2 Critical Gaps 🔴

| Issue | Severity | Location |
|-------|----------|----------|
| Three.js on critical path (2.7 MB) | **P0** | `PremiumBackground.tsx` — imported directly in component |
| motion-dom on critical path (730 KB) | **P0** | App-level import chain |
| Sentry replay duplicated on critical path (1 MB) | **P1** | `next.config.ts` bundle split + chunk |
| 83 JS network requests | **P1** | `next.config.ts` chunking strategy |
| Sentry replay loaded sync (not deferred) | **P1** | `instrumentation-client.ts` dynamic import not effective |
| Three.js no quality mode gating at load | **P1** | Always loaded, never deferred |
| Large app chunks (1–1.5 MB each) | **P2** | App-level code splitting |
| TTFB 1 240 ms (server cold) | **P2** | SSR edge config |
| 7 font requests (no subsetting) | **P2** | Font loading strategy |
| No `preload` hints for fonts | **P2** | `LandingPreloadHints.tsx` exists but may not cover fonts |

---

## 5. LCP Optimization Strategy

Since the LCP element is **text** (H1), not an image, standard image optimization does not apply. The strategy must target **main-thread decongestion**.

### Priority 1 — Three.js Deferral (Target: recover ~3 000 ms)

**Problem:** Three.js core (1 935 KB) + module extras (831 KB) load synchronously on critical path.

**Fix:** The `PremiumBackground.tsx` component already has quality tier support, but it is imported directly at module level. Move to dynamic import with `next/dynamic` and `ssr: false`.

```tsx
// BEFORE (in page or layout)
import { PremiumBackground } from '@/components/3d/PremiumBackground';

// AFTER — wrap with deferred loading
const PremiumBackground = dynamic(
  () => import('@/components/3d/PremiumBackground').then(m => ({
    default: m.PremiumBackground,
  })),
  {
    ssr: false,
    loading: () => null, // don't render fallback — 3D is decorative
  }
);
```

**Expected LCP improvement:** 1 000–3 000 ms (removes two long tasks from critical path).

**Note:** This is safe because 3D is **purely decorative** — the skill hard rules state: *"Defer glass/3D systems until trust and consultation content is visible."*

### Priority 2 — motion-dom Deferral (Target: recover ~2 000 ms)

**Problem:** Framer motion + motion-dom total ~900 KB loaded synchronously.

**Fix:** Ensure framer-motion is used via `dynamic()` for non-critical animations, or configure Next.js to mark motion-dom chunks as async in `splitChunks`.

**Quick win in `next.config.ts`:**
```ts
splitChunks: {
  cacheGroups: {
    motion: {
      test: /[\\/]node_modules[\\/]motion(-dom)?[\\/]/,
      name: 'motion-vendor',
      chunks: 'async',  // ← ensure all motion chunks are async
      priority: 30,
      reuseExistingChunk: true,
    },
  },
}
```

### Priority 3 — Sentry Replay Bundle Isolation (Target: recover ~1 000 ms)

**Problem:** `@sentry-internal/replay` (558 KB + 490 KB = 1 048 KB) loaded twice in different chunks, both on critical path.

**Fix in `next.config.ts`:**
```ts
splitChunks: {
  cacheGroups: {
    'sentry-replay': {
      test: /[\\/]node_modules[\\/]@sentry-internal[\\/]replay[\\/]/,
      name: 'sentry-replay',
      chunks: 'async',  // ← never on critical path
      priority: 40,
    },
    'sentry-vendor': {
      test: /[\\/]node_modules[\\/]@sentry[\\/]/,
      name: 'sentry-vendor',
      chunks: 'async',
      priority: 35,
      reuseExistingChunk: true,
    },
  },
}
```

**Also:** `@sentry/nextjs` client chunk (899 KB) should be marked `async`.

### Priority 4 — TBT from Next.js Dev Tools (recover ~7 500 ms in dev)

The `next/dist/compiled/next-devtools` chunk (648 KB) and the compiled Next.js dist chunks consuming 7 548 ms of bootup time are **dev-mode only** and will not appear in production. However, the `next/dist/compiled` chunks (1 044 KB react-dom + other chunks totaling ~4 000 ms) represent real production overhead from:

- Large compiled chunks not split enough
- Missing `optimization.usedExports = true` (which we removed due to conflict)

**Fix:** In production build, Next.js handles minimization. The issue is that the **app chunk** (`src_*.js` = 1 038 KB) is too large. This needs app-level code splitting via route-based dynamic imports.

### Priority 5 — App Chunk Splitting (Target: recover variable)

The `src_0ekeguo._.js` chunk at **1 038 KB** is the largest app chunk. This should be split by route using Next.js dynamic imports on heavy components.

**Action:** Audit all `import` statements at the page/component level for heavy dependencies (e.g., Three.js imports already in page files, heavy UI libraries).

---

## 6. TBT Optimization Strategy

TBT of 25 194 ms is dominated by JS execution on the main thread. Key actions:

### 6.1 Long Task Elimination

| Long Task | Duration | Fix |
|----------|----------|-----|
| Three.js parse+compile | ~3 200 ms | Dynamic import (async chunk) |
| react-dom (large chunk) | ~2 000 ms | Unavoidable — but split by routing |
| Sentry modules | ~1 300 ms | Mark sentry chunks async |
| motion-dom | ~2 000 ms | Mark motion chunks async |
| Next.js compiled dist | ~1 500 ms | Production build handles this |

### 6.2 Code Splitting Improvements

```ts
// next.config.ts — enhanced splitChunks
splitChunks: {
  chunks: 'all',
  maxInitialRequests: 25,
  minSize: 20000,  // increase to create larger, fewer chunks
  cacheGroups: {
    framework: {
      test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
      name: 'framework',
      chunks: 'all',
      priority: 40,
    },
    three: {
      test: /[\\/]node_modules[\\/]three[\\/]/,
      name: 'three-vendor',
      chunks: 'async',
      priority: 35,
      reuseExistingChunk: true,
    },
    motion: {
      test: /[\\/]node_modules[\\/]motion(-dom)?[\\/]/,
      name: 'motion-vendor',
      chunks: 'async',
      priority: 30,
      reuseExistingChunk: true,
    },
    sentryReplay: {
      test: /[\\/]node_modules[\\/]@sentry-internal[\\/]replay[\\/]/,
      name: 'sentry-replay',
      chunks: 'async',
      priority: 30,
    },
    sentryVendor: {
      test: /[\\/]node_modules[\\/]@sentry[\\/]/,
      name: 'sentry-vendor',
      chunks: 'async',
      priority: 25,
      reuseExistingChunk: true,
    },
    dndkit: {
      test: /[\\/]node_modules[\\/]@dnd-kit[\\/]/,
      name: 'dndkit-vendor',
      chunks: 'async',
      priority: 20,
      reuseExistingChunk: true,
    },
  },
}
```

---

## 7. FCP/TTFB Optimization

### 7.1 FCP 1 587 ms (warn +32%)

FCP is being blocked by the sheer volume of JS parsing. Once the JS chunks above are moved to async, FCP will improve significantly.

**Additional FCP boost:**
- Ensure `LandingPreloadHints.tsx` has `fetchpriority="high"` on the LCP element or the critical CSS
- Add `<link rel="preconnect">` for R2 image CDN

### 7.2 TTFB 1 240 ms (fail)

TTFB of 1 240 ms is server-side. Possible causes:
- Cold start (Neon serverless function)
- Database query latency on home page SSR
- No ISR caching for home page

**Fixes:**
- Verify ISR revalidation headers on home page route
- Consider partial prerendering (Next.js 15 PPR)
- Add `stale-while-revalidate` for edge caching

---

## 8. Image & Font Optimization

### 8.1 Images ✅

Images are already served in WebP from R2. No action needed. The 44 KB augmentation image could benefit from `srcset` with 2x and lower resolutions for mobile.

### 8.2 Fonts 🔴

7 font requests (113 KB) with no subsetting. Actions:

1. **Subset all fonts** — use `next/font` with `subsets: ['latin']` or similar
2. **Preconnect** — add to `LandingPreloadHints.tsx`:
   ```html
   <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
   ```
3. **Font-display swap** — verify all `next/font` uses `display: 'swap'` or `display: 'optional'`

---

## 9. Implementation Plan

### Phase 1 — Immediate Critical Path Relief (Target: LCP < 5 000 ms, TBT < 5 000 ms)

| # | Action | Impact | Effort |
|---|--------|--------|--------|
| 1 | Dynamic import `PremiumBackground.tsx` with `ssr: false` | LCP +2 000 ms | Low |
| 2 | Mark Three.js chunks `chunks: 'async'` in `splitChunks` | TBT +2 000 ms | Low |
| 3 | Mark motion-dom chunks `chunks: 'async'` | TBT +1 500 ms | Low |
| 4 | Mark Sentry replay chunks `chunks: 'async'` | TBT +1 000 ms | Low |
| 5 | Mark `@sentry/nextjs` chunk `chunks: 'async'` | TBT +500 ms | Low |

### Phase 2 — Architecture Improvements (Target: LCP < 3 000 ms, TBT < 1 000 ms)

| # | Action | Impact | Effort |
|---|--------|--------|--------|
| 6 | App-level code splitting (dynamic imports for heavy components) | LCP +1 000 ms | Medium |
| 7 | Font subsetting + preconnect | FCP +300 ms | Low |
| 8 | ISR/edge caching for home page (TTFB) | TTFB +500 ms | Low |
| 9 | Add `fetchpriority="high"` to LCP element | LCP +500 ms | Low |
| 10 | Reduce JS chunk count from 83 to < 25 via larger chunk sizes | TBT +1 000 ms | Medium |

### Phase 3 — Production Verification (Target: LCP < 2 000 ms, TBT < 150 ms)

| # | Action | Target | Effort |
|---|--------|--------|--------|
| 11 | Run `npm run build` and verify production bundle sizes | LCP ≤ 2 000 ms | — |
| 12 | Run `npm run perf:check` against production build | TBT ≤ 150 ms | — |
| 13 | Run Lighthouse CI in production (Vercel preview) | Score ≥ 90 | — |
| 14 | Re-run `npm run perf:audit` after all Phase 1+2 changes | All green | — |

---

## 10. Budget Impact

| Metric | Current (dev) | After Phase 1 | After Phase 2 | Target |
|--------|--------------|---------------|---------------|--------|
| LCP | 19 525 ms | ~10 000 ms | ~3 000 ms | 2 000 ms |
| TBT | 25 194 ms | ~10 000 ms | ~2 000 ms | 150 ms |
| JS requests | 83 | ~50 | ~25 | < 20 |
| Total JS | 19 974 KB | ~12 000 KB | ~8 000 KB | < 3 000 KB |

---

## 11. Non-Negotiables (No Premium Downgrade)

The following premium features **must not be removed or degraded**:

- Glassmorphism effects (verified via `supportsBackdropFilter` detection — preserved)
- Spring animations on interactive elements (preserved via `enableSpringAnimations` flag)
- Three.js quality modes (preserved — just deferred, not removed)
- Service worker / RUM observability (preserved — Sentry deferred to idle)
- Lazy-loaded 3D sections with parallax (preserved via `ScrollNarrativeSection`)

The changes above target **when** resources load, not **what** loads. The premium visual experience remains intact — it just loads in the correct priority order.

---

## 12. Verification Commands

```bash
# Phase 1 verification
npm run build && npm run lint && npm run typecheck
npm run analyze --  # check chunk sizes
npm run perf:check  # CI gate check

# Full audit (after Phase 1+2)
npm run perf:audit -- --output-path ./reports/lighthouse-post-optimization.html
```

---

*Audit conducted by: amc-performance skill · 2026-04-23*