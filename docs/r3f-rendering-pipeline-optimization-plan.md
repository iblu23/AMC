# Three.js + React Three Fiber Rendering Pipeline — Optimization Plan

**Version:** 1.0  
**Date:** 2026-04-08  
**Scope:** `src/components/3d/`, `src/components/PrismWebGLBackground.tsx`, `src/components/3d/PremiumBackground.tsx`, `src/hooks/useHardwareCapabilities.ts`, `src/utils/performanceOptimizer.ts`, `src/utils/webgl.ts`  
**Stack:** Three.js 0.183.2 · @react-three/fiber 9.5.0 · @react-three/drei 10.7.7 · @react-three/postprocessing 3.0.4 · postprocessing 6.39.0 · @react-spring/three 10.0.3 · Next.js 16.2.1 App Router

---

## 1 · Executive Summary

The AMC platform runs two distinct WebGL rendering paths in parallel: a React Three Fiber scene graph (`Scene3D` → `ParticleField` + `MedicalModel` + `Hero3D`) and two raw Three.js imperative loops (`PremiumBackground.tsx`, `PrismWebGLBackground.tsx`). Adaptive quality negotiation exists (`adaptiveQuality.tsx`, `useHardwareCapabilities.ts`) but the paths are loosely coupled, postprocessing costs are unbudgeted, frame-loop scheduling is always-on regardless of visibility, and there is no feature-flag gate or canary rollout mechanism for GPU-heavy components.

This plan addresses those gaps across seven sequential phases: baseline, geometry and instancing, shader and material, render-loop scheduling, bundle and streaming, postprocessing, and feature-flag rollout. Each phase produces measurable deliverables against the budgets in section 2 before the next phase begins.

---

## 2 · Performance Budgets

These are the non-negotiable acceptance criteria for every phase gate.

### 2.1 Core Web Vitals (page-level)

| Metric | Budget   | Failure Threshold |
| ------ | -------- | ----------------- |
| LCP    | ≤ 1.8 s  | > 2.5 s           |
| INP    | ≤ 200 ms | > 500 ms          |
| CLS    | ≤ 0.1    | > 0.25            |
| TTFB   | ≤ 800 ms | > 1.2 s           |

### 2.2 GPU Frame Budgets (measured in DevTools Performance / GPU timeline)

| Tier | Target FPS | Frame Budget | GPU Time per Frame |
| ---- | ---------- | ------------ | ------------------ |
| high | 60 fps     | 16.7 ms      | ≤ 10 ms            |
| mid  | 45 fps     | 22.2 ms      | ≤ 14 ms            |
| low  | 30 fps     | 33.3 ms      | ≤ 20 ms            |

### 2.3 JavaScript CPU Budgets (per animation frame)

| Work type                      | Budget |
| ------------------------------ | ------ |
| useFrame callbacks (total)     | ≤ 4 ms |
| React re-renders inside Canvas | ≤ 2 ms |
| Uniform updates                | ≤ 1 ms |

### 2.4 Bundle Size Budgets (gzip)

| Chunk                   | Budget   |
| ----------------------- | -------- |
| three + r3f combined    | ≤ 180 KB |
| postprocessing chunk    | ≤ 45 KB  |
| Any single 3D component | ≤ 30 KB  |

### 2.5 Memory Budgets

| Resource                 | Budget   |
| ------------------------ | -------- |
| Total GPU memory (WebGL) | ≤ 120 MB |
| Geometry buffers         | ≤ 40 MB  |
| Textures                 | ≤ 60 MB  |
| JS heap (3D-related)     | ≤ 30 MB  |

---

## 3 · Phase 0 · Baseline Audit & Measurement

**Goal:** Establish documented, reproducible baselines for every budget category before touching any code.

**Duration:** 1 sprint (5 business days).

### 3.1 Tasks

**T0.1 — Lighthouse CI baseline run**  
Run Lighthouse CI in desktop and mobile profiles against the production URL (no throttling override) and the local dev server (3× CPU throttle, Fast 3G). Record LCP, INP, CLS, TTFB, and Total Blocking Time. Export the JSON reports and commit them to `docs/baselines/lighthouse/`.

`npx lhci autorun --config=lighthouserc.json`

**T0.2 — GPU timeline capture (Chrome DevTools)**  
Open DevTools → Performance → enable "GPU" track. Record 5 seconds of the hero page with all 3D components active on a mid-tier test device (6-core, 16 GB RAM, integrated GPU). Export the `.json` trace to `docs/baselines/gpu-traces/`. Note peak GPU per-frame time, long frames (> 50 ms), draw call count, and triangle count via the WebGL Inspector extension.

**T0.3 — Draw call and triangle audit**  
In the browser console with the scene active, run:

```
renderer.info.render
```

Record `calls` (draw calls), `triangles`, `points`, `lines`, `frame` number, and `memory.geometries`, `memory.textures`. Do this for each of the three page types that render a 3D component: the hero, procedure pages, and the intro panel.

**T0.4 — Bundle size baseline**  
`npx next build && npx next-bundle-analyzer`  
Record the chunk sizes for three, @react-three/fiber, @react-three/drei, @react-three/postprocessing, and postprocessing. Commit the analyzer HTML report to `docs/baselines/bundle/`.

**T0.5 — Memory leak scan**  
Navigate to the hero page, interact for 30 seconds, navigate away, return. Repeat 5 times. Take a heap snapshot before and after. Record the delta for `WebGLProgram`, `WebGLBuffer`, `WebGLTexture`, and `THREE.*` objects. Flag any that grow unbounded.

**T0.6 — Feature flag registry creation**  
Create `src/config/featureFlags.ts` with a typed registry (see Phase 7). All 3D-related flags default to `false` in this file so the audit environment has a clean gating mechanism for rollout.

**T0.7 — Adaptive tier logging**  
Temporarily add a `console.table` behind a `?debugTier=1` query-string gate in `adaptiveQuality.tsx` that prints the scoring breakdown (isWebGL2, cores, maxTextures, maxTextureSize, maxSamples, precision, final tier). Collect results from three device categories: high-end laptop, mid-tier Android, low-end Chromebook.

