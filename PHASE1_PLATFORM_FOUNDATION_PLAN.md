# Phase 1: Prepare the Platform Foundation

## Comprehensive Project Plan

**Date:** 2026-06-26 | **Project:** AMC Platform SaaS Transformation | **Phase:** 1 of 7
**Objective:** Establish the architectural foundation, stable baseline, and configuration framework required to transform the single-clinic AMC-VISION codebase into a multi-tenant master platform.
**Estimated Duration:** 2-3 weeks (8 engineering days) + validation
**Team:** 1 senior full-stack engineer, 1 DevOps/QA engineer, 1 platform architect

---

## Executive Summary

Phase 1 is the non-destructive foundation phase of the AMC Platform transformation. It does not alter production behavior, database schema, or feature availability. Instead, it:

- Catalogs every hardcoded clinic-specific value in the current codebase.
- Freezes the production version in a dedicated, protected baseline branch.
- Initializes the new `AMC Platform` master repository structure.
- Defines the monorepo layout and standardized folder conventions.
- Drafts governance documentation covering architecture, coding standards, and configuration policies.

This phase produces the stable reference point and the canonical architecture from which all subsequent phases (tenant extraction, multi-tenancy, middleware decomposition, plugin architecture, and template generation) will operate.

---

## Objective 1 — Codebase Audit

### Goal
Audit the current AMC-VISION codebase to identify and catalog all hardcoded AMC-specific values so they can be parameterized in subsequent phases.

### Actionable Tasks

| ID | Task | Owner | Effort | Dependencies |
|----|------|-------|--------|--------------|
| 1.1 | **Initialize audit inventory** | Platform Architect | 0.5d | Baseline branch created |
| 1.2 | **Scan for clinic identifiers** — search for literal strings: `Art Medical Center`, `AMC`, `artmedicalcenter`, `AMC Admin`, `amc@artmedicalcenter.com`, `+48797702401`, `Mariana Langiewicza`, `Szczecin`, `SZZ`, `BER`, `NFZ`, `dr n. med. Artur Śliwiński` | Full-Stack Engineer | 1d | 1.1 |
| 1.3 | **Scan for hardcoded domains and storage** — search for `artmedicalcenter.com`, `*.artmedicalcenter.com`, `cdn.artmedicalcenter.com`, `pub-565505291ace4bbfb86082c8367bf66c.r2.dev` | Full-Stack Engineer | 0.5d | 1.1 |
| 1.4 | **Scan for hardcoded SEO/market data** — catalog `DOCTORS` and `PROCEDURES` arrays in `src/features/seo/services/seoConfig.ts`, `ROUTE_LABELS`, `medicalClinicSchema` in `src/constants/schemas.ts`, `internationalData.ts` | Full-Stack Engineer | 1d | 1.1 |
| 1.5 | **Scan for route slugs and redirects** — catalog Polish filesystem routes (`/zabiegi`, `/cennik`, `/zespol`, `/nasze-centrum`, `/konsultacja`) and English alias duplicates; list all redirects in `next.config.ts` | Full-Stack Engineer | 0.5d | 1.1 |
| 1.6 | **Scan for theme and brand tokens** — catalog `src/data/themePresets.ts` AMC-specific colors, `DESIGN.md` AMC tokens, and `site_settings` theme overrides | Full-Stack Engineer | 0.5d | 1.1 |
| 1.7 | **Scan for environment defaults** — catalog `.env.example` AMC defaults (`NEXT_PUBLIC_SITE_URL`, SMTP, TOTP issuer, WebAuthn RP name) | Full-Stack Engineer | 0.5d | 1.1 |
| 1.8 | **Classify findings by parameterization target** — assign each finding to one of: `tenant.config.json`, `messages/i18n`, `database table`, `build-time config`, `feature flag`, `plugin` | Platform Architect | 1d | 1.2-1.7 |
| 1.9 | **Write audit report** — produce `docs/audits/HARDCODED_VALUES_INVENTORY.md` with file paths, line ranges, current value, proposed extraction target, and risk | Platform Architect | 1d | 1.8 |
| 1.10 | **Review and sign off audit** | QA/Engineering Lead | 0.5d | 1.9 |

### Required Resources

