# Runtime Optimization Handoff (2026-04-07)

## Executive Summary

This pass introduces low-risk runtime improvements and a reproducible analysis workflow focused on reducing client JavaScript and unnecessary re-renders while preserving feature parity.

Implemented now:

- Reproducible bundle-analysis pipeline with treemap and deep source-map exploration.
- Automated runtime summary generator for baseline vs current comparison.
- Reduced form watcher subscriptions in the admin news editor to cut avoidable render churn.
- Stabilized theme context provider value to reduce context-driven consumer re-renders.
- Phase 2 boundary pass completed for three non-essential client boundaries:
    - `src/components/PageIntroBackground.tsx`
    - `src/components/admin/news-editor/SerpPreview.tsx`
    - `src/components/admin/news-editor/SeoScorePanel.tsx`
    - plus route import tightening in `src/app/[locale]/(marketing)/kontakt/page.tsx`
- Phase 3 pass completed across admin hotspots:
    - `src/components/admin/WebAnalyticsDashboard.tsx` state consolidation + callback stabilization + memoized chart/card rendering
    - `src/components/admin/PatientsManager.tsx` callback stabilization + memoized patient filtering
    - `src/components/admin/local-seo/hooks/useLocalSeoData.ts` decomposition via extracted filter and derived-metrics hooks
- Phase 4 pass completed for admin code-splitting UX and loading quality:
    - `src/components/admin/AdminDashboard.tsx` accessible Suspense fallback and idle-prefetch for heavy tab bundles

Expected impact (initial pass):

- Better visibility into per-chunk and per-route JS cost.
- Lower rerender pressure in editor typing flows.
- Reduced context invalidation fan-out in theme consumers.

---

## Environment and Inputs Confirmed

- Next.js: 16.2.1
- React: 19.2.4
- Routing: App Router
- Data layer: React Query + Zustand + server route handlers
- Auth model: JWT-based modular auth core with security middleware
- Hosting/deploy: Vercel-compatible (Sentry and CI hooks present)
- CI/CD: lint/typecheck/build/test scripts and step10 perf gates available

---

## What Changed

### 1) Bundle Analysis and Reporting

- `package.json`
    - Updated `build:analyze` to output deterministic analyzer artifacts into `.next/analyze`.
    - Updated `analyze` to call `build:analyze`.
    - Added `analyze:deep` for source-map level module visibility.
    - Added `analyze:report` to produce a machine-readable runtime summary.

- `next.config.ts`
    - Enhanced `@next/bundle-analyzer` setup to emit static treemap and stats outputs.
    - Added `ANALYZE_REPORT_DIR` support for deterministic report locations.
    - Added `ANALYZE_DEEP=true` toggle to enable source maps only for deep analysis runs.

- Added `scripts/perf/summarize-runtime-metrics.mjs`
    - Computes total client JS from `.next/static/chunks`.
    - Produces top chunk and top route payload summaries.
    - Supports optional baseline/current inputs for delta reporting.
    - Emits recommendations based on thresholds.

### 2) React Runtime Optimizations

- `src/components/admin/news-editor/NewsArticleEditor.tsx`
    - Replaced many independent `watch('field')` subscriptions with a single `watch()` data source and derived values.
    - This reduces subscription overhead and minimizes unnecessary updates during typing/editing.

- `src/contexts/ThemeConfigContext.tsx`
    - Memoized provider value with `useMemo`.
    - Prevents avoidable re-renders of all context consumers when provider re-renders without value identity changes.

- `src/components/admin/WebAnalyticsDashboard.tsx`
    - Grouped analytics and AI runtime state to reduce update fan-out.
    - Stabilized fetch/export/AI callbacks with `useCallback`.
    - Added memoized chart/card aliases to reduce render churn in heavy dashboard sections.

- `src/components/admin/PatientsManager.tsx`
    - Stabilized data-loading and modal action handlers.
    - Memoized filtered patient list to avoid repeated filtering on unrelated UI updates.

- `src/components/admin/local-seo/hooks/useLocalSeoData.ts`
    - Extracted filters state into `useLocalSeoFiltersState`.
    - Extracted derived list metrics into `useLocalSeoDerivedMetrics`.
    - Preserved existing return API contract used by LocalSeo manager containers.

### 3) Code Splitting and Loading UX

- `src/components/admin/AdminDashboard.tsx`
    - Added an accessible tab fallback (`role=status`, `aria-live=polite`) for Suspense-loaded tabs.
    - Added idle-time prefetch for heavy tabs (`WebAnalyticsDashboard`, `PatientsManager`, `LocalSeoManager`, `NewsManager`) to improve perceived responsiveness.

---

## Baseline and Reproduction Commands

1. Build with analyzer treemap output:

```bash
npm run analyze
```

2. Build with deep source-map analysis:

```bash
npm run analyze:deep
```

3. Generate runtime summary report:

```bash
npm run analyze:report
```

4. Capture field/lab baseline vitals:

```bash
npm run perf:capture-baseline -- --base-url http://127.0.0.1:3000 --routes /,/services,/contact --iterations 3 --device desktop
```

5. Compare current run vs baseline:

```bash
npm run perf:compare-baseline -- --baseline .baseline-snapshots/baseline.json --current .baseline-snapshots/current.json --threshold-percent 10
```

---

## Problematic Components and Migration Backlog

| Component/Area                                            | Why Problematic                                   | Risk   | Suggested Action                                                                | Owner             |
| --------------------------------------------------------- | ------------------------------------------------- | ------ | ------------------------------------------------------------------------------- | ----------------- |
| `src/components/admin/news-editor/NewsArticleEditor.tsx`  | Large form; high subscription/update pressure     | Medium | Continue splitting editor panels with lazy boundaries + localized form contexts | Frontend          |
| `src/components/admin/WebAnalyticsDashboard.tsx`          | Many state atoms and expensive updates            | Medium | Move to reducer/state slice + chart lazy loading                                | Frontend          |
| `src/components/admin/PatientsManager.tsx`                | Dense local state and modal orchestration         | Medium | Consolidate state into reducer and memoized table rows                          | Frontend          |
| `src/components/admin/local-seo/hooks/useLocalSeoData.ts` | Hook handles too many concerns; broad rerenders   | Medium | Split into query/filter/editor/generation hooks                                 | Frontend          |
| `src/contexts/LoadingOverlayContext.tsx`                  | Global update fan-out                             | Medium | Replace broad global usage with route Suspense boundaries where possible        | Frontend/Platform |
| `src/stores/visualStylesStore.ts`                         | Large global store can trigger wide subscriptions | Medium | Introduce selector-only consumption and split slices by domain                  | Frontend          |
| `src/components/Gallery3D.tsx` and 3D dependents          | Heavy runtime libs                                | Medium | Keep deferred, verify only below fold and route-scoped                          | Frontend/Perf     |

---

## Two-to-Four Week Incremental Plan

### Week 1 (Baseline and Gating)

Success criteria:

- Analyzer artifacts generated in CI for main routes.
- Runtime summary JSON committed as artifact.
- Baseline vitals snapshots captured for desktop/mobile.

Work:

- Run `analyze`, `analyze:deep`, `analyze:report` in CI non-blocking mode.
- Freeze baseline metrics and route budgets.

Owner:

- Performance engineer + CI owner.

Decision gate:

- Proceed only if analyzer outputs are reproducible across two runs.

### Week 2 (Server Components and Client Boundary Reduction)

Success criteria:

- Remove non-essential client boundaries in at least 3 medium-impact pages/components.
- No hydration regressions or behavior changes.

Work:

- Audit and remove unnecessary `use client` directives.
- Push fetch/render logic to server where possible.
- Introduce explicit boundary contracts for remaining client islands.

Owner:

- Frontend architect + feature owners.

Decision gate:

- Proceed only with clean typecheck/lint/build and no accessibility regressions.

### Week 2 Status (2026-04-07)

Completed in small PR scope:

- Removed `use client` from `PageIntroBackground` (presentational only, no hooks).
- Removed `use client` from `SerpPreview` (presentational only, no hooks).
- Removed `use client` from `SeoScorePanel` (presentational only, no hooks).
- Replaced dynamic import with static import for `PageIntroBackground` in contact route.

Observed blockers outside this PR:

- Existing global typecheck/lint/build failures unrelated to these files are still present.
- Existing server/client boundary error around `src/hooks/useNews.ts` import trace remains in full build output and should be addressed in the next boundary sprint.

### Week 3 (React and State Optimization)

Success criteria:

- Reduced rerender count in admin heavy flows.
- Stable query key and selector usage in targeted modules.

Work:

- Apply selective memoization (`memo`, `useMemo`, `useCallback`) to proven hotspots.
- Refactor state-heavy components into reducer/slices.
- React Query `select()` and stale/gc tuning by domain freshness.

Owner:

- Frontend + data-layer owner.

Decision gate:

- INP non-regression and successful smoke tests.

Execution plan for Week 3 (small PRs):

1. PR-A: `WebAnalyticsDashboard` state consolidation (reducer + memoized derived values).
2. PR-B: `PatientsManager` local state consolidation and row-level memoization.
3. PR-C: `useLocalSeoData` split into query/filter/editor/generation hooks.

Each PR acceptance gate:

- no API contract changes
- no schema changes
- no accessibility regressions
- `typecheck`, `lint`, and focused route smoke checks pass