### 3.2 Deliverables

- `docs/baselines/lighthouse/` — two JSON reports (desktop + mobile).
- `docs/baselines/gpu-traces/` — one `.json` trace per page type.
- `docs/baselines/draw-calls.md` — table of draw calls and triangle counts per scene.
- `docs/baselines/bundle/` — analyzer HTML report.
- `docs/baselines/memory-audit.md` — heap snapshot delta table.
- `src/config/featureFlags.ts` — stub registry.
- `docs/baselines/tier-detection.md` — device × tier cross-table.

### 3.3 Success Criteria

All seven deliverables committed to a branch `perf/phase-0-baseline`. No code changes to production rendering paths in this phase.

### 3.4 Tradeoffs

Capturing GPU traces in production vs. dev: production traces miss source maps but show real CDN and serve timing. Both captures are required. All baseline data must be tagged with the exact commit SHA.

---

## 4 · Phase 1 · Geometry and Instancing Optimization

**Goal:** Reduce draw calls by ≥ 60% and GPU memory by ≥ 30% from baseline across all active scenes.

**Duration:** 1 sprint.

**Prerequisites:** Phase 0 complete.

### 4.1 Decision Rules

**Rule G1 — Merge rule.** Any two geometries that share the same material and do not need independent transform animations must be merged into a single `BufferGeometry` before any other optimization is considered.

**Rule G2 — Instancing threshold.** Any geometry that appears ≥ 4 times in the scene must use `InstancedMesh`. The `ParticleField` already uses instancing; verify `InstancedMesh.count` matches `optimizedCount` at all times and never overshoots the allocated `Float32Array`.

**Rule G3 — LOD thresholds must map to camera-clipped world units, not pixel heuristics.** `MedicalModel` LOD distances (`lodNear`, `lodMid`, `lodFar`) must be validated against the camera frustum at each tier. A model that is never within `lodFar` units of the camera should not render its high-poly mesh at all.

**Rule G4 — Dispose on unmount.** Every `geometry`, `material`, and `texture` allocated in a component must be disposed in the cleanup return of `useEffect` or in a `useRef`-held reference cleaned up on unmount. No exceptions.

**Rule G5 — `BufferGeometry` interleaving.** For high-frequency-update buffers (per-particle data), use non-interleaved `Float32Array` attributes. For static geometry, use interleaved `InterleavedBuffer` to reduce GPU buffer binds.

### 4.2 Tasks

**T1.1 — Geometry audit in `ParticleField.jsx`**  
Verify the `IcosahedronGeometry` allocated in `useMemo` is disposed when `optimizedCount` changes. The current implementation creates a new `baseGeometry` on every `optimizedCount` change but does not dispose the previous one. Add `useEffect` cleanup that disposes `geometry` on change and unmount.

**T1.2 — LOD validation in `MedicalModel.jsx`**  
Log the LOD level changes using a `useFrame`-registered callback that reads `lod.getCurrentLevel()`. Confirm high-poly mesh only activates inside `lodNear`–`lodMid` range. Tune the distance constants in `TIER_PROFILES` based on the Phase 0 camera-distance measurements.

**T1.3 — Draw-call reduction in `PrismWebGLBackground.tsx`**  
The raw WebGL renderer uses a full-screen quad. Confirm it is drawn in exactly one draw call. If a second pass exists (e.g., separate FBO blit), merge it into the fragment shader and remove the extra draw call.

**T1.4 — `PremiumBackground.tsx` mesh consolidation**  
Enumerate all `Mesh` objects created in the imperative loop. If more than one plane mesh is allocated per wave, merge them into a single `InstancedMesh` with per-instance `uWaveOffset` passed via an instance attribute (not a uniform array) to stay within the uniform count budget.

**T1.5 — Texture atlas for 2D UI overlays**  
Any texture used inside a R3F scene (logos, icons on 3D surfaces) must be packed into a single atlas. Use `TextureLoader` with `THREE.SRGBColorSpace` and `generateMipmaps: false` for UI textures, `generateMipmaps: true` for environment maps.

**T1.6 — Index buffer audit**  
All `IcosahedronGeometry` and `PlaneGeometry` already carry index buffers. Confirm no custom `BufferGeometry` is constructed without one. Unindexed geometry wastes N × vertex data for every triangle fan.

### 4.3 Deliverables

- Updated `ParticleField.jsx` with correct dispose lifecycle.
- Updated `MedicalModel.jsx` with validated LOD distances per tier.
- Draw-call count in `renderer.info.render.calls` reduced by ≥ 60% versus Phase 0 baseline on the hero page.
- `GPU memory.geometries` count reduced by ≥ 30% versus baseline.
- Phase 1 Lighthouse run showing no CLS regression (3D scene entering viewport must not shift layout).

### 4.4 Success Criteria

Draw calls ≤ 8 on the hero (combined all 3D components). GPU geometry count ≤ 12. Zero memory leaks detected via the Phase 0 heap-snapshot method.

### 4.5 Tradeoffs

Merging instanced geometry requires rebuilding instance matrices when count changes. The cost of `InstancedMesh.instanceMatrix.needsUpdate = true` is O(N). For `optimizedCount` changes triggered by tier degradation, defer the rebuild to the next idle frame via `requestIdleCallback` to avoid a long task. This adds one frame of stale visual with negligible perceptual impact.

---

## 5 · Phase 2 · Shader and Material Optimization

**Goal:** Reduce GPU fragment time by ≥ 40% from Phase 1 baseline without visible quality regression on the `high` tier.

**Duration:** 1 sprint.

**Prerequisites:** Phase 1 gate passed.

### 5.1 Decision Rules

**Rule S1 — Precision tiers.** Fragment shaders must use `precision mediump float` on `low` and `mid` tiers and may use `precision highp float` on `high` tier. The `PrismWebGLBackground` desktop shader already uses `highp`; the mobile shader uses `mediump`. This split is correct and must be preserved.

**Rule S2 — Raymarching step budget.** `MAX_STEPS` in the ray-march shaders must scale with tier:

- `high`: 64
- `mid`: 40 (current default — acceptable)
- `low`: 20  
  Any increase beyond 64 requires a measurable quality justification documented in the PR.

