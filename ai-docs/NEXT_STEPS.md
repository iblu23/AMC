# AMC Platform - Next Steps Documentation

**Generated:** 2026-03-22  
**Version:** 2026.03.22-v5  
**Status:** Active Action Roadmap (Enhanced with Gap Analysis)

---

## Purpose

This document now tracks only open work, follow-up items, and active delivery priorities.

Completed work has been moved to [COMPLETED_WORK.md](./COMPLETED_WORK.md).

---

## How to Use This Document

| Symbol | Meaning                         |
| ------ | ------------------------------- |
| 🔴     | High risk / Blocker             |
| 🟡     | Medium risk / Needs attention   |
| 🟢     | Low risk / On track             |
| ⏳     | Blocked / Waiting on dependency |
| ✅     | Complete                        |
| 📋     | In progress / Not started       |

---

## Quick Status Board

| Priority | Area                             | Owner | Risk | Target Date | Progress |
| -------- | -------------------------------- | ----- | ---- | ----------- | -------- |
| P0       | Platform reliability (NEW)       | TBD   | �    | 2026-03-29  | ✅       |
| P1       | Security monitoring              | TBD   | 🟢   | 2026-04-05  | 📋       |
| P2       | Architecture stabilization       | TBD   | 🟡   | 2026-04-19  | 📋       |
| P3       | Feature completion               | TBD   | 🟢   | 2026-04-15  | 📋       |
| P4       | Performance & quality            | TBD   | 🟡   | 2026-04-30  | 📋       |
| P5       | Accessibility & compliance (NEW) | TBD   | 🔴   | 2026-05-15  | 📋       |

> **Note:** Assign specific owners (e.g., "Backend Team", "Frontend Team", "Security Team", "DevOps") before execution.

---

## Executive Summary

The platform has completed the major March 2026 security remediation, the P0 platform reliability milestone (health endpoints, Sentry, env validation), and several major feature deliveries. Additional auth hardening has been committed: MFA support, Argon2 password hashing, strict snake_case schema normalization, and migration governance. The remaining work is concentrated in five areas:

1. ~~**Platform reliability**~~ — ✅ **COMPLETE** (health endpoints, Sentry, env validation, `.env.production.example`)
2. Security monitoring follow-through and operationalization
3. Architecture consolidation and server-layer standardization (Drizzle migration in progress)
4. Feature completion for SEO, patient content, news editing, and chatbot safety
5. Performance and quality improvements around Lighthouse, bundle size, and regression coverage (auth tests added)
6. **Accessibility and compliance** — WCAG AA enforcement, GDPR completeness, CI hardening

### Current Platform Scale

| Metric               | Count |
| -------------------- | ----- |
| API Route Files      | 183+  |
| Runtime Dependencies | 59    |
| Dev Dependencies     | 64    |
| Domain Modules       | 8     |
| Server Services      | 25+   |
| Server Repositories  | 17+   |
| Security Modules     | 11    |
| Performance Modules  | 22    |
| Custom Hooks         | 30+   |
| Admin Components     | 45+   |
| Marketing Routes     | 30+   |
| Country Market Pages | 15    |

---

## Active Priorities

| Priority | Area                     | Goal                                                                      | Status      | Risk | Dependencies |
| -------- | ------------------------ | ------------------------------------------------------------------------- | ----------- | ---- | ------------ |
| P0       | Platform reliability     | Health endpoint, centralized env validation, startup safety               | ✅ Complete | 🟢   | None         |
| P1       | Security monitoring      | Turn completed hardening into automated monitoring and review loops       | In progress | 🟢   | P0           |
| P2       | Feature polish           | Close remaining gaps in SEO, patient content, news editor, and chatbot    | In progress | 🟢   | P1           |
| P3       | Performance and quality  | Improve Lighthouse, reduce bundle size, expand regression coverage        | In progress | 🟡   | P2           |
| P4       | Architecture             | Align SEO/content modules and route patterns with domain-driven structure | Planned     | 🟡   | P3           |
| P5       | Accessibility/compliance | WCAG AA, GDPR completeness, CI security gates                             | Planned     | 🔴   | P1           |

### Priority Dependencies

```
P0 (Reliability) → P1 (Security) → P2 (Features) → P3 (Performance) → P4 (Architecture)
    │                 │                                                     │
    └─────────────────┴─── P5 (Accessibility/Compliance) ──────────────────┘
                                        ↓
                                   Production
```

**Execution Rule:** Each priority should achieve stability (≥80% criteria checked) before the next priority receives focus. Critical blocks escalate immediately.

---

## Priority 0: Platform Reliability (NEW — Gap Analysis)

**Owner:** DevOps/Backend  
**Target Date:** 2026-03-29  
**Effort:** Small-Medium (S-M)  
**Risk Level:** � Low (✅ COMPLETE)

> All 8 reliability tasks were delivered in commit e53ed53 (2026-03-22). This priority is fully resolved.

### Health & Readiness

| #   | Task                                                                                   | Effort | Dependencies | Verification                      | Status            |
| --- | -------------------------------------------------------------------------------------- | ------ | ------------ | --------------------------------- | ----------------- |
| 0.1 | Create `/api/health` liveness endpoint (DB connectivity, memory, uptime)               | S      | None         | `curl /api/health` returns 200    | ✅ Done (e53ed53) |
| 0.2 | Create `/api/health/ready` readiness check (Neon pool, Redis if used, critical config) | S      | 0.1          | Load balancer health check passes | ✅ Done (e53ed53) |

### Centralized Environment Validation