### Week 3 Status (2026-04-08)

Completed in implementation scope:

- PR-A implemented: analytics dashboard state/callback/render optimizations.
- PR-B implemented: patients manager callback and filtering optimizations.
- PR-C implemented: local SEO hook decomposition for filters and derived metrics.

### Week 4 (Code Splitting, Validation, Rollout)

Success criteria:

- Measurable client-JS reduction versus baseline.
- No SEO/accessibility/security regressions.

Work:

- Route and component-level dynamic import pass.
- Add fallback UX checks for suspense boundaries.
- Final validation and stakeholder handoff.

Owner:

- Frontend + QA + product owner.

Decision gate:

- Release approval after perf + accessibility + build checks pass.

Execution plan for Week 4:

1. Route-level code splitting pass on largest client-heavy admin modules.
2. Add accessible Suspense fallback UIs for all new lazy boundaries.
3. Run analyzer + baseline compare and publish runtime gains summary.
4. Final stakeholder handoff with rollback checklist.

### Week 4 Status (2026-04-08)

Completed in implementation scope:

- Accessible suspense fallback for lazy admin tabs implemented.
- Idle prefetch for top heavy admin tabs implemented.

Validation note:

- Touched files pass file-level diagnostics.
- Repository-wide gates remain blocked by unrelated pre-existing issues (typecheck/lint/build), tracked in release-readiness notes.

---

## Validation Checklist and Acceptance Criteria

- Feature parity maintained on marketing and admin critical paths.
- Accessibility: keyboard navigation, focus states, and ARIA names preserved.
- SEO integrity: metadata, schema output, and SSR rendering unchanged.
- SSR/hydration correctness validated on touched routes.
- Security posture unchanged (no new sensitive client exposure).
- CI gates pass:

```bash
npm run typecheck
npm run lint
npm run build
npm run test
```

Acceptance criteria:

- Client JS trend shows reduction toward 30-70% target over phased rollout.
- TTI/INP improves or remains stable on monitored routes.
- CLS/LCP do not regress beyond agreed thresholds.

---

## Starter Templates

### next.config.ts (analysis-focused template)

```ts
const analyzeReportsDir = process.env.ANALYZE_REPORT_DIR || '.next/analyze';
const enableDeepAnalyzeSourceMaps = process.env.ANALYZE_DEEP === 'true';

productionBrowserSourceMaps: enableDeepAnalyzeSourceMaps,

// Bundle analyzer options
analyzerMode: 'static';
openAnalyzer: false;
reportFilename: `${analyzeReportsDir}/bundle-treemap.html`;
statsFilename: `${analyzeReportsDir}/bundle-stats.json`;
```

### package.json (scripts template)

```json
{
    "scripts": {
        "analyze": "npm run build:analyze",
        "build:analyze": "ANALYZE=true ANALYZE_REPORT_DIR=.next/analyze next build",
        "analyze:deep": "ANALYZE=true ANALYZE_DEEP=true next build --profile && npx --yes source-map-explorer '.next/static/chunks/*.js' --html .next/analyze/source-map-explorer.html --json .next/analyze/source-map-explorer.json",
        "analyze:report": "node scripts/perf/summarize-runtime-metrics.mjs"
    }
}
```

---

## Before/After Refactor Snippets

### A) Form watch subscription reduction

Before:

```tsx
const title = watch('title');
const slug = watch('slug');
const content = watch('content');
const focusKeyword = watch('seo.focusKeyword');
```

After:

```tsx
const watchAll = watch();
const title = watchAll.title ?? '';
const slug = watchAll.slug ?? '';
const content = watchAll.content ?? '';
const focusKeyword = watchAll.seo?.focusKeyword ?? '';
```

### B) Context value stabilization

Before:

```tsx
const value = { theme, activePresetId };
```

After:

```tsx
const value = useMemo(() => ({ theme, activePresetId }), [theme, activePresetId]);
```

---

## Rollback Procedure

- Revert scripts/config to previous analyzer settings.
- Revert targeted component/context commits.
- Re-run `typecheck`, `lint`, `build`, and smoke routes.
- Disable deep analyze mode by omitting `ANALYZE_DEEP=true`.

---

## Machine-Readable Summary

```json
{
    "date": "2026-04-07",
    "scope": "runtime-optimization-incremental-pass",
    "changes": [
        "bundle-analysis-script-hardening",
        "deep-source-map-analysis-script",
        "runtime-summary-script",
        "news-editor-watch-subscription-reduction",
        "theme-context-value-memoization"
    ],
    "targets": {
        "clientJsReductionPercent": "30-70 phased",
        "webVitals": ["TTI", "INP", "LCP", "CLS"]
    },
    "status": "in-progress-phased"
}
```