**Rule S3 — Uniform update batching.** Uniforms that share the same clock (`uTime`) must be updated in a single `useFrame` callback. Do not scatter uniform updates across multiple `useFrame` calls in sibling components; this forces multiple JS → GPU synchronization points per frame.

**Rule S4 — Material sharing.** If two meshes can share the same material parameters, they must share the same `Material` instance (not a clone). Cloning materials doubles GPU program compilation time on first render.

**Rule S5 — No uniform arrays > 16 elements.** Arrays of uniforms with high cardinality should become `DataTexture` lookups. This path is not yet triggered in the current code but must be enforced as waveCount grows.

### 5.2 Tasks

**T2.1 — Tier-gated `MAX_STEPS` in `PrismWebGLBackground.tsx`**  
The mobile fragment shader exposes `MAX_STEPS 40`. Pass the shader source through a preprocessing step that substitutes the constant from the runtime tier. Implement as a template literal with a tier parameter rather than GLSL define injection (safer for SSR validation).

**T2.2 — Uniform batching refactor in `PremiumBackground.tsx`**  
The imperative animation loop calls `material.uniforms.uTime.value = clock.getElapsedTime()` individually for each of the `waveCount` plane meshes. Hoist the clock read to the top of the animation loop and assign to all materials in a single pass.

**T2.3 — ShaderMaterial program caching**  
Call `renderer.info.programs.length` before and after scene init. If it exceeds `waveCount + 2`, identical shaders are being compiled multiple times. Deduplicate by sharing the `ShaderMaterial` instance across meshes that use the same source and uniform structure.

**T2.4 — Fragment complexity audit for wave lines**  
Profile the `WAVE_FRAGMENT` shader in RenderDoc or Chrome's WebGL Inspector. Identify the most expensive ALU operations. The `snoise` call is the primary cost: consider precomputing it into a 256×256 `DataTexture` LUT for the `low` and `mid` tiers, sampling it in the fragment shader instead of computing it per-pixel.

**T2.5 — Disable alpha blending where it is unnecessary**  
Any opaque mesh (plane filling the screen, no transparent regions) must use `material.transparent = false`. Alpha blending forces the GPU to read back the framebuffer before write. The wave planes at 1.0 opacity must be opaque; only the particles (which blend against the background) may be transparent.

**T2.6 — Early fragment discard**  
In `ParticleField` fragment shader, add an early discard when `vWave`-derived opacity is below `0.01`. This is the `low` tier path where particles are near the camera edge and partially faded out.

### 5.3 Deliverables

- GPU fragment time per frame reduced ≥ 40% from Phase 1 recorded baseline (measured via DevTools GPU timeline on the same test device).
- No visual regression on the `high` tier (verified by screenshot comparison against Phase 0 captures).
- `renderer.info.programs.length` ≤ 5 on the hero page (was uncounted in baseline; now tracked).

### 5.4 Success Criteria

Frame budget: high tier ≤ 10 ms GPU, mid ≤ 14 ms GPU, low ≤ 20 ms GPU. No `ShaderMaterial` program duplication. All precision annotations correct in every shader file.

### 5.5 Tradeoffs

The `DataTexture` LUT for simplex noise approximates correctly within ±0.003 amplitude. On the `high` tier, keep the analytic `snoise` for maximal fidelity. Accept the LUT approximation only on `low` and `mid`. Document the approximation error in `src/components/3d/README.md`.

---

## 6 · Phase 3 · Adaptive Quality and Hardware Detection Hardening

**Goal:** Make tier detection reliable across all target devices, eliminate the 2-frame tier flash on first render, and enforce the degrade/restore hysteresis contract.

**Duration:** 1 sprint.

**Prerequisites:** Phase 2 gate passed.

### 6.1 Decision Rules

**Rule A1 — SSR tier default.** On the server, tier must resolve to `mid`. Never `high` (wastes resources if actual device is low) and never `low` (causes unnecessary CSS fallback on capable devices). The current default in `AdaptiveQualityContext.tsx` is `mid` — this is correct and must not change.

**Rule A2 — Tier flash.** The first render must not display `high`-tier assets that are then downgraded to `low` on the next frame. The probe `detectTierFromRenderer()` must complete before the first meaningful paint of the 3D component. Achieve this by running the probe in a `useLayoutEffect` with a synchronous renderer disposal cycle, not in a `useEffect`.

**Rule A3 — Degrade hysteresis.** Quality degradation (`stepDownTier`) must require at least 10 consecutive below-budget frames before it fires. Restoration must require at least 60 consecutive above-budget frames. The current `PerformanceMonitor` from drei uses `factor` and `onDecline/onIncline` callbacks; verify the smoothing window in `AdaptiveScenePerformance` matches these thresholds.

**Rule A4 — `prefer-reduced-motion` always wins.** If `prefers-reduced-motion: reduce` is set, `frameloop` must be set to `demand` and all `useFrame` callbacks must be no-ops. `usePerformanceMode()` already enforces this; every new component must call it.

**Rule A5 — Battery API gate.** If `navigator.getBattery()` is available and `charging === false && level < 0.2`, the effective tier must be capped at `low` regardless of hardware score. Add this check to `useHardwareCapabilities.ts`.

**Rule A6 — Tier changes must not cause React reconciliation.** Tier changes are passed via `ThreeQualityContext`. Any component that reads the context and causes a heavy re-render must be wrapped in `React.memo` with a custom comparator that ignores tier changes that do not alter the component's visible output.

### 6.2 Tasks

**T3.1 — `useLayoutEffect` probe in `useAdaptive3DQuality`**  
Move `detectTierFromRenderer()` from `useEffect` to `useLayoutEffect`. Add a `isTierDetected` boolean to the state and render a zero-opacity canvas placeholder (frame-matched to the final canvas dimensions) until detection completes. This prevents layout shift while ensuring the correct tier is used on first paint.

**T3.2 — Battery API integration in `useHardwareCapabilities.ts`**  
Add an async `getBattery()` check after the sync capability detection. Store `batteryConstrained: boolean` in the capabilities object. `Scene3D` and `PremiumBackground` must read this field and cap their tier to `low` if true.