| #   | Task                                                                                              | Effort | Dependencies | Verification                       | Status            |
| --- | ------------------------------------------------------------------------------------------------- | ------ | ------------ | ---------------------------------- | ----------------- |
| 0.3 | Create `src/server/config/env.ts` with Zod schema validating all required env vars at startup     | M      | None         | App fails fast on missing vars     | ✅ Done (e53ed53) |
| 0.4 | Enforce minimum secret length (JWT_SECRET ≥ 32 chars, ENCRYPTION_KEY ≥ 32 chars)                  | S      | 0.3          | Startup rejects weak secrets       | ✅ Done (e53ed53) |
| 0.5 | Validate GDPR DPO email (`GDPR_DPO_EMAIL`) is present in production (legal requirement per audit) | S      | 0.3          | `.env.production.example` complete | ✅ Done (e53ed53) |
| 0.6 | Create `.env.production.example` documenting all production-required vars                         | S      | 0.3          | File exists, matches Zod schema    | ✅ Done (e53ed53) |

### Sentry / Error Tracking Activation

| #   | Task                                                                      | Effort | Dependencies | Verification                     | Status            |
| --- | ------------------------------------------------------------------------- | ------ | ------------ | -------------------------------- | ----------------- |
| 0.7 | Configure `SENTRY_DSN` and initialize Sentry SDK (currently DSN is blank) | S      | None         | Error events appear in dashboard | ✅ Done (e53ed53) |
| 0.8 | Add source map upload to build pipeline for production stack traces       | S      | 0.7          | Sentry shows unminified traces   | ✅ Done (e53ed53) |

### Risks & Mitigations

| Risk                                         | Impact | Mitigation                                        |
| -------------------------------------------- | ------ | ------------------------------------------------- |
| R0.1: Env validation breaks existing deploys | High   | Add validation in warning mode first, then strict |
| R0.2: Health endpoint exposes internal state | Medium | Return only status booleans, no version/env info  |

### Reliability Completion Criteria

- [x] 0.1 Health endpoint exists and returns structured JSON ✅
- [x] 0.2 Readiness endpoint exists with DB/config checks ✅
- [x] 0.3 Startup validates all critical env vars via Zod ✅
- [x] 0.4 Minimum secret length enforced ✅
- [x] 0.5 GDPR DPO email enforced in production ✅
- [x] 0.6 `.env.production.example` created and maintained ✅
- [x] 0.7 Error tracking is live with real DSN ✅
- [x] 0.8 Source maps uploaded to Sentry in build pipeline ✅

> **P0 COMPLETE** — All 8 reliability tasks delivered in commit e53ed53 (2026-03-22).

### Key Files

- `src/server/config/env.ts` ✅ (new — centralized Zod env validation)
- `src/app/api/health/route.ts` ✅ (new — liveness endpoint)
- `src/app/api/health/ready/route.ts` ✅ (new — readiness endpoint)
- `.env.production.example` ✅ (new — production env documentation)
- `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts` ✅ (new — Sentry SDK)
- `src/app/global-error.tsx` ✅ (new — global error boundary with Sentry)
- `src/server/security/authEnv.ts` (existing partial env validation — superseded by env.ts)
- `src/server/security/startupConfigValidation.ts` (existing startup checks)
- `src/lib/runtimeEnv.ts` (existing runtime env helper)

---

## Priority 1: Security Follow-Through

**Owner:** Security/DevOps  
**Target Date:** 2026-04-05  
**Effort:** Medium (M)  
**Risk Level:** 🟢 Low

### Rate Limiting and Endpoint Monitoring

| #   | Task                                                                                            | Effort | Dependencies | Verification                  |
| --- | ----------------------------------------------------------------------------------------------- | ------ | ------------ | ----------------------------- |
| 1.1 | Add a metrics dashboard for `429` rates and per-endpoint tuning by traffic profile              | M      | None         | Dashboard URL in ops docs     |
| 1.2 | Add observability for rate-limit events (429 counts, top IP buckets, top constrained endpoints) | S      | 1.1          | Grafana/PagerDuty integration |

### Authorization Audit Automation

| #   | Task                                                                       | Effort | Dependencies | Verification           |
| --- | -------------------------------------------------------------------------- | ------ | ------------ | ---------------------- |
| 1.3 | Add CI execution for `scripts/security/audit-protected-endpoints.mjs`      | S      | None         | CI pipeline config     |
| 1.4 | Fail CI on new sensitive-route authorization gaps                          | S      | 1.3          | CI test failure on gap |
| 1.5 | Add periodic review of translation role assignments and publish privileges | M      | None         | Scheduled alert        |

### CI Security Hardening (NEW — Gap Analysis)

> The current CI pipeline (`ci.yml`) covers lint, typecheck, test, build, and migration governance. The following security gates are missing.

| #    | Task                                                                                  | Effort | Dependencies | Verification                            |
| ---- | ------------------------------------------------------------------------------------- | ------ | ------------ | --------------------------------------- |
| 1.6  | Add `npm audit --audit-level=high` step to CI (fail on high/critical vulnerabilities) | S      | None         | CI fails on known vulnerabilities       |
| 1.7  | Add GitHub CodeQL or similar SAST scanning (`codeql.yml` workflow)                    | M      | None         | Security tab shows scan results         |
| 1.8  | Add secrets scanning (git-secrets, trufflehog, or GitHub secret scanning)             | S      | None         | Pre-push hook or CI blocks secrets      |
| 1.9  | Create `.github/dependabot.yml` for automated dependency update PRs                   | S      | None         | Dependabot PRs appear weekly            |
| 1.10 | Create `.github/SECURITY.md` vulnerability disclosure policy                          | S      | None         | File exists with reporting instructions |

### Risks & Mitigations