- **Tools:** `ripgrep`, `grep`, `sed`, custom Node.js scanner script, static analysis tool (e.g., `eslint` with custom rules for literal strings), spreadsheet or Notion database.
- **Access:** Read access to all files in `/home/iblu/AMC`, including `.env.example`, `next.config.ts`, `src/features/seo/services/seoConfig.ts`, `src/constants/schemas.ts`, `src/components/international/internationalData.ts`, `src/data/themePresets.ts`, `src/middleware.ts`, `src/db/schema.ts`.
- **Personnel:** 1 senior engineer with deep knowledge of the codebase, 1 architect for classification.

### Potential Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Hidden values in runtime strings or generated code | Medium | High | Run the production build and inspect bundles; add scanner for template literals containing known literals |
| False positives in audit inventory | High | Medium | Require manual classification and owner sign-off before extraction |
| Missing values embedded in binary assets (images, fonts) | Low | Medium | Audit `public/` and `tenant-assets/` directory; flag for Phase 2 asset migration |
| Values duplicated across multiple files with inconsistent formats | High | Medium | Use canonical value normalization in the inventory; track all occurrences |
| Scanning reveals sensitive data (PII) in logs | Medium | High | Redact PII in the audit report; store inventory in access-controlled location |

### Deliverables

- `docs/audits/HARDCODED_VALUES_INVENTORY.md` — full catalog with line references and extraction targets.
- `scripts/audit-hardcoded-values.ts` — reusable scanner script for future audits.
- `.eslint-rules/no-amc-literals.js` — lint rule to prevent new hardcoded AMC literals from entering the codebase.
- Sign-off record from Engineering Lead.

---

## Objective 2 — Version Control Baseline

### Goal
Establish a stable production baseline by freezing the current version and creating a dedicated branch for Phase 1 work.

### Actionable Tasks

| ID | Task | Owner | Effort | Dependencies |
|----|------|-------|--------|--------------|
| 2.1 | **Identify current production commit** — record the exact SHA of the deployed production version | DevOps Engineer | 0.25d | Production access |
| 2.2 | **Create annotated baseline tag** `v2026.06.26-baseline` pointing to production commit | DevOps Engineer | 0.25d | 2.1 |
| 2.3 | **Create protected branch `phase1/platform-foundation`** from the baseline tag | DevOps Engineer | 0.25d | 2.2 |
| 2.4 | **Configure branch protection rules** — require PR review, CI pass (`typecheck`, `lint`, `build`), no force push, no direct push | DevOps Engineer | 0.5d | 2.3 |
| 2.5 | **Document baseline contents** — create `docs/BASELINE.md` with commit SHA, deployed date, known production issues, and rollback procedure | DevOps Engineer | 0.5d | 2.2 |
| 2.6 | **Notify all stakeholders** — inform team, CI, and mesh orchestrators that `phase1/platform-foundation` is the canonical Phase 1 branch | Project Manager | 0.25d | 2.4 |
| 2.7 | **Set up CI for Phase 1 branch** — ensure all PRs trigger `npm run typecheck`, `npm run lint`, `npm run build` | DevOps Engineer | 0.5d | 2.4 |
| 2.8 | **Archive legacy branch naming convention** — document that legacy feature branches must branch from `phase1/platform-foundation` during Phase 1 | Platform Architect | 0.25d | 2.6 |

### Required Resources

- **Tools:** Git CLI, GitHub/GitLab branch protection UI, CI/CD pipeline configuration.
- **Access:** Repository admin rights, production deployment history, CI configuration.
- **Personnel:** 1 DevOps engineer, 1 project manager.

### Potential Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Production commit is not cleanly tagged or identifiable | Low | High | Cross-check deployment logs and Vercel build history |
| Branch protection misconfiguration blocks urgent hotfixes | Low | Medium | Define hotfix procedure allowing temporary override with post-hoc review |
| CI pipeline does not pass on baseline | Medium | High | Fix only CI/environment issues on Phase 1 branch; never modify production code to satisfy CI unless the fix is a true CI-only issue |
| Multiple team members continue working on `main` | Medium | High | Communicate freeze; consider temporary merge freeze on `main` or require PRs to target `phase1/platform-foundation` |

### Deliverables

- Git tag `v2026.06.26-baseline` on production commit.
- Protected branch `phase1/platform-foundation`.
- `docs/BASELINE.md` with rollback procedure.
- CI configured and passing on Phase 1 branch.
- Stakeholder notification log.