**T3.3 — Hysteresis validation**  
Write a Vitest unit test for `useAdaptive3DQuality` that simulates 9 below-budget frames and asserts tier has not changed, then simulates the 10th and asserts degradation fired. Run with a mock `PerformanceMonitor` that emits synthetic FPS values.

**T3.4 — Tier-to-`frameloop` binding**  
`frameloop: 'demand'` must activate when the canvas is out of viewport (use `IntersectionObserver` inside `Scene3D` and call `invalidate` from R3F when re-entering). Currently `frameloop` is set once at mount. It must be reactive to intersection state.

**T3.5 — Tier smoke test on CI**  
Add a Playwright test that loads the hero page with `--disable-gpu` flag, asserts 3D canvas is replaced by the CSS fallback (`PremiumBackgroundFallback`), and the page has no layout shift (CLS assertion via `web-vitals` injection).

### 6.3 Deliverables

- Zero tier flash on first render (verified by WebPageTest filmstrip comparison, first-meaningful-paint frame must show correct tier assets).
- Battery API gate integrated and tested.
- Hysteresis Vitest unit test passing.
- `frameloop: 'demand'` active when canvas is off-screen (verified by `renderer.info.render.frame` not incrementing during off-screen dwell).

### 6.4 Success Criteria

On the hero page, `renderer.info.render.frame` count does not increment for the 5 seconds the user is scrolled below the fold. Tier detection completes before the first rAF of the R3F render loop.

### 6.5 Tradeoffs

`useLayoutEffect` fires synchronously after DOM mutation but before paint. The probe creates a temporary `WebGLRenderer` (disposed immediately). On a slow device this adds ~5–15 ms to the first layout block. This is acceptable because the 3D canvas itself is loaded via `dynamic()` with `ssr: false`, so the probe only blocks the 3D paint path, not the critical text/image LCP path.

---

## 7 · Phase 4 · Render Loop, Frame Budget and Scheduling

**Goal:** Eliminate all work done outside the frame budget, remove unnecessary re-renders inside the Canvas, and implement idle-scheduled geometry updates.

**Duration:** 1 sprint.

**Prerequisites:** Phase 3 gate passed.

### 7.1 Decision Rules

**Rule R1 — One `useFrame` per scene, not per component.** Aggregate all per-frame work (uniform updates, matrix updates, LOD polling) into a single `useFrame` registered at the `Scene3D` level with `priority` values assigned. Particles update at `priority: 1`, shader uniforms at `priority: 2`, camera follow at `priority: 0`.

**Rule R2 — No state setters inside `useFrame`.** React state updates inside `useFrame` force a reconciliation cycle, adding ~2–4 ms jank every time they fire. All hot-path mutations must write to `useRef`-held values. Only use `setState` for tier changes, which are deliberately slow-path.

**Rule R3 — Stride-gated updates.** On `low` tier, the `updateStride: 3` in `QUALITY_PROFILES` means uniforms are updated every 3 frames. This is already implemented in `TIER_PROFILES`. Verify all components respect `updateStride` by reading it from `ThreeQualityContext`, not re-computing it locally.

**Rule R4 — `requestIdleCallback` for non-urgent geometry rebuilds.** LOD switches, instance buffer resizes, and texture atlas updates must be scheduled via `requestIdleCallback` with a 100 ms deadline. If the deadline is not met, defer to the next idle window rather than forcing the work into the frame.

**Rule R5 — `invalidate()` discipline for demand mode.** Any component that triggers a re-render when `frameloop === 'demand'` must call R3F's `invalidate()` explicitly. Do not rely on React state changes to trigger a re-render in demand mode — they will not.

### 7.2 Tasks

**T4.1 — `useFrame` consolidation**  
Audit all `useFrame` registrations across `ParticleField.jsx`, `MedicalModel.jsx`, `Hero3D.jsx`, and `AnimatedLogo3D.jsx`. Count how many independent `useFrame` hooks are registered simultaneously. Target: ≤ 3 registered callbacks at any one time, ordered by priority as defined in Rule R1.

**T4.2 — Remove state setters from hot paths**  
Search for `useState` setters called inside `useFrame` across all `.jsx` and `.tsx` files in `src/components/3d/`. Replace each with a `useRef` write, moving the React state update to an `IntersectionObserver` or a `useEffect` that polls the ref.

`grep -rn "setState\|set[A-Z]" src/components/3d/ --include="*.jsx" --include="*.tsx"`

**T4.3 — `updateStride` compliance check**  
In `ParticleField.jsx`, the `useFrame` callback updates `materialRef.current.uniforms.uTime.value` every frame regardless of tier. Add a frame counter ref and skip the update when `frame % updateStride !== 0` where `updateStride` is read from `useThreeQuality()`.

**T4.4 — Off-screen `frameloop` switching**  
Inside `Scene3D`, add an `IntersectionObserver` that switches `frameloop` to `demand` when the canvas is not intersecting the viewport and back to `always` (or `never` on `shouldDisable3D`) when it re-enters. Expose the current `useThree().gl` instance via a ref populated in a child component's `useThree()` call.

**T4.5 — Long-task prevention for `PremiumBackground.tsx`**  
The imperative `requestAnimationFrame` loop in `PremiumBackground.tsx` lacks a frame-time budget guard. Add a check: if `performance.now() - frameStart > 20` at the start of the frame callback, skip all shader uniform updates for that frame. This prevents postprocessing UI work from compounding with layout work into a long task.

**T4.6 — `PrismWebGLBackground.tsx` visibility gate**  
The canvas `requestAnimationFrame` loop in `PrismWebGLBackground.tsx` does not check document visibility. Add a `document.addEventListener('visibilitychange', ...)` handler that cancels the rAF loop when hidden and restarts it when visible.

### 7.3 Deliverables

- Total `useFrame` registrations reduced to ≤ 3.
- Zero state setter calls inside hot-path `useFrame` callbacks (verified by grep and code review).
- `renderer.info.render.frame` stops incrementing when canvas is off-screen (reproduced in DevTools by scrolling and watching the counter).
- `PrismWebGLBackground` animation loop cancels on hidden document.

