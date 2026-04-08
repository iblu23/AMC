# CI/CD Performance Gates

## Budgets

### Bundle budgets (gzipped)

- Initial bundle: <= 300 KB
- Total client bundle: <= 700 KB

### Web Vitals budgets

- LCP p75: <= 2500 ms
- FID p75: <= 100 ms
- CLS p75: <= 0.1

### Optional GPU budgets

- Memory: <= 200 MB
- FPS: >= 60

## PR Gating Rules

A pull request fails when any of these conditions are met:

1. Bundle budget violation
2. Web Vitals budget violation
3. Regression vs baseline in performance/baseline.json above maxIncreasePercent
4. Missing required audit report files

## Baseline Policy

Canonical baseline file:

- performance/baseline.json

Runtime mirror for dashboard rendering:

- public/performance/baseline.json

Controlled update process:

1. Run CI or local checks to generate reports:
    - npm run build
    - npm run analyze
    - npm run size-check
    - npm run perf:check
2. Update baseline only with approval flag:
    - npm run baseline-update -- --approve
3. Commit both updated baseline files and open PR
4. Require reviewer sign-off from performance owner before merge

## Failure Messages

Gate scripts emit explicit failure details with:

- Failed metric
- Actual value
- Threshold value
- Baseline delta percentage

Example:

- LCP p75 2720ms exceeded 2500ms
- Total bundle regressed by 13.6% (baseline 700KB)

## Artifact Structure

Artifacts uploaded per run:

- .next/analyze
- .lighthouseci
- performance/reports/bundle-budget-report.json
- performance/reports/lighthouse-webvitals-report.json
- performance/reports/latest-gate-summary.json
- public/performance/latest-gate-summary.json

Retention:

- Matrix artifacts: 14 days
- Performance gate audit artifacts: 30 days

## Commands

Local:

```bash
npm ci
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run analyze
npm run size-check
npm run start -- --port 3001
npx lhci collect --url="http://127.0.0.1:3001" --numberOfRuns=3 --settings.chromeFlags="--no-sandbox --headless" --settings.preset=desktop
npm run perf:check
```

CI:

- Triggered automatically on pull_request and push to main via .github/workflows/ci.yml

## How To Fix Violations

1. Bundle too large
    - Move non-critical modules behind dynamic import
    - Reduce third-party client dependencies
    - Shift logic to server components where possible
2. LCP too high
    - Prioritize hero asset
    - Inline critical styles
    - Reduce render-blocking scripts
3. FID too high
    - Split long tasks
    - Defer heavy hydration and non-critical handlers
4. CLS too high
    - Reserve fixed dimensions for media and skeletons
    - Avoid late layout shifts from async content

## Security and Secrets

- Do not store credentials in workflow files
- Use repository secrets for deployment-only flows
- CI performance checks rely only on local build/runtime and no production secrets

## Pre-merge Checklist

1. Lint, typecheck, tests, and build passed on matrix
2. Bundle and perf gates are pass
3. Artifact review completed:
    - latest-gate-summary.json
    - bundle-budget-report.json
    - lighthouse-webvitals-report.json
4. If baseline changed:
    - baseline update command used with approval flag
    - baseline delta reviewed and approved
5. Dashboard payload generated:
    - public/performance/latest-gate-summary.json