---

## Objective 3 — Repository Architecture

### Goal
Design and initialize the new AMC Platform master repository structure that supports a multi-tenant, plugin-capable, monorepo-based codebase.

### Actionable Tasks

| ID | Task | Owner | Effort | Dependencies |
|----|------|-------|--------|--------------|
| 3.1 | **Define repository boundary** — decide which code is platform core vs. AMC client-specific vs. plugin | Platform Architect | 1d | Audit complete |
| 3.2 | **Design root directory layout** — create `src/`, `packages/`, `plugins/`, `tenant-assets/`, `docs/`, `scripts/`, `config/`, `tests/` | Platform Architect | 1d | 3.1 |
| 3.3 | **Create directory skeleton** in `phase1/platform-foundation` branch | Full-Stack Engineer | 0.5d | 3.2 |
| 3.4 | **Move existing `src/` into new skeleton** — preserve git history; do not move legacy `src/pages/` or Vite remnants | Full-Stack Engineer | 1d | 3.3 |
| 3.5 | **Create `packages/` workspace** — `plugin-sdk`, `platform-config` (shared types and Zod schemas) | Full-Stack Engineer | 1d | 3.3 |
| 3.6 | **Create `plugins/` directory** with `README.md` and `.gitkeep` per plugin slot | Full-Stack Engineer | 0.5d | 3.3 |
| 3.7 | **Create `tenant-assets/amc/` directory** for AMC-specific public assets | Full-Stack Engineer | 0.25d | 3.3 |
| 3.8 | **Initialize `docs/` governance structure** — `docs/architecture/`, `docs/standards/`, `docs/audits/`, `docs/runbooks/` | Platform Architect | 0.5d | 3.2 |
| 3.9 | **Update package manager workspace config** — `pnpm-workspace.yaml` (or `workspaces` in `package.json`) | DevOps Engineer | 0.5d | 3.5 |
| 3.10 | **Verify build, lint, and typecheck still pass after restructure** | QA Engineer | 1d | 3.4-3.9 |

### Proposed Master Repository Structure

```
AMC-Platform/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml
│   │   └── sync-template.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── ai-config/
│   └── (canonical agent rules, kept in sync)
├── config/
│   └── runtime.json                 # Mesh-wide runtime defaults
├── docs/
│   ├── architecture/
│   │   ├── OVERVIEW.md
│   │   ├── TENANCY.md
│   │   ├── PLUGINS.md
│   │   └── API.md
│   ├── standards/
│   │   ├── CODING_STANDARDS.md
│   │   ├── COMMIT_CONVENTIONS.md
│   │   └── CONFIGURATION_POLICY.md
│   ├── audits/
│   │   └── HARDCODED_VALUES_INVENTORY.md
│   └── runbooks/
│       ├── BASELINE_ROLLBACK.md
│       └── ONBOARDING.md
├── packages/
│   ├── plugin-sdk/                  # Plugin manifest types, hooks, helpers
│   └── platform-config/             # TenantConfig Zod schemas, shared types
├── plugins/
│   ├── .gitkeep
│   └── README.md                    # Plugin development guide
├── public/                          # Generic platform fallbacks only
├── scripts/
│   ├── audit-hardcoded-values.ts
│   ├── seed-tenant.ts
│   ├── migrate-amc-to-tenant.ts
│   └── sync-template.ts
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── [locale]/
│   │   │   ├── (admin)/
│   │   │   └── (marketing)/
│   │   ├── i18n/
│   │   └── providers/
│   ├── components/
│   ├── config/                      # Tenant config loader, schema, defaults
│   ├── constants/                   # To be refactored; no new hardcoded values
│   ├── contexts/
│   ├── data/                        # Generic data templates; AMC-specific values removed
│   ├── db/
│   ├── design-system/
│   ├── features/
│   ├── hooks/
│   ├── lib/                         # Shared utilities, logging, error handling
│   ├── middleware/                  # To be populated in Phase 3
│   ├── plugins/                     # Plugin registry and slot loader
│   ├── server/
│   │   ├── adapters/
│   │   ├── context/                 # Tenant context
│   │   ├── controllers/
│   │   ├── dto/
│   │   ├── events/
│   │   ├── repositories/
│   │   ├── security/
│   │   ├── services/
│   │   └── compliance/
│   ├── stores/
│   └── types/
├── tenant-assets/
│   └── amc/                         # AMC-specific logos, images, fonts
├── tenant.config.json               # AMC tenant configuration overlay
├── .env.example                     # Placeholder defaults only
├── .gitignore
├── next.config.ts
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
└── README.md
```