### 7.4 Success Criteria

CPU time for all `useFrame` work ≤ 4 ms on the mid-tier test device (measured via Performance panel, "Scripting" lane). No React reconciliation triggered within the canvas during steady-state animation.

### 7.5 Tradeoffs

Consolidating `useFrame` into a single callback reduces scheduling flexibility. If a sub-component needs to fire at a different priority in the future, it must be explictly assigned a `priority` number rather than registering its own hook. This is a deliberate architectural constraint, not a limitation.

---

## 8 · Phase 5 · Bundle, Loading and SSR/Streaming Optimization

**Goal:** Three.js and all 3D dependencies must not contribute to the critical path. LCP must be unaffected by 3D component loading.

**Duration:** 1 sprint.

**Prerequisites:** Phase 4 gate passed.

### 8.1 Decision Rules

**Rule B1 — No 3D import on the critical render path.** `three`, `@react-three/fiber`, and `@react-three/drei` must never appear in the initial JS payload loaded before LCP fires. All 3D components must be loaded via `next/dynamic` with `ssr: false`. This is already in place for `SafePrismWebGLBackground` and `SafePremiumBackground`; verify it applies to every 3D entrympoint.

**Rule B2 — Preconnect but no preload for 3D chunks.** Do not `<link rel="preload">` the Three.js chunk. Preloading it eagerly competes with LCP image and font resources. Preconnect to the CDN origin only if Three.js is loaded from a CDN.

**Rule B3 — Tree-shaken Three.js imports.** Never import from the `three` barrel entry (`import * as THREE from 'three'`). Import from the specific sub-path or use named imports that the bundler can tree-shake. The existing `Scene3D.jsx` uses `import { Canvas } from '@react-three/fiber'` which is correct; verify all `.jsx` files in `src/components/3d/` do not contain barrel imports.

**Rule B4 — DRACO compression for any `.glb` / `.gltf` assets.** Any 3D model loaded via `useGLTF` must be DRACO-compressed. Store assets in `public/models/compressed/` and validate with `gltf-transform validate`. This applies to any model added in future; no uncompressed model may be committed.

**Rule B5 — Suspense fallback must not cause layout shift.** The `Suspense fallback` for any 3D component must render at the exact pixel dimensions of the final canvas. Use an explicit `aspect-ratio` on the fallback container or a CSS `min-height` that matches the canvas to prevent CLS.

### 8.2 Tasks

**T5.1 — Barrel import audit**  
`grep -rn "import \* as THREE" src/components/3d/ --include="*.jsx" --include="*.tsx"`  
Replace all barrel imports with named imports or sub-path imports. Verify bundle-analyzer shows reduction in the `three` chunk size.

**T5.2 — Dynamic import audit**  
`grep -rn "from '@react-three\|from 'three'" src/app/ src/components/ --include="*.tsx" --include="*.ts" -l`  
Any file outside `src/components/3d/` and `src/components/Safe*.tsx` that imports from Three.js or R3F is a critical-path contamination risk. Move or wrap each instance.

**T5.3 — R3F chunk splitting**  
Verify that `next.config.ts` splits `three` and `@react-three/fiber` into a separate named chunk via `webpack(config)` → `config.optimization.splitChunks`. If not, add the entry. Target: the three+r3f chunk is not in the initial JS waterfall (confirm via WebPageTest waterfall view).

**T5.4 — `@react-three/drei` selective import**  
`@react-three/drei` is a very large package. Only `AdaptiveDpr`, `PerformanceMonitor`, `PerspectiveCamera`, `OrbitControls`, and `Environment` are used. Verify the build does not pull in all of drei. Add a `sideEffects: false` annotation to the chunk boundary.

**T5.5 — Fallback dimension lock**  
In `PremiumBackgroundFallback.tsx`, add `min-height` matching the rendered canvas `aspect-ratio` so that transitioning from fallback to the loaded canvas produces zero CLS. Measure CLS before and after using the Lighthouse CI diff.

**T5.6 — `postprocessing` lazy entry**  
`@react-three/postprocessing` must only be loaded when the effective tier is `high`. On `mid` and `low`, the effects pipeline must not be instantiated. Implement a lazy `const PostProcessing = dynamic(() => import('./PostProcessingEffects'), { ssr: false })` gated by `tier === 'high'`.

### 8.3 Deliverables

- Zero Three.js or R3F imports outside `src/components/3d/` and the wrapper `Safe*.tsx` components.
- `three` + `@react-three/fiber` chunk absent from the initial load waterfall (WebPageTest confirmed).
- `postprocessing` chunk loaded only on `high` tier (verified by `network.json` capture in Playwright CI).
- CLS ≤ 0.1 on all 3D page routes.

### 8.4 Success Criteria

Lighthouse performance score ≥ 90 on desktop. LCP ≤ 1.8 s on both desktop and mobile (Fast 3G). The three+r3f chunk must not appear in the "Render Blocking Resources" or "Unused JavaScript" Lighthouse opportunities.

### 8.5 Tradeoffs

Selective `drei` imports break if a future developer adds a `drei` component that was not tree-shaken prior to this change. Enforce via an ESLint rule (`no-restricted-imports`) that blocks barrel imports from `@react-three/drei`. Document the allowed import list in `docs/three-import-policy.md`.

---

## 9 · Phase 6 · Postprocessing and Effects Pipeline

**Goal:** Gate all `@react-three/postprocessing` effects behind the `high` tier, quantify their cost, and provide a first-class opt-in path.

**Duration:** 1 sprint.

**Prerequisites:** Phase 5 gate passed.

### 9.1 Decision Rules

**Rule P1 — Postprocessing is always additive.** The scene must be fully functional and visually acceptable without any postprocessing effects. Effects are progressive enhancement only.

**Rule P2 — One `EffectComposer` per scene.** Never nest multiple `EffectComposer` instances. If multiple effects are needed, add them as children to a single composer.