| Risk                                          | Impact | Mitigation                                |
| --------------------------------------------- | ------ | ----------------------------------------- |
| R1.1: Dashboard overload from false positives | Medium | Tune thresholds after 1 week of data      |
| R1.2: CI false positives causing delays       | Medium | Implement allowlist for known safe routes |
| R1.3: SAST scanning noise on legacy code      | Medium | Baseline current state, only alert on new |
| R1.4: Dependabot PR overload                  | Low    | Group minor updates, schedule weekly      |

### Security Completion Criteria

- [ ] 1.1 Sensitive-route auth audit runs automatically in CI
- [ ] 1.2 Rate-limit telemetry is visible in operational reporting
- [ ] 1.3 Translation publish/review permissions have an ongoing review process
- [ ] Security monitoring dashboard is live and alerting
- [ ] 1.6 `npm audit` gate active in CI (NEW)
- [ ] 1.7 SAST scanning active (NEW)
- [ ] 1.8 Secrets scanning prevents credential leaks (NEW)
- [ ] 1.9 Dependabot keeps dependencies current (NEW)
- [ ] 1.10 Vulnerability disclosure policy published (NEW)

### Key Files

- `scripts/security/audit-protected-endpoints.mjs`
- `src/middleware/rateLimiting.ts`
- `src/server/utils/rateLimit.ts`
- `.github/workflows/ci.yml` (extend with security gates)
- `.github/workflows/lighthouse.yml`

---

## Priority 2: Architecture Stabilization

**Owner:** Backend Team  
**Target Date:** 2026-04-19  
**Effort:** Large (L)  
**Risk Level:** 🟡 Medium

### Domain Module Consolidation

Recent additions still need to fully align with the domain-driven structure:

```text
src/domains/{domain}/
├── types/
├── validation/
├── services/
│   └── __tests__/
└── index.ts
```

### Action Items

| #   | Task                                                                                                                                                                                                       | Effort | Dependencies | Verification                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ | -------------------------------------------- |
| 2.1 | **SEO Domain Module** - Create `src/domains/seo/` and move `procedureSeo.ts`, `staffSeo.ts`, `seoSentinel.ts`, `seoQuality.ts` ✓ COMPLETE                                                                  | L      | None         | Domain module exists with all SEO utilities  |
| 2.2 | **Content Domain Module** - Create `src/domains/content/` consolidating Patient Content, News, Testimonials, Gallery Sections, Staff profiles, Procedures, Price Catalog, and "Our Center" pages           | L      | None         | Domain module exists with unified validation |
| 2.3 | **API Route Standardization** - All routes use `lib/withErrorHandling.ts`, `lib/logger.ts`, propagate `x-request-id`, return `{ success, data?, error? }`                                                  | M      | 2.1, 2.2     | Lint check passes                            |
| 2.4 | **Server Layer Enforcement** - Move inline validation from controllers to `validators/`, ensure delegation pattern                                                                                         | M      | 2.3          | Code review                                  |
| 2.5 | **Drizzle Raw SQL Cleanup** - Convert remaining raw `query()` calls to Drizzle ORM queries. See findings below. _(4 APIs migrated: gallery-sections, patient-content, testimonials, procedure-categories)_ | L      | None         | All repositories use Drizzle queries         |

### Existing SEO/Content Files to Consolidate

**SEO Files (to move to `src/domains/seo/`):**

- `src/lib/seo/procedureSeo.ts` → `src/domains/seo/services/`
- `src/lib/seo/staffSeo.ts` → `src/domains/seo/services/`
- `src/lib/seoSentinel.ts` → `src/domains/seo/services/`
- `src/lib/seoQuality.ts` → `src/domains/seo/services/`
- `src/lib/medicalSchema.ts` → `src/domains/seo/services/`

**Content Files (to move to `src/domains/content/`):**

- Patient Content: `src/server/controllers/patientContent.ts`, `src/server/services/patientContentService.ts`
- News: `src/server/controllers/news.ts`, `src/server/services/newsService.ts`, `src/domains/news/`
- Testimonials: `src/server/controllers/testimonials.ts`
- Gallery Sections: `src/app/api/gallery-sections/**` routes
- Staff: `src/server/services/staffService.ts`, `src/server/services/staffPublicService.ts`, `src/server/controllers/staff.ts`
- Procedures: Already in `src/domains/procedures/` (consider integration)
- Price Catalog: Already in `src/domains/price-management/` (consider integration)
- Our Center (nasze-centrum): Location content for `/nasze-centrum` page

### Risks & Mitigations

| Risk                                            | Impact | Mitigation                                                  |
| ----------------------------------------------- | ------ | ----------------------------------------------------------- |
| R2.1: Breaking existing imports during refactor | High   | Create alias exports in old locations, deprecation warnings |
| R2.2: Large refactor causing regression         | High   | Comprehensive test coverage before/during, feature flags    |
| R2.3: Team capacity for large effort            | Medium | Split into 2-week sprints with milestones                   |

### Architecture Completion Criteria

- [x] 2.1 SEO utilities are consolidated into a dedicated domain module (`src/domains/seo/` exists)
- [ ] 2.2 Content management logic is consolidated into a dedicated domain module
- [ ] 2.3 Controllers are thin and avoid inline validation or direct DB access
- [ ] 2.4 API route conventions are consistent across the remaining outliers

### Key References

- Domain pattern: `src/domains/medical-travel/` (reference implementation)
- Validation pattern: `src/server/validators/`
- API pattern: `src/app/api/price-management/` (best practice)

### Raw SQL Migration Findings (2026-03-21)

**Analysis Date:** 2026-03-21  
**Total Raw SQL Locations Found:** 101

#### Issue Summary

