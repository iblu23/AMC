# Cross-Device Luxury Performance Enhancement Plan

Date: 2026-03-29  
Owner: AMC Engineering + Performance + Design  
Status: Proposed (implementation-ready)

## 1. Objective

Deliver a premium "luminous clinical luxury" experience across desktop browsers, tablets, iPhones, and Android devices with two non-negotiables:

1. Fast loading and fast interaction startup
2. Smooth, elegant motion that feels expensive and intentional

This plan assumes many users have good hardware, so we optimize for high-fidelity by default while preserving adaptive safeguards.

## 2. Success Metrics (Luxury-Focused)

### Core Performance Targets

- LCP: less than 1.8s global, less than 1.4s on premium desktop and flagship mobile
- INP: less than 150ms p75 on all key landing and booking routes
- CLS: less than 0.05
- Visual smoothness: 60fps target, minimum 55fps for premium mode

### Experience Quality Targets

- Hero animation starts within 150ms after first paint
- No visible jank during first 5 seconds of interaction
- No layout jumps when media and fonts load
- Glassmorphism remains visually consistent across Blink, WebKit, and Gecko

## 3. Current Strengths To Build On

- Existing adaptive performance stack and orchestration in `src/lib/performance/`
- Browser and feature detection utilities in `src/utils/browserDetection.ts`
- Optimized image formats and responsive sizes in `next.config.ts`
- Manifest and install metadata in `public/manifest.json`
- Security and cache headers already defined in `next.config.ts` and `public/_headers`

## 4. Priority Strategy (What To Improve First)

## Priority 0 (Immediate, Highest ROI)

1. Hero critical-path optimization by browser engine
2. Animation budget hard-limits for initial load window
3. Better asset warmup for high-probability interactions
4. Route-level performance budgets in CI

## Priority 1 (Short-Term)

1. Engine-specific glass rendering refinements
2. Motion token unification with strict duration and easing ranges
3. Device-class specific image and video policy tuning
4. GPU and memory health safeguards for long sessions

## Priority 2 (Mid-Term)

1. Premium mode personalization by session history
2. Predictive prefetch for conversion-critical flows
3. Browser- and device-segmented visual quality analytics dashboards

## 5. Platform-Specific Enhancement Recommendations

## A. Desktop Browsers (Chrome, Edge, Firefox, Safari)

### Goals

- Keep 60fps during hero and section transitions
- Preserve glass depth without overloading GPU
- Maximize perceived instant response on navigation and hover

### Enhancements

1. Split hero motion timeline into two phases:

- Phase 1 (0-1200ms): opacity and transform only
- Phase 2: optional effects (parallax bloom, fine grain, layered glow)

2. Enforce compositing-safe animation properties:

- Animate only transform and opacity in first interaction window
- Delay expensive filter/blur transitions until idle or post-interaction

3. Add desktop preconnect and early hints for high-value assets:

- Hero background media
- Primary navigation destinations
- Booking entry route modules

4. Firefox-specific polish pass:

- Reduce nested blur layers in heavy sections
- Prefer simplified gradient overlays where filter cost spikes

5. Safari desktop tuning:

- Use pseudo-layer fallback earlier for deep glass stacks
- Limit concurrent backdrop-filter surfaces in viewport

## B. Tablets (iPad + Android tablets)

### Goals

- Keep premium visual depth with stable 55-60fps
- Avoid touch latency and scroll hitching

### Enhancements

1. Tablet-specific animation density profile:

- Reduce simultaneous animated elements by about 20 percent vs desktop
- Keep hero signature motion but stagger secondary reveals

2. Input and scroll smoothness policy:

- Ensure passive listeners for gesture-heavy surfaces
- Defer non-essential observers until first idle window

3. Adaptive media quality:

- Keep visual quality high on retina tablets
- Cap decode pressure by preferring appropriately sized responsive variants

4. Orientation-aware layout stabilization:

- Precompute critical spacing for both portrait and landscape
- Prevent reflow-heavy recalculation during orientation changes

## C. iPhone (iOS Safari + Chromium wrappers)

### Goals

- Preserve luxury feel with WebKit constraints
- Keep thermal load controlled during long interactions

### Enhancements

1. WebKit-first glass pipeline:

- Favor lightweight pseudo-layer glass in dense sections
- Restrict full backdrop blur to top-priority components

2. Interaction-first scheduling:

- Prioritize tap and scroll response above decorative motion
- Push non-critical animation orchestration to idle slots

3. iPhone media policy:

- AVIF/WebP where supported with JPEG fallback
- Aggressive srcset correctness to avoid oversized downloads

4. Font and text rendering stabilization:

- Ensure premium typography loads without flash-induced jump
- Keep fallback metrics aligned to minimize CLS

5. Battery and thermals:

- Downshift micro-motion intensity after sustained high interaction time
- Keep hero quality visually premium while reducing continuous GPU churn

## D. Android Phones (Chrome, Samsung Internet, Edge, Firefox)

### Goals

- Keep premium visuals on flagship hardware
- Avoid long-tail fragmentation regressions

### Enhancements

1. Device-tier aware defaults:

- Flagship Android: premium mode enabled quickly
- Mid Android: balanced mode with nearly identical visual output

2. GPU safety rails:

- Cap concurrent blur-heavy layers when FPS trend drops
- Reduce shader-like effects before reducing core design quality

3. Network-aware luxury loading:

- On strong 5G/Wi-Fi, keep richer hero assets
- On weaker links, prioritize structural paint then upscale secondary assets

4. Samsung Internet compatibility pass:

- Validate backdrop and blend behavior against target devices
- Provide deterministic fallback tokens for edge CSS features

## 6. Unified Animation Guidance (Luxury Motion System)

### Motion Principles

- Elegant and restrained, never busy
- One focal animation at a time per viewport region
- Fast enough to feel premium, slow enough to feel deliberate

### Recommended Timing Tokens

- Micro interactions: 140-220ms
- Section reveals: 260-420ms
- Hero layered reveals: 400-900ms total sequence

### Recommended Easing Tokens

- Standard: cubic-bezier(0.22, 0.61, 0.36, 1)
- Entrance emphasis: cubic-bezier(0.16, 1, 0.3, 1)
- Exit quick: cubic-bezier(0.4, 0, 1, 1)

### Performance Guardrails

- Initial 2 seconds: transform and opacity first
- Keep high-cost filters below hard concurrency thresholds
- Drop decorative layers before touching core content animation

## 7. Loading Strategy For Luxury Perception

1. Above-the-fold first paint discipline:

- Inline only critical style subset for hero shell and header
- Defer non-critical style bundles and below-fold scripts

2. Predictive navigation performance:

- Prefetch top conversion routes based on intent signals
- Warm booking route code/data on strong interaction confidence

3. Visual continuity placeholders:

- Geometry-matched skeletons for all media-heavy components
- Never reveal empty containers

4. Third-party script governance:

- Delay analytics and optional integrations until user-ready state
- Keep hard budget for third-party main-thread time

## 8. Implementation Backlog (Actionable)

## Wave 1 (1-2 weeks)

1. Add per-route performance budgets and CI fail thresholds
2. Apply first-load animation policy to hero and top sections
3. Add browser-engine specific glass caps for heavy compositions
4. Tune responsive media source selection for flagship vs constrained devices

## Wave 2 (2-4 weeks)

1. Roll out motion token system across landing and booking flows
2. Add session-based premium mode acceleration for high-end repeat users
3. Add segmented dashboards: browser x device class x route
4. Introduce thermal-aware downshift triggers on mobile

## Wave 3 (4-8 weeks)

1. Conversion-aware predictive prefetch model
2. Continuous luxury smoothness scoring in RUM
3. Automated cross-browser visual and motion regression suite

## 9. Validation Matrix

### Desktop

- Chrome latest (Windows/macOS)
- Edge latest (Windows)
- Firefox latest (Windows/macOS)
- Safari latest (macOS)

### Tablets

- iPad Safari (latest iPadOS)
- Android tablet Chrome (latest)

### Mobile

- iPhone Safari (latest iOS + one previous)
- Android Chrome (latest + one previous)
- Samsung Internet (latest)
- Firefox Android (latest)

### Test Types

- Lighthouse CI per route class
- Real-device fps and thermal profiling for hero and long scroll
- INP stress testing on booking and admin critical interactions
- Visual consistency checks for glass layers and typography

## 10. Risks And Mitigations

1. Risk: Premium effects degrade fps on specific engines

- Mitigation: engine-specific quality caps with consistent visual language

2. Risk: Over-aggressive optimization hurts luxury feel

- Mitigation: degrade computation before degrading visual hierarchy

3. Risk: Mobile thermals during long sessions

- Mitigation: gradual micro-motion downshift while preserving brand polish

4. Risk: Third-party script drift inflates INP

- Mitigation: strict budget and deferred loading governance

## 11. Definition Of Done

The enhancement program is complete when:

1. All target routes meet LCP, INP, CLS thresholds per platform segment
2. Premium mode maintains stable 55-60fps on high-end desktop and flagship mobile
3. Cross-browser visual parity is verified for core glass and typography surfaces
4. CI budgets prevent regression automatically
5. RUM dashboard confirms sustained gains over 30 days

## 12. Executive Recommendation

Adopt Wave 1 immediately. It delivers the fastest quality lift for luxury clients by improving first impression smoothness and cross-browser consistency without sacrificing the existing design language.