### Required Resources

- **Tools:** Git, pnpm/yarn workspaces, TypeScript project references, Node.js.
- **Access:** Repository write access, CI configuration.
- **Personnel:** 1 architect, 1 full-stack engineer, 1 DevOps engineer.

### Potential Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Restructure breaks import paths or build tooling | High | High | Make no code changes during the move; run full build after each move batch |
| Loss of git history for moved files | Low | Medium | Use `git mv` and preserve history; avoid large rewrites |
| Legacy `src/pages/` and Vite code are accidentally promoted | Low | High | Explicitly exclude legacy paths; document them as deprecated |
| Workspace tooling conflicts with existing Next.js config | Medium | High | Test workspace resolution with `pnpm install`, `next build`, and `tsc --noEmit` |
| Over-engineering the repository structure | Medium | Medium | Keep Phase 3 minimal; defer plugin code to Phase 5; only create directories and placeholder files |

### Deliverables

- Directory skeleton committed to `phase1/platform-foundation`.
- `README.md` explaining the repository structure and migration purpose.
- `packages/plugin-sdk/` and `packages/platform-config/` initialized with package.json and tsconfig.
- `tenant-assets/amc/` initialized.
- Build, lint, and typecheck passing.

---

## Objective 4 — Monorepo Strategy

### Goal
Define the monorepo layout, including directory hierarchy, workspace boundaries, and standardized folder conventions.

### Actionable Tasks

| ID | Task | Owner | Effort | Dependencies |
|----|------|-------|--------|--------------|
| 4.1 | **Select monorepo tooling** — confirm `pnpm` workspaces + Turborepo (or pnpm built-in filtering) | Platform Architect | 0.5d | 3.9 |
| 4.2 | **Define package boundaries** — `src/` is the main Next.js app; `packages/plugin-sdk/` is shared plugin types; `packages/platform-config/` is shared tenant config | Platform Architect | 0.5d | 4.1 |
| 4.3 | **Define plugin boundary convention** — every plugin lives in `plugins/{plugin-id}/` with `manifest.ts`, `routes/`, `components/`, `hooks/`, `services/`, `migrations/` | Platform Architect | 0.5d | 4.2 |
| 4.4 | **Create `turbo.json`** with pipelines for `lint`, `typecheck`, `build`, `test` | DevOps Engineer | 0.5d | 4.1 |
| 4.5 | **Standardize naming conventions** — document PascalCase components, `use*` hooks, kebab-case files, API routes in `src/app/api/**/route.ts`, Express in `server/routes` | Platform Architect | 0.5d | 4.3 |
| 4.6 | **Create `packages/plugin-sdk/src/index.ts`** with `PluginManifest` interface, `SLOTS` constant, and helper types | Full-Stack Engineer | 1d | 4.2 |
| 4.7 | **Create `packages/platform-config/src/index.ts`** with `TenantConfig` type and Zod schema placeholder | Full-Stack Engineer | 1d | 4.2 |
| 4.8 | **Create `scripts/` conventions** — all scripts are TypeScript, run via `tsx`, accept `--tenant` flag, log to `lib/logger` | Full-Stack Engineer | 0.5d | 4.5 |
| 4.9 | **Document monorepo decisions** — `docs/architecture/MONOREPO.md` | Platform Architect | 1d | 4.4-4.8 |
| 4.10 | **Validate monorepo build** — `pnpm install`, `pnpm run build`, `pnpm run lint`, `pnpm run typecheck` pass across all workspaces | QA Engineer | 1d | 4.6-4.9 |

### Monorepo Layout Decision

**Tooling:** `pnpm` workspaces + `turbo` (Turborepo) for task orchestration.

**Workspace packages:**

| Workspace | Path | Responsibility |
|-----------|------|----------------|
| `amc-platform` | `src/` | Main Next.js 15 application (App Router only) |
| `@amc-platform/plugin-sdk` | `packages/plugin-sdk/` | Shared plugin manifest types, slot registry, hook helpers |
| `@amc-platform/platform-config` | `packages/platform-config/` | `TenantConfig` types, Zod schemas, defaults, validation helpers |