The migration to Drizzle ORM is **incomplete**. While Drizzle is installed and configured in `@/db/drizzle.ts`, the codebase still uses a **raw SQL wrapper function** (`query()`) instead of Drizzle's type-safe query builder.

#### Root Cause

In `src/db/drizzle.ts` (lines 95-100), the `query` function is a raw SQL wrapper:

```typescript
export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> {
    return pool.query<T>(text, params);
}
```

This was intentionally created during migration for backward compatibility but was never fully migrated to Drizzle's `.insert()`, `.update()`, `.delete()`, and `.select()` builders.

#### Affected Files (101 locations)

**Services using raw `query()`:**

- `src/server/services/localSeoGenerationService.ts` - INSERT/DELETE/UPDATE on `content_locations`
- `src/server/services/locationAiContentService.ts` - INSERT into `ai_content_queue`
- `src/server/services/chatbot/chatbotService.ts` - INSERT into `chatbot_conversations`
- `src/server/services/triangleSyncService.ts` - Uses both Drizzle `sql` and raw query

**Repositories using raw `query()` (16 files):**

- `src/server/repositories/authSecurity.repository.ts` - UPDATE/INSERT/DELETE on `admin_users`, `auth_sessions`, `auth_audit_log`, `password_history`
- `src/server/repositories/news.repository.ts` - INSERT/UPDATE/DELETE on `news`
- `src/server/repositories/exchangeRates.repository.ts` - INSERT into `exchange_rates`
- `src/server/repositories/exchangeRateSettings.repository.ts` - INSERT operations
- `src/server/repositories/currencyPreferences.repository.ts` - INSERT operations
- `src/server/repositories/user.repository.ts` - UPDATE on `admin_users`
- `src/server/repositories/authWebauthn.repository.ts` - DELETE/UPDATE on `admin_webauthn_*`
- `src/server/repositories/booking.repository.ts` - SELECT queries
- `src/server/repositories/services.repository.ts` - INSERT/UPDATE/DELETE on `services`
- `src/server/repositories/patient.repository.ts` - SELECT/INSERT/UPDATE/DELETE on `patients`
- `src/server/repositories/priceCatalog.repository.ts` - Mixed: Drizzle `sql` + raw query
- `src/server/repositories/staff.repository.ts` - Uses Drizzle `sql` for complex expressions

**Controllers using raw `query()`:**

- `src/server/controllers/procedures.ts` - INSERT into `images`

#### Acceptable Patterns (Not Issues)

The following patterns are **correct** and should NOT be changed:

- Drizzle's `sql` template tag for complex expressions: `sql`${table.column} = ${value}``
- Drizzle's built-in query builders: `.select()`, `.insert()`, `.update()`, `.delete()`

#### Legacy References to Remove

Rules files reference `server/config/database.js` which doesn't exist (migrated to `@/db/drizzle.ts`):

- `.kilocode/rules/debug.md`
- `.kilocode/rules/review.md`
- `.agents/rules/debug.md`
- `.agents/rules/review.md`

#### Recommended Approach

1. **Phase 1** - Convert repositories one by one, starting with simpler ones:
    - Convert `user.repository.ts` (straightforward UPDATE patterns)
    - Convert `news.repository.ts` (straightforward CRUD)
2. **Phase 2** - Convert services that depend on repositories

3. **Phase 3** - Handle complex cases in `authSecurity.repository.ts` and `patient.repository.ts`

4. **Phase 4** - Remove the raw `query()` wrapper from `@/db/drizzle.ts` once all migrations complete

#### Benefits of Complete Migration

- Type safety for all database queries
- Automatic schema validation
- Better IDE autocomplete
- Reduced risk of SQL injection errors
- Consistent query patterns across codebase

---

## Priority 3: Feature Completion

**Owner:** Frontend/DevOps  
**Target Date:** 2026-04-15  
**Effort:** Large (L)  
**Risk Level:** 🟢 Low

### SEO Management System

| #   | Task                                                         | Effort | Dependencies | Verification                 |
| --- | ------------------------------------------------------------ | ------ | ------------ | ---------------------------- |
| 3.1 | Integrate `seoSentinel.ts` validation into publish workflows | M      | None         | Publish blocks on low score  |
| 3.2 | Add gating logic to prevent low-SEO-score publication        | S      | 3.1          | Admin UI shows validation    |
| 3.3 | Implement indexation monitoring                              | M      | None         | Dashboard shows index status |
| 3.4 | Auto-regenerate sitemap on content publish                   | S      | None         | Sitemap updates within 5min  |
| 3.5 | Add `lastmod` timestamps for all entities                    | S      | None         | Sitemap XML inspection       |
| 3.6 | Implement a sitemap index for large datasets                 | M      | 3.5          | Sitemap index valid          |
| 3.7 | Expand `medicalSchema.ts` builders                           | M      | None         | Schema.org validation passes |
| 3.8 | Add location-based structured data                           | M      | None         | Rich results test            |
| 3.9 | Implement `BreadcrumbList` schemas                           | S      | None         | Rich results test            |

### Patient Content Management

> ⚠️ **Note:** Backend is complete per COMPLETED_WORK.md. Focus on frontend integration.

| #    | Task                                             | Effort | Dependencies | Verification                      |
| ---- | ------------------------------------------------ | ------ | ------------ | --------------------------------- |
| 3.10 | Create `PatientContentList` for `/dla-pacjentow` | M      | None         | Page renders correctly            |
| 3.11 | Implement category grouping and filtering        | S      | 3.10         | Filter UI works                   |
| 3.12 | Add download tracking UI for resources           | M      | None         | Analytics shows downloads         |
| 3.13 | Implement scheduled publish via cron job         | L      | None         | Content publishes on time         |
| 3.14 | Add `scheduled_publish_at` validation            | S      | 3.13         | Validation prevents invalid dates |
| 3.15 | Add translation completeness validation          | S      | None         | Translation tab shows status      |

