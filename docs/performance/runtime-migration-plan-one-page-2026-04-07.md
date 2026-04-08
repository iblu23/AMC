# Runtime Migration Plan (One Page)

## Objective

Reduce client-side JavaScript and rerender overhead while preserving feature parity, accessibility, and SEO.

## Timeline

2-4 weeks, phased and reversible.

## Current Status

- Phase 2 boundary pass complete (small PR):
    - removed non-essential client directives from:
        - `src/components/PageIntroBackground.tsx`
        - `src/components/admin/news-editor/SerpPreview.tsx`
        - `src/components/admin/news-editor/SeoScorePanel.tsx`
    - updated `src/app/[locale]/(marketing)/kontakt/page.tsx` to statically import `PageIntroBackground`
- Global repo validation still blocked by unrelated pre-existing issues; this PR introduces no new errors in touched files.
- Phase 3 optimization pass complete:
    - `src/components/admin/WebAnalyticsDashboard.tsx` optimized (state/callback/render memoization)
    - `src/components/admin/PatientsManager.tsx` optimized (callback and list memoization)
    - local SEO data hook decomposed into focused sub-hooks while preserving existing API
- Phase 4 code-splitting polish complete:
    - `src/components/admin/AdminDashboard.tsx` now has accessible tab fallback + idle prefetch for heavy tabs

## Milestones

1. Baseline and instrumentation (Week 1)

- Owner: Performance + DevEx
- Deliverables: analyzer artifacts, baseline vitals snapshots, runtime summary JSON
- Gate: reproducible output across two runs

2. Server-component migration pass (Week 2)

- Owner: Frontend platform
- Deliverables: audited `use client` boundaries, migrated server-safe components
- Gate: hydration and a11y smoke pass

3. React/state optimization pass (Week 3)

- Owner: Frontend feature teams
- Deliverables: stabilized props/context, reduced broad subscriptions, selective query/store optimization
- Gate: no INP regression

Week 3 backlog split into small PRs:

- PR-A: `WebAnalyticsDashboard` reducer migration + memoized heavy selectors
- PR-B: `PatientsManager` state consolidation + memoized table/list rows
- PR-C: `useLocalSeoData` hook decomposition into focused hooks

4. Code splitting and release validation (Week 4)

- Owner: Frontend + QA + Product
- Deliverables: lazy boundaries for heavy modules, final performance report, release checklist
- Gate: typecheck/lint/build/test + perf acceptance

Week 4 closure criteria:

- Analyzer reports produced and compared against frozen baseline
- Route-level split points landed for top heavy bundles
- Accessibility-safe Suspense fallbacks in place
- Rollback checklist validated in release notes

Closure status:

- Route-level/lazy split points: complete for admin tabs in current scope
- Accessible fallback: complete
- Rollback checklist: documented in release-readiness handoff

## Risk Mitigation

- Change in small PRs by area (editor, contexts, dashboards, 3D routes).
- Keep fallback UX for all lazy boundaries.
- Roll back by feature flag or commit-level revert.
- Avoid API contract and schema changes in this track.

## Acceptance Criteria

- Client JS trending down toward 30-70% target over phased rollout.
- TTI/INP improved or non-regressed on key routes.
- CLS and LCP non-regressed.
- Accessibility and SEO checks pass.

## Commands

```bash
npm run analyze
npm run analyze:deep
npm run analyze:report
npm run perf:capture-baseline -- --base-url http://127.0.0.1:3000 --routes /,/services,/contact --iterations 3
npm run typecheck && npm run lint && npm run build && npm run test
```