### Required Resources

- **Tools:** pnpm, Turbo, TypeScript project references.
- **Access:** npm registry or private registry for publishing shared packages.
- **Personnel:** 1 architect, 1 DevOps engineer.

### Potential Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Turbo cache invalidation issues | Medium | Medium | Configure remote cache only after CI setup; start with local cache |
| Circular dependencies between `packages/platform-config` and `src/config` | Medium | High | Keep `platform-config` free of app-specific imports; only types and schemas |
| Inconsistent package versioning | Low | Medium | Use `workspace:*` protocol; pin external dependencies in root |
| Plugin SDK becomes a dumping ground | Medium | Medium | Strictly limit SDK to manifest types, slot keys, and utility types |
| Monorepo slows down CI | Medium | Medium | Use affected filters (`turbo run build --filter=...[origin/main]`) |

### Deliverables

- `pnpm-workspace.yaml` and `turbo.json` committed.
- `packages/plugin-sdk/` and `packages/platform-config/` with initial exports.
- `docs/architecture/MONOREPO.md` with layout, boundaries, and conventions.
- All CI checks passing across workspaces.

---

## Objective 5 — Governance Documentation

### Goal
Draft formal documentation covering the new system architecture and enforced coding standards.

### Actionable Tasks

| ID | Task | Owner | Effort | Dependencies |
|----|------|-------|--------|--------------|
| 5.1 | **Draft architecture overview** — `docs/architecture/OVERVIEW.md` describing the platform's edge, app, service, data, and plugin layers | Platform Architect | 1.5d | 3.2 |
| 5.2 | **Draft tenancy architecture** — `docs/architecture/TENANCY.md` with shared-database, row-level isolation, tenant resolution, and context propagation | Platform Architect | 1.5d | 5.1 |
| 5.3 | **Draft plugin architecture** — `docs/architecture/PLUGINS.md` with manifest, registry, slots, event bus, and lifecycle | Platform Architect | 1.5d | 5.1 |
| 5.4 | **Draft API architecture** — `docs/architecture/API.md` with route conventions, response envelope, versioning, DTOs, and error handling | Platform Architect | 1d | 5.1 |
| 5.5 | **Draft coding standards** — `docs/standards/CODING_STANDARDS.md` covering TypeScript strictness, component structure, server vs. client components, imports, and testing | Platform Architect | 1.5d | 5.1 |
| 5.6 | **Draft configuration policy** — `docs/standards/CONFIGURATION_POLICY.md` defining what must be configurable, configuration hierarchy, and validation rules | Platform Architect | 1d | 5.2 |
| 5.7 | **Draft commit and branch conventions** — `docs/standards/COMMIT_CONVENTIONS.md` with branch naming, commit format, PR template, and merge rules | DevOps Engineer | 0.5d | 5.5 |
| 5.8 | **Draft security and compliance guidelines** — `docs/standards/SECURITY_GUIDELINES.md` covering input validation, PII redaction, tenant isolation, and GDPR/HIPAA | Platform Architect | 1d | 5.2 |
| 5.9 | **Create PR template** enforcing architecture and standards checklist | DevOps Engineer | 0.5d | 5.7 |
| 5.10 | **Review and finalize governance docs** — engineering team review, feedback incorporation, final sign-off | Project Manager | 1d | 5.8 |

### Key Governance Principles

- **Server Components by default.** Client Components only when necessary.
- **Configuration over coding.** No clinic-specific values in source files.
- **Strict TypeScript.** No `any` except in extreme cases with explicit justification.
- **No new ORMs.** PostgreSQL via Drizzle only; SQL migrations in `src/db/migrations/`.
- **Tenant context propagation.** Every request must resolve tenant before business logic runs.
- **Security-first.** Input validation, output sanitization, PII redaction, least privilege.
- **Backward compatibility.** No production-breaking changes in Phase 1.
- **Mandatory validation gates.** `npm run typecheck`, `npm run lint`, `npm run build` before every merge.

### Required Resources

- **Tools:** Markdown editor, diagram tool (Mermaid), GitHub/GitLab wiki or docs.
- **Access:** Documentation repository or docs folder.
- **Personnel:** 1 platform architect, 1 engineering lead, 1 project manager.