### News Block Editor

| #    | Task                                  | Effort | Dependencies | Verification               |
| ---- | ------------------------------------- | ------ | ------------ | -------------------------- |
| 3.16 | Add Video block type                  | M      | None         | Video uploads and plays    |
| 3.17 | Add Embed block for YouTube/Vimeo     | S      | None         | Embeds load correctly      |
| 3.18 | Add Gallery/Carousel block type       | M      | None         | Gallery navigable          |
| 3.19 | Improve Word/Google Docs paste        | M      | None         | Paste preserves formatting |
| 3.20 | Add Markdown paste support            | S      | None         | Markdown renders correctly |
| 3.21 | Auto-generate SEO fields from content | M      | None         | SEO fields populate        |
| 3.22 | Add readability analysis              | S      | None         | Score displays in editor   |

### Chatbot Enhancements

| #    | Task                                      | Effort | Dependencies | Verification                |
| ---- | ----------------------------------------- | ------ | ------------ | --------------------------- |
| 3.23 | Automatic language detection from context | S      | None         | Language switches correctly |
| 3.24 | Persistent language selection             | S      | 3.23         | Preference persists         |
| 3.25 | Medical disclaimer on all responses       | S      | None         | Disclaimer visible          |
| 3.26 | Emergency detection and escalation        | M      | None         | Emergencies flagged         |
| 3.27 | Conversation audit logging                | M      | None         | Logs accessible             |

### Risks & Mitigations

| Risk                                                  | Impact | Mitigation                             |
| ----------------------------------------------------- | ------ | -------------------------------------- |
| R3.1: SEO changes affecting indexation                | High   | Staged rollout, monitor Search Console |
| R3.2: Patient content frontend integration complexity | Medium | Use existing component patterns        |

### Feature Completion Criteria

- [ ] 3.1-3.9 SEO publish workflows enforce quality thresholds
- [ ] 3.10-3.15 Patient content is fully visible and usable on the frontend
- [ ] 3.16-3.22 News editor supports richer media and stronger paste handling
- [ ] 3.23-3.27 Chatbot behavior includes medical safety and multilingual controls

### Key References

- SEO: `src/lib/seoSentinel.ts`, `src/lib/seoQuality.ts`
- Patient Content: `src/app/[locale]/(marketing)/dla-pacjentow/`
- News Editor: `src/components/admin/NewsBlockEditor.tsx`
- Chatbot: `src/app/api/chatbot/`

---

## Priority 4: Performance & Quality

**Owner:** Frontend/DevOps  
**Target Date:** 2026-04-30  
**Effort:** Medium (M)  
**Risk Level:** 🟡 Medium

### Lighthouse Optimization

**Target:** `>= 90` on all metrics (currently varies by page)

| #   | Task                                                   | Effort | Dependencies | Verification            |
| --- | ------------------------------------------------------ | ------ | ------------ | ----------------------- |
| 4.1 | Monitor WebGL context usage in `PremiumBackground.tsx` | S      | None         | Lighthouse report       |
| 4.2 | Implement low-power-device fallback for 3D background  | M      | 4.1          | Device lab test         |
| 4.3 | Ensure image processing uses `Sharp` consistently      | S      | None         | Build output inspection |
| 4.4 | Implement AVIF where supported                         | M      | None         | Network tab shows AVIF  |
| 4.5 | Add blur placeholders where beneficial                 | S      | 4.4          | LCP improvement         |

### Bundle Size Reduction

| #   | Task                                     | Effort | Dependencies | Verification        |
| --- | ---------------------------------------- | ------ | ------------ | ------------------- |
| 4.6 | Monitor with `@next/bundle-analyzer`     | S      | None         | Bundle report       |
| 4.7 | Code-split heavy components (3D, charts) | M      | None         | Bundle size reduced |
| 4.8 | Tree-shake unused Lucide icons           | S      | None         | Bundle analysis     |

### Testing Coverage

| #    | Task                                                                                            | Effort | Dependencies | Verification      |
| ---- | ----------------------------------------------------------------------------------------------- | ------ | ------------ | ----------------- |
| 4.9  | Add regression tests for authentication _(login schema mismatch + legacy fallback tests added)_ | M      | None         | Test suite passes |
| 4.10 | Add tests for rate limiting                                                                     | S      | None         | Test suite passes |
| 4.11 | Add tests for input validation                                                                  | M      | None         | Test suite passes |
| 4.12 | Add tests for authorization checks                                                              | M      | None         | Test suite passes |

### Testing Coverage Expansion (NEW — Gap Analysis)

> Current state: 79 test files across the codebase. ~30% API route coverage, ~15% component coverage, 0% accessibility testing. Critical integration flows (auth→booking→payment) have no E2E coverage.

| #    | Task                                                                                       | Effort | Dependencies | Verification                        |
| ---- | ------------------------------------------------------------------------------------------ | ------ | ------------ | ----------------------------------- |
| 4.13 | Add integration tests for payment/booking flows (Stripe→booking→confirmation)              | L      | None         | E2E booking completes in test       |
| 4.14 | Add route tests for 10 critical public APIs (contact, chatbot, bookings, payments, visits) | M      | None         | Coverage report shows ≥ 80%         |
| 4.15 | Add component tests for admin dashboard (45+ components, ~15% covered)                     | L      | None         | Component test suite ≥ 50%          |
| 4.16 | Add test coverage gates in CI (fail on regression below threshold)                         | S      | 4.14         | CI enforces minimum coverage        |
| 4.17 | Add error response envelope tests (verify `{ success, data?, error? }` schema)             | S      | None         | Response schema validated per route |