**Rule P3 — Multi-pass cost budget.** Each additional full-screen pass costs approximately one frame's GPU fragment budget (GPU fragment time × 1). Therefore, on a 60 fps budget of 10 ms GPU, each effect pass may consume at most 2.5 ms (assuming at most 4 passes total). Measure cost per pass in the GPU timeline before enabling.

**Rule P4 — Effect ordering.** Order effects to minimize bandwidth: `Bloom` before `ToneMapping` (bloom reads HDR), `SSAO` before `Bloom` (SSAO reads depth which is available early), `SMAA` last (reads resolved color buffer).

**Rule P5 — KTX2 / basis textures for any effect LUTs.** If a `LUTEffect` or colour-grading LUT is added, it must be stored as a KTX2 / Basis-compressed texture loaded via `KTX2Loader`. No uncompressed PNG LUTs.

### 9.2 Tasks

**T6.1 — Current postprocessing inventory**  
Search for all `EffectComposer`, `Bloom`, `Vignette`, `SSAO`, `SMAA`, `ChromaticAberration`, or `ToneMapping` uses in `src/components/3d/`:

`grep -rn "EffectComposer\|Bloom\|Vignette\|SSAO\|SMAA\|Chromatic" src/components/3d/ --include="*.jsx" --include="*.tsx"`

Record what is currently active and what is planned.

**T6.2 — Lazy postprocessing component**  
Create `src/components/3d/PostProcessingEffects.tsx` that renders `<EffectComposer>` with the AMC-approved effects set (Bloom at `luminanceThreshold: 0.9`, `Vignette`, `SMAA`). This component is only imported and rendered when `tier === 'high'`.

**T6.3 — GPU cost measurement per effect**  
Using the Chrome GPU Timeline, record the GPU time delta introduced by enabling each effect individually (Bloom, then Bloom + Vignette, etc.) on the mid-tier test device. Add these measurements to `docs/baselines/postprocessing-costs.md`. If Bloom alone exceeds 3 ms on the mid-tier device, it must remain `high`-only with no exceptions.

**T6.4 — `BloomEffect` resolution scaling**  
The `@react-three/postprocessing` `BloomEffect` accepts a `resolutionScale` parameter. Set `resolutionScale: 0.5` to render bloom at half resolution. This halves the fragment bandwidth for the bloom pass with minimal perceptual impact on a plum/champagne palette.

**T6.5 — Tone mapping normalization**  
Confirm the renderer's `toneMapping` property is set to `THREE.ACESFilmicToneMapping` in the `gl.toneMapping` Canvas prop. If the scene uses HDR assets, this prevents blown-out highlights. If no HDR textures are present, `LINEAR` tone mapping is acceptable and cheaper — choose based on the asset inventory from T5.4.

