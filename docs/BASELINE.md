# Phase 1 — Version Control Baseline

**Date:** 2026-06-26
**Baseline tag:** `v2026.06.26-baseline`
**Baseline commit:** `a026327365f8095aae893272f6c709365ee7dd19`
**Branch:** `phase1/platform-foundation`
**Original branch:** `main`

## Purpose

This document records the stable production baseline from which the AMC Platform SaaS transformation begins. Phase 1 must not alter production behavior. All subsequent work branches from this baseline.

## Baseline Commit Details

- **Commit SHA:** `a026327365f8095aae893272f6c709365ee7dd19`
- **Commit message:** `chore: clean lint errors + add graphify knowledge graph`
- **Date:** 2026-06-17 12:49:40 +0200
- **Author:** iblu23

## Rollback Procedure

If a critical issue is detected during Phase 1, restore the baseline with:

```bash
git checkout v2026.06.26-baseline
# or
git checkout phase1/platform-foundation
```

For production rollback, force-deploy the baseline tag:

```bash
# Vercel example
vercel --prod --cwd . --target=production
# Ensure the deployed commit is v2026.06.26-baseline
```

## Branch Protection

During Phase 1, the following protection rules apply to `phase1/platform-foundation`:

- All changes must be made via pull request.
- At least one reviewer approval is required.
- CI must pass: `npm run typecheck`, `npm run lint`, `npm run build`.
- Force push is prohibited.
- Direct commits are prohibited.

## Hotfix Exception

In the event of an urgent production issue while Phase 1 is active:

1. Branch `hotfix/phase1-{description}` from `v2026.06.26-baseline`.
2. Apply the minimal fix.
3. Open a PR to `phase1/platform-foundation` and `main`.
4. Record the hotfix in this file under **Hotfix Log**.

## Hotfix Log

| Date | Hotfix | Commit | Notes |
|------|--------|--------|-------|
| — | — | — | — |

## Notes

- The current working tree on `phase1/platform-foundation` was reset to match `main` at the baseline commit.
- Untracked documents (PDFs, executive summaries, architecture docs) are not part of the baseline; they are planning artifacts.
- Phase 1 deliverables will be committed to this branch.