### Observability Enhancements (NEW — Gap Analysis)

> Beyond rate-limit telemetry (P1 task 1.2), several monitoring dimensions are unaddressed.

| #    | Task                                                                                   | Effort | Dependencies | Verification                        |
| ---- | -------------------------------------------------------------------------------------- | ------ | ------------ | ----------------------------------- |
| 4.18 | Add database query performance monitoring (slow query logs, connection pool stats)     | M      | P0.7         | Slow queries visible in dashboard   |
| 4.19 | Add per-endpoint API latency tracking (p50/p95/p99 via custom Vercel Analytics events) | M      | None         | Latency percentiles in dashboard    |
| 4.20 | Add WAF event aggregation dashboard (blocked requests, anomaly score distribution)     | M      | P1.1         | WAF stats visible in ops reports    |
| 4.21 | Add auth failure metrics (login attempts, 2FA failures, WebAuthn rejections)           | S      | P0.7         | Auth failures tracked in monitoring |
| 4.22 | Add background job monitoring for AI content generation queue                          | M      | None         | Job status visible in admin         |

### Risks & Mitigations

| Risk                                            | Impact | Mitigation                                |
| ----------------------------------------------- | ------ | ----------------------------------------- |
| R4.1: WebGL fallback breaks existing animations | Medium | Feature flag, gradual rollout             |
| R4.2: Bundle splitting causes layout shifts     | Medium | Use stable layout components              |
| R4.3: New tests have false positives            | Medium | Run in CI before merge                    |
| R4.4: Coverage gates block developer velocity   | Medium | Start with low threshold, raise gradually |
| R4.5: Monitoring adds runtime overhead          | Low    | Use sampling and async event dispatch     |

### Performance Completion Criteria

- [ ] 4.1-4.5 Lighthouse scores reach or stay above `90`
- [ ] 4.2 Low-power devices avoid WebGL-heavy failure paths
- [ ] 4.6-4.8 Heavy client bundles are split or reduced
- [ ] 4.9-4.12 Security-sensitive areas have regression coverage
- [ ] 4.13 Payment/booking integration flow has E2E test (NEW)
- [ ] 4.14 Critical public API routes have ≥ 80% coverage (NEW)
- [ ] 4.16 Test coverage threshold enforced in CI (NEW)
- [ ] 4.18-4.22 Operational observability covers DB, API latency, WAF, auth, and jobs (NEW)

### Key References

- Performance modules: `src/lib/performance/`
- Lighthouse config: `lighthouserc.json`
- Bundle analysis: `next.config.ts` (analyze button)
- Tests: `src/**/*.test.ts`, `src/**/*.spec.ts`

---

## Priority 5: Accessibility & Compliance (NEW — Gap Analysis)

**Owner:** Frontend/Security  
**Target Date:** 2026-05-15  
**Effort:** Large (L)  
**Risk Level:** 🔴 High (legal/compliance)

> WCAG AA compliance is mandated by the project's accessibility goals but has no automated enforcement. GDPR compliance has gaps identified in the 2026-03-15 security audit.

### WCAG AA Enforcement

| #   | Task                                                                               | Effort | Dependencies | Verification                      |
| --- | ---------------------------------------------------------------------------------- | ------ | ------------ | --------------------------------- |
| 5.1 | Add "Skip to content" link on root layout (`src/app/layout.tsx`)                   | S      | None         | Keyboard Tab reveals skip link    |
| 5.2 | Audit and fix form inputs: add `aria-describedby` linking error messages to fields | M      | None         | axe-core reports 0 form issues    |
| 5.3 | Audit modals/overlays: add `aria-modal="true"` and focus trapping                  | M      | None         | Focus trapped in open modals      |
| 5.4 | Audit admin data tables: add proper `<thead>`, `<th scope>`, and table roles       | M      | None         | Screen reader reads table headers |
| 5.5 | Audit icon buttons: ensure all icon-only buttons have `aria-label`                 | S      | None         | No unlabeled buttons in axe scan  |
| 5.6 | Add automated accessibility tests (axe-core/jest-axe) for key pages                | M      | None         | Accessibility test suite passes   |
| 5.7 | Add `accessibility-audit.yml` CI workflow (axe-core or pa11y on 5 critical pages)  | M      | 5.6          | CI blocks on accessibility issues |
| 5.8 | Verify color contrast ratios meet AA standards across glassmorphism components     | M      | None         | Contrast checker passes all pages |

### GDPR Compliance Completeness

| #    | Task                                                                                        | Effort | Dependencies | Verification                             |
| ---- | ------------------------------------------------------------------------------------------- | ------ | ------------ | ---------------------------------------- |
| 5.9  | Ensure `GDPR_DPO_EMAIL` is configured and displayed on privacy policy page                  | S      | P0.5         | Privacy page shows DPO contact           |
| 5.10 | Audit `admin_audit_log` for trigger coverage on sensitive data updates (patient data, auth) | M      | None         | All sensitive updates generate log entry |
| 5.11 | Implement data export endpoint for GDPR subject access requests (`/api/gdpr/export`)        | M      | None         | Export returns patient data as JSON      |
| 5.12 | Implement data deletion endpoint for GDPR right to erasure (`/api/gdpr/delete`)             | M      | 5.11         | Deletion removes PII, preserves audit    |

### i18n Quality