### Potential Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Documentation becomes stale quickly | High | Medium | Document decisions as code where possible; schedule doc review at each phase gate |
| Standards are too prescriptive and slow development | Medium | Medium | Keep standards minimal and enforceable via CI; review after first sprint |
| Governance docs not adopted by team | Medium | High | Make PR template and CI checks enforce the standards; require sign-off |
| Conflicting guidance from existing `AMC_EXECUTIVE_SUMMARY.md` | Medium | Medium | Reference existing docs and explicitly note where new governance supersedes legacy guidance |
| Docs not reviewed by all stakeholders | Medium | Medium | Schedule review meeting; assign owners to each doc |

### Deliverables

- `docs/architecture/OVERVIEW.md`
- `docs/architecture/TENANCY.md`
- `docs/architecture/PLUGINS.md`
- `docs/architecture/API.md`
- `docs/standards/CODING_STANDARDS.md`
- `docs/standards/CONFIGURATION_POLICY.md`
- `docs/standards/COMMIT_CONVENTIONS.md`
- `docs/standards/SECURITY_GUIDELINES.md`
- `.github/PULL_REQUEST_TEMPLATE.md`
- Signed-off governance document index.

---

## 21-System Mesh Alignment

Phase 1 primarily engages the **Infrastructure** and **Cognitive** clusters:

| Cluster | Systems | Phase 1 Contribution |
|---------|---------|------------------------|
| **Infrastructure** | S4 Logging, S5 Validation, S8 Security, S10 CWV, S18 Analytics, S19 Deployment | Establishes tenant-aware logging schema, validation gates, security baseline, and deployment branch strategy |
| **Cognitive** | S1 Tool Wrapping, S2 Skill Registry, S6 Prompt Templating, S7 Memory | Catalogs hardcoded values; prepares skill registry for per-tenant feature activation; scopes prompt templates for clinic variables |
| **Growth** | S9 SEO, S13 E-E-A-T, S14 Structured Data, S20 Trust Signals | Documents how SEO, schema, and trust signals will become tenant-driven in Phase 2 |
| **Polish** | S16 Brand Consistency | Defines theme factory architecture and design-token governance |
| **Orchestrator** | S21 Final Polish | Sets completion gates and quality standards for Phase 1 deliverables |

---

## Phase 1 Schedule Summary

| Week | Objectives | Key Milestones |
|------|------------|----------------|
| **Week 1** | Objective 1 (Audit), Objective 2 (Baseline) | Inventory complete, baseline tag and branch created, CI configured |
| **Week 2** | Objective 3 (Repository Architecture), Objective 4 (Monorepo) | Directory skeleton, packages, workspaces, build passing |
| **Week 3** | Objective 5 (Governance) | Architecture and standards docs finalized, PR template active, team sign-off |

---

## Phase 1 Exit Criteria

Before advancing to Phase 2 (Configuration Extraction), the following must be true:

1. **Audit** — `docs/audits/HARDCODED_VALUES_INVENTORY.md` is complete, reviewed, and signed off.
2. **Baseline** — `v2026.06.26-baseline` tag exists and `phase1/platform-foundation` branch is protected and CI-green.
3. **Repository** — New master structure is committed, build/lint/typecheck pass, and no legacy code was promoted.
4. **Monorepo** — `pnpm` workspaces and `turbo` are configured; shared packages are importable from the main app.
5. **Governance** — All architecture and standards documents are finalized and approved by engineering leadership.
6. **No production behavior changes** — Phase 1 must be strictly additive or organizational; no functional changes to AMC production.

---

## Next Phase Preview

**Phase 2: Configuration Extraction** will use the inventory from Phase 1 to:

- Create `tenant.config.json` for AMC.
- Build `src/config/tenant.ts` + `tenant.schema.ts` + `defaults.ts`.
- Extract hardcoded values from `seoConfig.ts`, `schemas.ts`, `internationalData.ts`, `next.config.ts`, and `.env.example`.
- Move doctors and procedures to database tables.
- Move route labels to `messages/*.json`.
- Create `isFeatureEnabled` helper.

---

*Plan version: 1.0 | 26 June 2026 | Aligned with `SAAS_ARCHITECTURE_ANALYSIS.md` and `AMC_EXECUTIVE_SUMMARY.md`*