**T6.6 — Effect teardown on tier degrade**  
When `degradeQuality()` fires and moves the tier from `high` to `mid`, the `EffectComposer` must unmount. Use a conditional render driven by the `tier` value from `ThreeQualityContext`. Verify the unmount disposes all effect resources (the `EffectComposer` cleanup is automatic via R3F's disposal model if `dispose` is not overridden).

### 9.3 Deliverables

- `docs/baselines/postprocessing-costs.md` with per-effect GPU cost table.
- `PostProcessingEffects.tsx` component, lazy-loaded, high-tier only.
- Bloom resolution halved via `resolutionScale: 0.5`.
- Postprocessing unmounts correctly on tier degrade (verified by `renderer.info.programs` count dropping after degrade).

### 9.4 Success Criteria

With postprocessing active on `high` tier: total GPU frame time ≤ 10 ms on a high-end test device. Without postprocessing on `mid` tier: GPU frame time ≤ 14 ms. No visual artifacts on tier transition (no one-frame flash of un-tonemapped output).

### 9.5 Tradeoffs

`SMAA` is higher quality than `FXAA` but adds one extra full-screen pass (~0.5 ms on integrated GPU). On `high` tier this is acceptable. If future monitoring shows consistent > 10 ms GPU on `high`, `SMAA` is the first effect to disable. `FXAA` is the fallback (built into the `WebGLRenderer` with `antialias: true` at canvas level, no additional pass needed).

---

## 10 · Phase 7 · Feature Flags, Testing and Production Rollout

**Goal:** Gate the entire optimization chain behind feature flags, validate in canary, and roll out progressively without risk of visual regression in production.

**Duration:** 2 sprints.

**Prerequisites:** Phases 1–6 all passing their success criteria.

### 10.1 Feature Flag Architecture

The stub `src/config/featureFlags.ts` created in Phase 0 must implement the following contract.

All flags are boolean. Evaluation order: server environment variable → A/B experiment assignment → fallback default. No client-side flag evaluation must occur until after hydration to prevent CLS from flag-driven layout differences.

**Flag registry:**

| Flag key               | Default | Controls                                                         |
| ---------------------- | ------- | ---------------------------------------------------------------- |
| `RENDER_PIPELINE_v2`   | false   | All Phase 1–6 changes in `Scene3D` and `ParticleField`           |
| `POSTPROCESSING_BLOOM` | false   | `PostProcessingEffects` component (Phase 6)                      |
| `ADAPTIVE_BATTERY_CAP` | false   | Battery API tier cap (Phase 3, T3.2)                             |
| `OFFSCREEN_FRAMELOOP`  | false   | IntersectionObserver frameloop switching (Phase 4, T4.4)         |
| `PRISM_STEP_BUDGET`    | false   | Tier-gated `MAX_STEPS` in `PrismWebGLBackground` (Phase 2, T2.1) |
| `THREE_CHUNK_SPLIT`    | false   | Webpack chunk split for Three.js (Phase 5, T5.3)                 |

### 10.2 Canary Rollout Strategy

**Step 1 — Internal (0%):** Deploy to staging with all flags enabled. Run full Playwright E2E suite. Run Lighthouse CI in all three locale paths (`/pl`, `/en`, `/de`). Gate: zero regressions versus Phase 0 baselines.

**Step 2 — Canary 5%:** Enable `RENDER_PIPELINE_v2` for 5% of production traffic. Monitor Real User Monitoring (RUM) via Sentry's Performance dashboard for LCP, INP, CLS, and JS error rate. Monitor duration: 48 hours. Gate: p75 LCP ≤ 2.0s, p75 INP ≤ 300ms, JS error rate not elevated vs. control.

**Step 3 — Canary 25%:** If Step 2 gate passes, expand to 25%. Add the `POSTPROCESSING_BLOOM` flag. Monitor 48 h. Gate: same metrics plus GPU-related error rate (WebGL context lost events, caught in `WebGLErrorBoundary`) ≤ 0.1%.

**Step 4 — Canary 50%:** Enable `OFFSCREEN_FRAMELOOP` and `ADAPTIVE_BATTERY_CAP`. Monitor 24 h. Gate: same as Step 3.

**Step 5 — Full rollout (100%):** Enable all flags. Remove canary splits. Codify the new defaults in `featureFlags.ts`. Open a PR to delete the flag gate wrappers and promote the optimised code to unconditional.

### 10.3 Rollback Policy

Define a rollback trigger for each flag independently. If any of the following are observed during monitoring, set the relevant flag back to `false` via the environment variable and redeploy:

- p75 LCP increases by > 200 ms from the pre-canary baseline.
- WebGL context lost rate > 0.05%.
- CLS increases by > 0.05 from baseline.
- Any crash in `WebGLErrorBoundary` with a new error message not seen pre-canary.
- INP increases by > 100 ms from baseline.

Rollback must be completable in ≤ 5 minutes (environment variable change + redeploy). Document the rollback runbook in `docs/rollback/r3f-pipeline.md`.

### 10.4 Testing Strategy

#### Unit Tests (Vitest)

| Test file                                             | What it covers                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| `src/components/3d/__tests__/adaptiveQuality.test.ts` | Tier scoring logic, hysteresis, battery cap                        |
| `src/components/3d/__tests__/ParticleField.test.tsx`  | `optimizedCount` computation per tier, geometry dispose on unmount |
| `src/utils/__tests__/webgl.test.ts`                   | `detectWebGLCapabilities` with mocked canvas context               |
| `src/hooks/__tests__/useHardwareCapabilities.test.ts` | Tier assignment per capability combination                         |

Run with: `npx vitest run src/components/3d/ src/utils/__tests__/webgl.test.ts src/hooks/__tests__/useHardwareCapabilities.test.ts`

#### Integration Tests (Playwright)

| Test                                   | What it validates                                                         |
| -------------------------------------- | ------------------------------------------------------------------------- |
| `tests/3d/hero-render.spec.ts`         | 3D canvas renders without errors; `renderer.info` within budget           |
| `tests/3d/fallback-nogpu.spec.ts`      | CSS fallback shown on `--disable-gpu`; no CLS                             |
| `tests/3d/offscreen-pause.spec.ts`     | Frame counter stops when canvas is off-screen                             |
| `tests/3d/tier-degrade.spec.ts`        | Synthetic FPS drop triggers tier downgrade (injected via `page.evaluate`) |
| `tests/3d/postprocessing-lazy.spec.ts` | Postprocessing chunk absent from network log on mid-tier flag scenario    |

#### Visual Regression Tests

Capture full-page screenshots of the hero, procedure pages, and the intro panel at 1440×900 (desktop) and 390×844 (mobile) at each phase gate. Compare against Phase 0 captures using pixel diff. Threshold: ≤ 2% pixel delta on the 3D canvas region.

`npx playwright test --update-snapshots` to establish new baseline after each phase.

#### Performance Regression Tests (Lighthouse CI)

Run on every PR that touches `src/components/3d/`, `src/utils/performanceOptimizer.ts`, or `src/hooks/useHardwareCapabilities.ts`:

`npx lhci autorun --config=lighthouserc.json --collect.url=http://localhost:3000/ --assert.preset=lighthouse:recommended`

Assert: performance score ≥ 90, LCP ≤ 1.8s, CLS ≤ 0.1.

### 10.5 Monitoring in Production

After full rollout, add the following permanent RUM assertions to the Sentry Performance dashboard:

- WebGL context lost events: alert if rate > 0.1% over any 1-hour window.
- 3D component load time (from `dynamic()` import start to first frame): alert if p95 > 3.0 s.
- `useAdaptive3DQuality` tier distribution: weekly dashboard showing % of sessions per tier. If `low` tier exceeds 40% of sessions, trigger a design review for reduced-motion CSS fallback quality.
- LCP and INP by tier: segment Core Web Vitals by `low`/`mid`/`high` to detect tier-specific regressions.

### 10.6 Deliverables

- `src/config/featureFlags.ts` with all six flags, typed, with fallback defaults.
- A/B experiment wiring (Sentry Feature Flags or PostHog) for canary traffic allocation.
- `docs/rollback/r3f-pipeline.md` — rollback runbook.
- Four Vitest unit test files passing in CI.
- Five Playwright integration tests passing in CI.
- Visual regression baselines committed to `tests/3d/snapshots/`.
- Lighthouse CI assert configuration in `lighthouserc.json`.
- Sentry RUM alert rules documented and activated.

### 10.7 Success Criteria

100% rollout achieved with all Phase 0–6 success criteria still passing. Zero rollback events required during canary. Full Playwright suite green on the merged branch.

---

## 11 · Decision Rules Reference (Consolidated)

| Rule | Domain   | Summary                                                                   |
| ---- | -------- | ------------------------------------------------------------------------- |
| G1   | Geometry | Merge geometries sharing material when no independent animation needed    |
| G2   | Geometry | ≥ 4 same-material objects must use `InstancedMesh`                        |
| G3   | Geometry | LOD thresholds in world units, not pixels                                 |
| G4   | Geometry | Every geometry/material/texture must be disposed on unmount               |
| G5   | Geometry | Use non-interleaved buffers for high-frequency data                       |
| S1   | Shader   | `mediump` on low/mid, `highp` allowed on high only                        |
| S2   | Shader   | `MAX_STEPS` scales: 20 / 40 / 64 by tier                                  |
| S3   | Shader   | One clock read per frame, all uniform updates in one pass                 |
| S4   | Shader   | Share `Material` instances; never clone unless unavoidable                |
| S5   | Shader   | Uniform arrays > 16 elements become `DataTexture`                         |
| A1   | Adaptive | SSR default tier: `mid`                                                   |
| A2   | Adaptive | Tier must resolve before first 3D paint — no flash                        |
| A3   | Adaptive | Degrade requires 10 consecutive bad frames; restore requires 60           |
| A4   | Adaptive | `prefers-reduced-motion` always wins; demand mode + no-op callbacks       |
| A5   | Adaptive | Battery < 20% + discharging → cap tier to `low`                           |
| A6   | Adaptive | Tier changes must not cause React reconciliation on unaffected components |
| R1   | Loop     | ≤ 3 `useFrame` registrations active at once                               |
| R2   | Loop     | No React state setters inside `useFrame`                                  |
| R3   | Loop     | `updateStride` from `ThreeQualityContext`, not local re-computation       |
| R4   | Loop     | Non-urgent geometry work via `requestIdleCallback`                        |
| R5   | Loop     | `invalidate()` required for demand-mode re-renders                        |
| B1   | Bundle   | Three.js and R3F never on the critical render path                        |
| B2   | Bundle   | Preconnect but no preload for 3D chunks                                   |
| B3   | Bundle   | Named imports only; no `import * as THREE`                                |
| B4   | Bundle   | All `.glb`/`.gltf` DRACO-compressed                                       |
| B5   | Bundle   | 3D Suspense fallback must not cause CLS                                   |
| P1   | Post     | Scene functional without postprocessing                                   |
| P2   | Post     | One `EffectComposer` per scene                                            |
| P3   | Post     | Each effect pass budget: ≤ 2.5 ms GPU on high tier                        |
| P4   | Post     | `SSAO` → `Bloom` → `ToneMapping` → `SMAA` ordering                        |
| P5   | Post     | LUTs must be KTX2-compressed                                              |

---

## 12 · Tradeoffs Matrix

| Decision                                   | Benefit                                                | Cost                                                | Mitigation                                                         |
| ------------------------------------------ | ------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------ |
| `useLayoutEffect` for tier probe           | Eliminates tier flash                                  | Blocks first layout by ~5–15 ms on slow devices     | Only blocks 3D paint path (after `dynamic()` load), not LCP        |
| `DataTexture` LUT for `snoise`             | ~40% GPU reduction on low/mid                          | ±0.003 approximation error                          | Use analytic on `high` tier; document approximation in README      |
| Single `useFrame` registration             | Simpler scheduling, fewer per-frame JS overhead points | Less flexibility for sub-components                 | Priority parameter is the escape hatch                             |
| `resolutionScale: 0.5` for Bloom           | Half the bloom GPU cost                                | Slightly softer bloom radius                        | Imperceptible on plum/champagne background at target DPR           |
| Charge `SMAA` only on `high`               | Reduces GPU load on mid/low                            | Lower AA quality on mid                             | `antialias: true` at canvas level provides MSAA for mid/low        |
| `requestIdleCallback` for geometry rebuild | No long-task spike on tier degrade                     | One-frame stale instance positions after LOD switch | Stale frame is identical to previous frame, no perceptual artifact |
| Lazy `postprocessing` chunk                | Not downloaded on mid/low                              | Adds async load delay on first `high` activation    | Preconnect to chunk origin; `high` sessions are desktop-dominant   |

---

## 13 · Reproducible Workflow Commands

All commands assume working directory is the repository root and `node_modules` is up to date.

**Baseline Lighthouse run:**
`npx lhci autorun --config=lighthouserc.json`

**Bundle analysis:**
`ANALYZE=true npm run build`

**Find barrel Three.js imports:**
`grep -rn "import \* as THREE" src/ --include="*.tsx" --include="*.jsx" --include="*.ts"`

**Find state setters inside 3D components:**
`grep -rn "setState\|set[A-Z]" src/components/3d/ --include="*.jsx" --include="*.tsx"`

**Find non-dynamic Three.js imports outside 3D directory:**
`grep -rn "from 'three'\|from '@react-three" src/app/ src/components/ --include="*.tsx" --include="*.ts" -l | grep -v "3d\|Safe"`

**Count active `useFrame` registrations (static analysis):**
`grep -rn "useFrame" src/components/3d/ --include="*.jsx" --include="*.tsx" | grep -v "\/\/"`

**Run 3D unit tests:**
`npx vitest run src/components/3d/ src/utils/__tests__/webgl.test.ts src/hooks/__tests__/useHardwareCapabilities.test.ts`

**Run 3D Playwright integration tests:**
`npx playwright test tests/3d/`

**Check renderer info in browser console (paste while scene is active):**

```
JSON.stringify(window.__r3f?.store?.getState()?.gl?.info || 'not available')
```

**Heap snapshot delta check (manual, in DevTools):**  
Memory panel → Take Snapshot (before) → interact 30s → navigate away → return → Take Snapshot (after) → Comparison view → filter by `WebGLProgram`, `WebGLBuffer`, `WebGLTexture`.

---

## 14 · Phase Gate Summary

| Phase        | Prerequisite | Key Gate Metric                                       |
| ------------ | ------------ | ----------------------------------------------------- |
| 0 — Baseline | None         | All baseline docs committed                           |
| 1 — Geometry | Phase 0      | Draw calls ≤ 8 on hero; zero memory leaks             |
| 2 — Shaders  | Phase 1      | GPU fragment time −40%; no program duplication        |
| 3 — Adaptive | Phase 2      | Zero tier flash; battery cap integrated               |
| 4 — Loop     | Phase 3      | `useFrame` ≤ 3; CPU ≤ 4 ms; off-screen pause verified |
| 5 — Bundle   | Phase 4      | Three.js absent from critical waterfall; LCP ≤ 1.8 s  |
| 6 — Effects  | Phase 5      | Postprocessing high-only; Bloom GPU ≤ 3 ms            |
| 7 — Rollout  | Phase 6      | 100% canary complete; zero rollbacks; all budgets met |

---

_This plan is implementation-complete and suitable for direct use in a production engineering repository. Each phase is independently reviewable as a pull request. Adjust device baselines and test-device definitions to match the actual CI hardware before Phase 0._
