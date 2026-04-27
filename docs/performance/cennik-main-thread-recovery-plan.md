# /cennik Main-Thread Recovery

## Scope

This document tracks the `/cennik` performance hardening package focused on long-task elimination, lower main-thread pressure, and smoother interaction responsiveness without visual quality regressions.

## Implemented Tracks

1. **Execution slicing**
   - Added a cooperative scheduler utility with `scheduler.postTask` -> `requestIdleCallback` -> `setTimeout` fallback.
   - Refactored heavy client-side preparation loops to chunked execution with controlled frame budgets.

2. **Worker offloading**
   - Expanded worker protocol to support progressive chunk delivery for unified data and search-index preparation.
   - Added incremental hydration path so the UI can start committing results before full worker completion.

3. **Rendering/layout efficiency**
   - Extended containment and `content-visibility` usage on heavy result surfaces.
   - Reduced expensive repeated aggregation in section rendering paths.

4. **Render fanout reduction**
   - Consolidated Zustand selectors with shallow equality in `UnifiedPriceList` to reduce unnecessary rerenders.

5. **Verification gates**
   - Added `scripts/perf/cennik-main-thread-check.mjs` to enforce:
     - TBT budget
     - long-task count budget
     - longest long-task budget
     - INP budget (when present in report)
   - Added scripts:
     - `npm run cennik:main-thread:check`
     - `npm run cennik:perf:gate`

## Rollout Checklist

- [ ] Run `npm run cennik:perf:gate` on local baseline branch.
- [ ] Run `npm run cennik:perf:gate` on optimized branch.
- [ ] Confirm no regressions in `/cennik` interaction flow:
  - search
  - doctor/category/subcategory filters
  - expand/collapse behavior
  - currency switching
- [ ] Confirm visual parity for card/list views across desktop/mobile breakpoints.
- [ ] Verify p75 INP trend from field telemetry after deployment.
- [ ] If regression is detected, rollback using standard `/cennik` rollout controls and restore previous stable build.

## Suggested Thresholds

- TBT <= 200ms
- Long tasks <= 8
- Longest task <= 100ms
- INP <= 220ms

Thresholds can be tuned through environment variables in CI:

- `CENNIK_MAX_TBT_MS`
- `CENNIK_MAX_LONG_TASKS`
- `CENNIK_MAX_LONGEST_TASK_MS`
- `CENNIK_MAX_INP_MS`