| #    | Task                                                                                     | Effort | Dependencies | Verification                     |
| ---- | ---------------------------------------------------------------------------------------- | ------ | ------------ | -------------------------------- |
| 5.13 | Create translation completeness audit script (verify key parity across pl, en, de)       | S      | None         | Script reports missing keys      |
| 5.14 | Add i18n key parity check to CI (`npm run i18n:check`)                                   | S      | 5.13         | CI fails on missing translations |
| 5.15 | Document translation fallback behavior (what happens when a key is missing in locale X?) | S      | None         | Behavior documented in ai-docs   |

### Risks & Mitigations

| Risk                                              | Impact | Mitigation                                   |
| ------------------------------------------------- | ------ | -------------------------------------------- |
| R5.1: Accessibility retrofitting breaks UI        | Medium | Change one component at a time, visual check |
| R5.2: GDPR endpoints expose attack surface        | High   | Require authentication + rate limiting       |
| R5.3: Translation audit reveals large gap         | Medium | Prioritize user-facing pages first           |
| R5.4: Color contrast failures in glass components | High   | Test with dark/light variants independently  |

### Accessibility & Compliance Completion Criteria

- [ ] 5.1 Skip link present on all pages
- [ ] 5.3 All modals trap focus correctly
- [ ] 5.6-5.7 Automated accessibility tests run in CI
- [ ] 5.8 Color contrast passes WCAG AA across all theme variants
- [ ] 5.9 GDPR DPO contact visible on privacy page
- [ ] 5.10 Audit log covers all sensitive data mutations
- [ ] 5.13-5.14 Translation parity enforced in CI

### Key References

- WCAG 2.1 AA: https://www.w3.org/WAI/WCAG21/quickref/ (level AA)
- Existing audit: `SECURITY_COMPLIANCE_AUDIT_2026-03-15.md` (GDPR findings at line ~597)
- Locale files: `src/i18n/locales/{pl,en,de}.json`
- Root layout: `src/app/layout.tsx`

---

## Gap Analysis Summary (2026-03-22)

> This section summarizes 59 gaps identified during a full codebase audit on 2026-03-22. All gaps have been integrated into priorities P0–P5 above.

### Gaps by Category

| Category             | Total  | Critical | High   | Medium | Integrated Into |
| -------------------- | ------ | -------- | ------ | ------ | --------------- |
| Platform Reliability | 8      | 1        | 3      | 4      | P0              |
| CI/CD Security       | 8      | 1        | 3      | 4      | P1              |
| Testing              | 6      | 1        | 2      | 3      | P4              |
| Monitoring           | 8      | 1        | 3      | 4      | P1, P4          |
| Accessibility        | 7      | 0        | 2      | 5      | P5              |
| GDPR/Compliance      | 4      | 1        | 1      | 2      | P0, P5          |
| i18n                 | 4      | 0        | 0      | 4      | P5              |
| Database             | 5      | 1        | 2      | 2      | P2              |
| Documentation        | 5      | 1        | 1      | 3      | Ongoing         |
| Dependencies         | 4      | 0        | 1      | 3      | P1              |
| **Total**            | **59** | **7**    | **18** | **34** |                 |

### Best Practices Not Yet Adopted

| Practice                                    | Current State                      | Recommendation                                  | Priority |
| ------------------------------------------- | ---------------------------------- | ----------------------------------------------- | -------- |
| Centralized env validation (Zod at startup) | Ad-hoc per-module checks           | Single `env.ts` schema, fail-fast on startup    | P0       |
| Health/readiness endpoints                  | None                               | Standard `/api/health` for load balancer probes | P0       |
| Automated dependency updates (Dependabot)   | Manual                             | `.github/dependabot.yml` with weekly schedule   | P1       |
| SAST/DAST in CI                             | None                               | CodeQL + npm audit in CI pipeline               | P1       |
| Secrets scanning pre-commit                 | None                               | git-secrets or GitHub secret scanning           | P1       |
| Test coverage enforcement                   | No gates                           | Coverage threshold in CI, raise incrementally   | P4       |
| Automated accessibility testing             | None                               | axe-core in jest + pa11y in CI                  | P5       |
| Translation parity checks                   | Manual                             | Script + CI gate for locale key parity          | P5       |
| OpenAPI / API schema documentation          | None                               | Generate from route handlers or Zod schemas     | P4       |
| Database ERD / schema visualization         | None                               | Auto-generate from Drizzle schema               | P2       |
| Structured logging aggregation              | Console only                       | Sentry + optional ELK/Datadog integration       | P0       |
| Vulnerability disclosure policy             | Missing `.github/SECURITY.md`      | Standard responsible disclosure template        | P1       |
| Performance budgets per route               | Global Lighthouse only             | Per-page LCP/INP budgets in CI                  | P4       |
| Error response schema enforcement           | Inconsistent across ~30% of routes | Lint rule or test validating envelope format    | P2       |

---

## Success Metrics

### Platform Reliability (P0 — ✅ COMPLETE)

- [x] Health endpoint live and returning structured JSON
- [x] Readiness endpoint live with DB/config checks
- [x] All critical env vars validated at startup (Zod schema)
- [x] Error tracking (Sentry) active with real DSN
- [x] Source maps uploaded for production stack traces
- [x] `.env.production.example` complete and maintained
- [x] GDPR DPO email enforced in production config

### Security (P1)

- [ ] Zero new Critical vulnerabilities
- [ ] Zero new High severity vulnerabilities
- [ ] Sensitive endpoints remain authenticated appropriately
- [ ] Public endpoints remain covered by rate limiting and monitoring
- [ ] SAST scanning active in CI (NEW)
- [ ] Dependency audit gate in CI (NEW)
- [ ] Vulnerability disclosure policy published (NEW)

### Architecture (P2)

- [ ] SEO domain module created and integrated
- [ ] Content domain module created and integrated
- [ ] All controllers follow thin-layer pattern
- [ ] API routes standardized

