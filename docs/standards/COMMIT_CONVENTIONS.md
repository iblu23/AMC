# AMC Platform — Commit & Branch Conventions

## Branches

| Pattern | Purpose |
|---------|---------|
| `main` | Production branch; frozen during Phase 1 |
| `phase1/platform-foundation` | Phase 1 canonical branch |
| `feature/phase1-*` | Feature branches for Phase 1 work |
| `hotfix/phase1-*` | Urgent fixes branching from baseline tag |
| `docs/phase1-*` | Documentation-only changes |

## Commit Format

```
phase1(scope): short imperative summary

- Bullet describing the change
- Bullet describing the impact
```

Examples:

```
phase1(audit): add hardcoded-value scanner and inventory report

- Add scripts/audit-hardcoded-values.ts
- Generate docs/audits/HARDCODED_VALUES_INVENTORY.md
```

```
phase1(monorepo): add plugin-sdk and platform-config packages

- Add pnpm-workspace.yaml
- Add turbo.json pipelines
- Add shared TenantConfig Zod schema
```

## Merge Rules

- All changes must be made via pull request.
- At least one reviewer approval required.
- CI must pass: `npm run lint`, `npm run typecheck`, `npm run build`.
- Force push is prohibited.
- Direct commits to `main` and `phase1/platform-foundation` are prohibited.

## Hotfix Exception

For urgent production issues while Phase 1 is active:

1. Branch from `v2026.06.26-baseline`.
2. Apply minimal fix.
3. Open PR to `phase1/platform-foundation` and `main`.
4. Record the hotfix in `docs/BASELINE.md`.

## PR Template

See `.github/PULL_REQUEST_TEMPLATE.md`.