### Features (P3)

- [ ] SEO publish workflows enforce quality thresholds
- [ ] Patient content is fully visible and usable on the frontend
- [ ] News editor supports richer media and stronger paste handling
- [ ] Chatbot behavior includes medical safety and multilingual controls

### Performance & Quality (P4)

- [ ] Lighthouse `>= 90` on all metrics
- [ ] Load time `< 2s`
- [ ] First Contentful Paint `< 1s`
- [ ] Time to Interactive `< 3s`
- [ ] TypeScript strict mode stays at zero errors
- [ ] ESLint stays at zero errors
- [ ] Builds succeed without warnings that require action
- [ ] Security-sensitive areas have regression coverage
- [ ] Critical public API routes have ≥ 80% test coverage (NEW)
- [ ] Test coverage threshold enforced in CI (NEW)
- [ ] Payment/booking integration flow has E2E test (NEW)
- [ ] Operational observability covers DB, API latency, WAF, and auth (NEW)

### Accessibility & Compliance (P5 — NEW)

- [ ] WCAG AA: Skip link, focus management, aria attributes, color contrast
- [ ] GDPR: DPO contact visible, data export/deletion endpoints, audit log coverage
- [ ] i18n: Translation parity enforced across all 3 locales
- [ ] Automated accessibility tests running in CI

---

## Cross-References

### Related Documentation

| Document                                                             | Purpose                           | When to Read                   |
| -------------------------------------------------------------------- | --------------------------------- | ------------------------------ |
| [COMPLETED_WORK.md](./COMPLETED_WORK.md)                             | Archive of completed deliverables | Understand what's already done |
| [ARCHITECTURE_REFERENCE.md](./ARCHITECTURE_REFERENCE.md)             | System architecture deep-dive     | Technical decisions            |
| [api-map.md](./api-map.md)                                           | Complete API inventory            | API development                |
| [components.md](./components.md)                                     | Component hierarchy               | UI development                 |
| [flows.md](./flows.md)                                               | Critical workflows                | Process understanding          |
| [SECURITY_REMEDIATION_GUIDE.md](./SECURITY_REMEDIATION_GUIDE.md)     | Security fix guide                | Security work                  |
| [BROWSER_PERFORMANCE_STRATEGY.md](./BROWSER_PERFORMANCE_STRATEGY.md) | Performance optimization          | Performance work               |

### Key Source Files

| Area           | Files                                                                         |
| -------------- | ----------------------------------------------------------------------------- |
| Auth/Security  | `middleware.ts`, `src/server/security/`, `src/server/services/auth/core/`     |
| Env Validation | `src/server/config/env.ts` ✅, `src/server/security/authEnv.ts`               |
| Health         | `src/app/api/health/route.ts` ✅, `src/app/api/health/ready/route.ts` ✅      |
| Error Tracking | `sentry.*.config.ts` ✅, `src/app/global-error.tsx` ✅                        |
| SEO            | `src/lib/seoSentinel.ts`, `src/lib/seoQuality.ts`, `src/lib/medicalSchema.ts` |
| Performance    | `src/lib/performance/`, `src/hooks/usePageLoad.ts`                            |
| Testing        | `src/**/*.test.ts`, `src/**/*.spec.ts`, `playwright.config.ts`                |
| Accessibility  | `src/app/layout.tsx`, `src/components/shared/GlassPanel.tsx` (NEW)            |
| CI/CD          | `.github/workflows/ci.yml`, `.github/workflows/lighthouse.yml` (NEW)          |
| Prod Config    | `.env.production.example` ✅                                                  |

---

## Glossary

| Term      | Definition                           |
| --------- | ------------------------------------ |
| **P1-P4** | Priority levels (P1 = highest)       |
| **S/M/L** | Effort estimates: Small/Medium/Large |
| **SEO**   | Search Engine Optimization           |
| **LCP**   | Largest Contentful Paint             |
| **INP**   | Interaction to Next Paint            |
| **WebGL** | Web Graphics Library (3D rendering)  |
| **RBAC**  | Role-Based Access Control            |
| **WAF**   | Web Application Firewall             |
| **CI**    | Continuous Integration               |
| **SAST**  | Static Application Security Testing  |
| **WCAG**  | Web Content Accessibility Guidelines |
| **GDPR**  | General Data Protection Regulation   |
| **DPO**   | Data Protection Officer              |
| **ERD**   | Entity Relationship Diagram          |

---

## Change Log

- 2026-03-22 · 2026.03.22-v5 · Marked P0 (Reliability) as ✅ COMPLETE — all 8 tasks delivered (health endpoints, env validation, Sentry, .env.production.example). Updated P2 Drizzle migration progress (4 APIs migrated). Updated P4 auth testing progress. Added auth hardening notes (MFA, Argon2, migration governance).
- 2026-03-22 · 2026.03.22-v4 · Gap analysis: added P0 (Reliability), P5 (Accessibility/Compliance), CI security hardening, 59 gaps integrated, best practices matrix
- 2026-03-22 · 2026.03.22-v3 · Added owners, target dates, effort estimates, risk assessments, dependencies, key files, cross-references, and glossary
- 2026-03-22 · 2026.03.22-v2 · Split completed work into `COMPLETED_WORK.md` and reduced `NEXT_STEPS.md` to active items only
- 2026-03-22 · 2026.03.22-v1 · Full ai-docs audit: updated all 8 docs to reflect current structure

---

**Document Status:** Active  
**Next Review:** 2026-04-05  
**Owner:** AMC AGENT  
**Assigned Owners:** P1: Security/DevOps | P2: Backend Team | P3: Frontend/DevOps | P4: Frontend/DevOps
