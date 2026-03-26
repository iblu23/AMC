# AMC Platform - Next Steps

**Updated:** 2026-03-22 | **Version:** 2026.03.22-v6 | **Status:** Active Roadmap

Completed work → [COMPLETED_WORK.md](./COMPLETED_WORK.md)

---

## Symbols

| Symbol | Meaning                  |
| ------ | ------------------------ |
| 🔴     | High risk / Blocker      |
| 🟡     | Medium / Needs attention |
| 🟢     | Low risk / On track      |
| ✅     | Complete                 |
| 📋     | In progress / Planned    |

---

## Quick Status Board

| Priority | Area                       | Risk | Target     | Progress     |
| -------- | -------------------------- | ---- | ---------- | ------------ |
| P0       | Platform reliability       | 🟢   | 2026-03-29 | ✅ Complete  |
| P1       | Security monitoring        | 🟢   | 2026-04-05 | 📋           |
| P2       | Architecture stabilization | 🟡   | 2026-04-19 | 📋 ~75% done |
| P3       | Feature completion         | 🟢   | 2026-04-15 | 📋 ~45% done |
| P4       | Performance & quality      | 🟡   | 2026-04-30 | 📋 ~35% done |
| P5       | Accessibility & compliance | 🔴   | 2026-05-15 | 📋           |

---

## Executive Summary

The platform has completed the March 2026 security remediation, P0 reliability milestone, P2 architecture tasks (SEO/content domain modules, 100% API route standardization, server validators), and several feature deliveries. Auth hardening: MFA, Argon2 hashing, snake_case schema normalization, migration governance. Remaining work:

1. ~~**Platform reliability**~~ — ✅ **COMPLETE**
2. Security monitoring operationalization + CI security gates
3. Architecture: Drizzle raw SQL cleanup (18 files remain), optional controller refinements
4. Feature completion: SEO indexation, patient content UX, news media blocks, chatbot safety
5. Performance/quality: WebGL monitoring, bundle analysis, test coverage expansion, observability
6. Accessibility/compliance: WCAG AA enforcement, GDPR endpoints, i18n parity

### Platform Scale

| Metric               | Count |
| -------------------- | ----- |
| API Route Files      | 186   |
| Runtime Dependencies | 59    |
| Dev Dependencies     | 64    |
| Domain Modules       | 10    |
| Server Services      | 25+   |
| Server Repositories  | 17+   |
| Security Modules     | 11    |
| Performance Modules  | 22    |

---

## Active Priorities

| Priority | Area                     | Status      | Risk | Dependencies |
| -------- | ------------------------ | ----------- | ---- | ------------ |
| P0       | Platform reliability     | ✅ Complete | 🟢   | None         |
| P1       | Security monitoring      | In progress | 🟢   | P0           |
| P2       | Architecture             | In progress | 🟡   | —            |
| P3       | Feature completion       | In progress | 🟢   | P1           |
| P4       | Performance & quality    | In progress | 🟡   | P2           |
| P5       | Accessibility/compliance | Planned     | 🔴   | P1           |

**Dependency chain:** P0→P1→P2→P3→P4 | P5 runs in parallel with P1-P4

---

## Priority 0: Platform Reliability — ✅ COMPLETE

All 8 tasks delivered in commit e53ed53 (2026-03-22):

| #   | Task                                          | Status |
| --- | --------------------------------------------- | ------ |
| 0.1 | `/api/health` liveness endpoint               | ✅     |
| 0.2 | `/api/health/ready` readiness check           | ✅     |
| 0.3 | `src/server/config/env.ts` Zod env validation | ✅     |
| 0.4 | Minimum secret length enforcement (≥32 chars) | ✅     |
| 0.5 | GDPR DPO email required in production         | ✅     |
| 0.6 | `.env.production.example` documentation       | ✅     |
| 0.7 | Sentry SDK initialized                        | ✅     |
| 0.8 | Source map upload in build pipeline           | ✅     |

**Key Files:** `src/server/config/env.ts`, `src/app/api/health/route.ts`, `src/app/api/health/ready/route.ts`, `.env.production.example`, `sentry.*.config.ts`, `src/app/global-error.tsx`

---

## Priority 1: Security Follow-Through

**Target:** 2026-04-05 | **Effort:** M | **Risk:** 🟢

### Tasks

| #    | Task                                                              | Effort | Status |
| ---- | ----------------------------------------------------------------- | ------ | ------ |
| 1.1  | Metrics dashboard for 429 rates and per-endpoint tuning           | M      | 📋     |
| 1.2  | Observability for rate-limit events (top IPs, constrained routes) | S      | 📋     |
| 1.3  | CI execution for `scripts/security/audit-protected-endpoints.mjs` | S      | 📋     |
| 1.4  | Fail CI on new sensitive-route authorization gaps                 | S      | 📋     |
| 1.5  | Periodic review of translation role assignments                   | M      | 📋     |
| 1.6  | `npm audit --audit-level=high` step in CI                         | S      | 📋     |
| 1.7  | CodeQL or SAST scanning workflow                                  | M      | 📋     |
| 1.8  | Secrets scanning (git-secrets/trufflehog/GitHub)                  | S      | 📋     |
| 1.9  | `.github/dependabot.yml` for automated dependency PRs             | S      | 📋     |
| 1.10 | `.github/SECURITY.md` vulnerability disclosure policy             | S      | 📋     |

### Risks

| Risk                              | Mitigation                           |
| --------------------------------- | ------------------------------------ |
| Dashboard false positives         | Tune thresholds after 1 week of data |
| CI false positives causing delays | Allowlist for known safe routes      |
| SAST noise on legacy code         | Baseline current state, alert on new |
| Dependabot PR overload            | Group minor updates, schedule weekly |

### Completion Criteria

- [ ] Auth audit runs automatically in CI
- [ ] Rate-limit telemetry visible in ops reporting
- [ ] Translation publish/review permissions reviewed
- [ ] `npm audit` gate, SAST scanning, secrets scanning active in CI
- [ ] Dependabot configured; vulnerability disclosure policy published

**Key Files:** `scripts/security/audit-protected-endpoints.mjs`, `src/server/utils/rateLimit.ts`, `.github/workflows/ci.yml`

---

## Priority 2: Architecture Stabilization

**Target:** 2026-04-19 | **Effort:** L | **Risk:** 🟡

### Tasks

| #   | Task                                                                    | Effort | Status                                                   |
| --- | ----------------------------------------------------------------------- | ------ | -------------------------------------------------------- |
| 2.1 | **SEO Domain Module** (`src/domains/seo/`)                              | L      | ✅ Done — all SEO utilities consolidated                 |
| 2.2 | **Content Domain Module** (`src/domains/content/`)                      | L      | ✅ Done — unified types, validation, slug utility        |
| 2.3 | **API Route Standardization** — withErrorHandling, logger, x-request-id | M      | ✅ Done — 186/186 routes (100%)                          |
| 2.4 | **Server Layer Enforcement** — validators in all controllers            | M      | ✅ Done — 11/11 controllers use validators (90%+)        |
| 2.5 | **Drizzle Raw SQL Cleanup** — convert raw `query()` to Drizzle ORM      | L      | ✅ Complete — no `query()` calls remain in `src/server/` |

### 2.4 Server Layer — Remaining Optional Enhancement

All controllers delegate to validators and services. One optional gap:

| Issue                           | Location      | Severity |
| ------------------------------- | ------------- | -------- |
| Inline helpers in procedures.ts | Lines 59-478  | Low      |
| Complex response building       | Lines 239-424 | Low      |

Effort: 2-4 hours optional.

### 2.5 Drizzle Raw SQL Cleanup — Details

**No files use raw `query()` function in `src/server/`:**

| Category         | Files | Count |
| ---------------- | ----- | ----- |
| **Services**     | —     | 0     |
| **Repositories** | —     | 0     |
| **Controllers**  | —     | 0     |

**Compatibility note outside `src/server/`:**

- `src/db/drizzle.ts` no longer defines the `query()` wrapper.
- Raw SQL helper implementation has been moved to `src/db/query.ts` for compatibility with non-server modules.

**Migration Phases:**

| Phase | Scope                                               | Files | Effort | Status      |
| ----- | --------------------------------------------------- | ----- | ------ | ----------- |
| 1     | Simple repos (user, auth, FX)                       | 5     | 8-12h  | ✅ Complete |
| 2     | Core business (booking, patient, authSecurity)      | 3     | 8-12h  | ✅ Complete |
| 3     | Content repos (services, news, contactMessages)     | 3     | 8-12h  | ✅ Complete |
| 4     | Complex repos (priceCatalog, procedureDoctorPrices) | 2     | 8-12h  | ✅ Complete |
| 5     | Services + controller                               | 5     | 8-12h  | ✅ Complete |

**Completion Criteria:**

- [x] All 5 phases complete
- [x] No `query()` calls remain in `src/server/`
- [x] Remove `query()` wrapper from `src/db/drizzle.ts`

### Domain Structure Notes

**SEO Domain** (`src/domains/seo/`): Old `src/lib/` files are `@deprecated` re-export stubs. All 66 importers still work. Not re-exported from `src/domains/index.ts` due to `GeoCoordinates` collision — import directly from `@/domains/seo`.

**Content Domain** (`src/domains/content/`): Created 2026-03-22. Unified types, validation, slug utility. Not re-exported from `src/domains/index.ts` to avoid naming collisions with news SEO types.

Content domain structure: `types/` (common, news, patient-content, testimonials, gallery, staff), `validation/` (news, staff, patient-content, testimonials, gallery), `services/` (slug.ts), `index.ts`

**Server-side files (incrementally migrate):** Patient Content, News, Testimonials, Gallery Sections route handlers contain inline logic. Staff, Procedures, Price Catalog already in proper domain modules.

### Risks

| Risk                                 | Mitigation                                 |
| ------------------------------------ | ------------------------------------------ |
| Breaking imports during refactor     | Alias exports at old paths, deprecation    |
| Query behavior difference in Drizzle | Test each function, compare results        |
| Transaction handling changes         | Use `db.transaction()` for multi-statement |

### Architecture Completion Criteria

- [x] 2.1 SEO domain module exists
- [x] 2.2 Content domain module exists
- [x] 2.3 100% API route standardization (186/186)
- [x] 2.4 All controllers use validators (11/11)
- [x] 2.5 All raw SQL converted to Drizzle ORM in `src/server/`

**Key References:** Domain pattern: `src/domains/medical-travel/` | Validation: `src/server/validators/` | API pattern: `src/app/api/price-management/`

---

## Priority 3: Feature Completion

**Target:** 2026-04-15 | **Effort:** L | **Risk:** 🟢

### SEO Management

| #   | Task                                          | Effort | Status                                                                                    |
| --- | --------------------------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| 3.1 | SEO sentinel validation in publish workflows  | M      | ✅ Done — PatientContentManager + NewsArticleEditor                                       |
| 3.2 | Gating logic to prevent low-SEO-score publish | S      | ✅ Done — `canPublish` gates in both editors                                              |
| 3.3 | Indexation monitoring dashboard               | M      | 📋                                                                                        |
| 3.4 | Auto-regenerate sitemap on content publish    | S      | ⚠️ Partial — dynamic from DB, no ISR revalidate                                           |
| 3.5 | `lastmod` timestamps for all entities         | S      | ✅ Done — `sitemap-shared.ts` uses DB `updated_at`                                        |
| 3.6 | Sitemap index for large datasets              | M      | 📋                                                                                        |
| 3.7 | Expand `medicalSchema.ts` Schema.org builders | M      | 📋                                                                                        |
| 3.8 | Location-based structured data                | M      | 📋                                                                                        |
| 3.9 | `BreadcrumbList` schemas                      | S      | ✅ Done — 5+ files (structuredData, BreadcrumbNav, medicalSchema, procedureSeo, staffSeo) |

### Patient Content

| #    | Task                                      | Effort | Status                              |
| ---- | ----------------------------------------- | ------ | ----------------------------------- |
| 3.10 | `PatientContentList` for `/dla-pacjentow` | M      | ✅ Done — list + detail pages exist |
| 3.11 | Category grouping and filtering           | S      | 📋                                  |
| 3.12 | Download tracking UI                      | M      | 📋                                  |
| 3.13 | Scheduled publish via cron job            | L      | 📋                                  |
| 3.14 | `scheduled_publish_at` validation         | S      | 📋                                  |
| 3.15 | Translation completeness validation       | S      | 📋                                  |

### News Block Editor

| #    | Task                                 | Effort | Status / Notes                                                              |
| ---- | ------------------------------------ | ------ | --------------------------------------------------------------------------- |
| 3.34 | AI-assisted headline suggestions     | S      | Generate catchy, SEO-friendly headlines based on article content            |
| 3.35 | Smart image recommendations          | M      | Suggest images from internal library or stock based on content context      |
| 3.36 | Auto-captioning for video blocks     | M      | Generate captions for accessibility & SEO                                   |
| 3.37 | Related articles / internal linking  | S      | Suggest links to existing content to boost engagement                       |
| 3.38 | Sentiment analysis of content        | S      | Show tone/reader perception metrics                                         |
| 3.39 | Multi-language / translation support | M      | AI-assisted translation or language switching                               |
| 3.40 | Schema.org / structured data export  | S      | Improve rich snippet compatibility for SEO                                  |
| 3.41 | Content performance prediction       | M      | Predict engagement based on headline, length, readability, SEO              |
| 3.42 | AI-assisted content enrichment       | M      | Suggest statistics, quotes, or supporting info automatically                |
| 3.43 | Adaptive content blocks              | M      | Blocks that can change layout dynamically based on device or content length |
| 3.44 | SEO heatmap & keyword optimization   | S      | Highlight keywords and meta optimizations in real-time                      |
| 3.45 | Social snippet preview               | S      | Preview how the article appears on Twitter, Facebook, LinkedIn              |

### Chatbot

| #    | Task                                 | Effort | Status                                                    |
| ---- | ------------------------------------ | ------ | --------------------------------------------------------- |
| 3.23 | Auto language detection from context | S      | ✅ Done — `targetLanguage` in promptBuilder.ts            |
| 3.24 | Persistent language selection        | S      | ✅ Done — admin locale passed via chatbotService.ts       |
| 3.25 | Medical disclaimer on all responses  | S      | ⚠️ Partial — in prompt engineering, no visible UI element |
| 3.26 | Emergency detection and escalation   | M      | 📋                                                        |
| 3.27 | Conversation audit logging           | M      | 📋                                                        |

### Risks

| Risk                             | Mitigation                             |
| -------------------------------- | -------------------------------------- |
| SEO changes affecting indexation | Staged rollout, monitor Search Console |
| Frontend integration complexity  | Use existing component patterns        |

### Feature Completion Criteria

- [x] 3.1-3.2 SEO publish workflows enforce quality thresholds
- [ ] 3.3-3.8 Remaining SEO features (indexation, sitemap index, structured data)
- [x] 3.5 Sitemap lastmod, 3.9 BreadcrumbList, 3.10 Patient content pages
- [x] 3.21-3.22 News SEO auto-generation + readability, 3.23-3.24 Chatbot language
- [ ] 3.11-3.15 Patient content UX (filtering, scheduling, translations)
- [ ] 3.16-3.20 News media blocks (video, embed, gallery, paste)
- [ ] 3.25-3.27 Chatbot safety (disclaimer UI, emergency detection, audit logging)

**Key Files:** `src/domains/seo/services/seoSentinel.ts`, `src/app/[locale]/(marketing)/dla-pacjentow/`, `src/components/admin/NewsBlockEditor.tsx`, `src/app/api/chatbot/`

---

## Priority 4: Performance & Quality

**Target:** 2026-04-30 | **Effort:** M | **Risk:** 🟡

### Lighthouse / WebGL Optimization

| #   | Task                                                   | Effort | Status                                                                                                                                  |
| --- | ------------------------------------------------------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1 | WebGL context monitoring (loss/recovery, perf metrics) | S      | 📋 — quality profiles (low/med/high), frame budget, disposal exist; missing context loss handling, GPU memory tracking                  |
| 4.2 | Low-power-device fallback for 3D background            | M      | ⚠️ Partial — `useLowPowerMode()`, `shouldDisable3D`, `PremiumBackgroundFallback` exist; missing GPU tier detection, user quality toggle |
| 4.3 | Sharp image processing consistently                    | S      | ✅ Done — in `serverExternalPackages`, auto-detected by Next.js                                                                         |
| 4.4 | AVIF where supported                                   | M      | ✅ Done — `formats: ['image/avif', 'image/webp']` in next.config                                                                        |
| 4.5 | Blur placeholders                                      | S      | ✅ Done — ProgressiveImage, ResponsiveImage, OptimizedImage, SilkReveal all have blur                                                   |

**4.1-4.2 Remaining Gaps:**

- WebGL context loss/recovery event handling
- GPU tier detection (integrated vs discrete)
- Dynamic quality adjustment based on FPS feedback loop
- User-initiated quality toggle
- Estimated effort: 10-14h total

### Bundle Size

| #   | Task                                     | Effort | Status                                                    |
| --- | ---------------------------------------- | ------ | --------------------------------------------------------- |
| 4.6 | Configure `@next/bundle-analyzer`        | S      | 📋 — installed in devDeps, needs wiring                   |
| 4.7 | Code-split heavy components (3D, charts) | M      | ⚠️ Partial — 56 dynamic imports exist, need post-analysis |
| 4.8 | Tree-shake unused Lucide icons           | S      | ✅ Done — all named imports, 0 barrel imports             |

### Testing Coverage

| #    | Task                                                                | Effort | Status                                                                                                      |
| ---- | ------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| 4.9  | Auth regression tests                                               | M      | ✅ Done — 8 test files (login, me, listAdminUsers, session, passwords, tokens, webauthn, emailVerification) |
| 4.10 | Rate limiting tests                                                 | S      | 📋                                                                                                          |
| 4.11 | Input validation tests                                              | M      | 📋                                                                                                          |
| 4.12 | Authorization check tests                                           | M      | 📋                                                                                                          |
| 4.13 | Payment/booking integration E2E (Stripe→booking→confirmation)       | L      | 📋                                                                                                          |
| 4.14 | Critical public API route tests (10 routes, ≥80% coverage)          | M      | 📋                                                                                                          |
| 4.15 | Admin dashboard component tests (45+ components, ~15% covered)      | L      | 📋                                                                                                          |
| 4.16 | Test coverage gates in CI                                           | S      | 📋                                                                                                          |
| 4.17 | Error response envelope tests (`{ success, data?, error? }` schema) | S      | 📋                                                                                                          |

> Current state: 79 test files, ~30% API route coverage, ~15% component coverage, 0% accessibility testing.

### Observability

| #    | Task                                                          | Effort | Status |
| ---- | ------------------------------------------------------------- | ------ | ------ |
| 4.18 | DB query performance monitoring (slow query logs, pool stats) | M      | 📋     |
| 4.19 | Per-endpoint API latency (p50/p95/p99 via Vercel Analytics)   | M      | 📋     |
| 4.20 | WAF event aggregation dashboard                               | M      | 📋     |
| 4.21 | Auth failure metrics (login, 2FA, WebAuthn)                   | S      | 📋     |
| 4.22 | Background job monitoring for AI content queue                | M      | 📋     |

### Risks

| Risk                                  | Mitigation                           |
| ------------------------------------- | ------------------------------------ |
| WebGL fallback breaks animations      | Feature flag, gradual rollout        |
| Bundle splitting causes layout shifts | Stable layout components             |
| Coverage gates block velocity         | Start low threshold, raise gradually |
| Monitoring adds runtime overhead      | Sampling and async event dispatch    |

### Performance Completion Criteria

- [ ] 4.1-4.2 WebGL monitoring and low-power fallback
- [x] 4.3-4.5 Sharp, AVIF, blur placeholders configured
- [x] 4.8 Lucide tree-shaking verified, 4.9 Auth tests (8 files)
- [ ] 4.6-4.7 Bundle analyzer configured, heavy chunks identified
- [ ] 4.10-4.17 Testing expansion (rate limiting, validation, E2E, coverage gates)
- [ ] 4.18-4.22 Observability (DB, API latency, WAF, auth, jobs)

**Key Files:** `src/lib/performance/`, `lighthouserc.json`, `src/components/3d/PremiumBackground.tsx`

---

## Priority 5: Accessibility & Compliance

**Target:** 2026-05-15 | **Effort:** L | **Risk:** 🔴 (legal/compliance)

### WCAG AA Enforcement

| #   | Task                                                     | Effort | Status                                                                                      |
| --- | -------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| 5.1 | "Skip to content" link in root layout                    | S      | ⚠️ Partial — `id="main-content"` + `createSkipLink` exist, skip link NOT rendered in layout |
| 5.2 | Form input `aria-describedby` linking errors to fields   | M      | 📋                                                                                          |
| 5.3 | Modal `aria-modal="true"` and focus trapping             | M      | 📋                                                                                          |
| 5.4 | Admin data tables: `<thead>`, `<th scope>`, table roles  | M      | 📋                                                                                          |
| 5.5 | Icon buttons: ensure all have `aria-label`               | S      | 📋                                                                                          |
| 5.6 | Automated accessibility tests (axe-core/jest-axe)        | M      | 📋                                                                                          |
| 5.7 | `accessibility-audit.yml` CI workflow (5 critical pages) | M      | 📋                                                                                          |
| 5.8 | Color contrast ratio verification across glassmorphism   | M      | 📋                                                                                          |

### GDPR Compliance

| #    | Task                                                 | Effort | Status                                                                                                                                |
| ---- | ---------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 5.9  | GDPR DPO email displayed on privacy page UI          | S      | ⚠️ Partial — env.ts enforces var, not displayed on privacy page. Note: `/api/privacy/requests` route exists for GDPR subject requests |
| 5.10 | Audit log trigger coverage on sensitive data updates | M      | 📋                                                                                                                                    |
| 5.11 | Data export endpoint for subject access requests     | M      | 📋                                                                                                                                    |
| 5.12 | Data deletion endpoint for right to erasure          | M      | 📋                                                                                                                                    |

### i18n Quality

| #    | Task                                                      | Effort | Status |
| ---- | --------------------------------------------------------- | ------ | ------ |
| 5.13 | Translation completeness audit script (pl, en, de parity) | S      | 📋     |
| 5.14 | i18n key parity check in CI (`npm run i18n:check`)        | S      | 📋     |
| 5.15 | Document translation fallback behavior                    | S      | 📋     |

### Risks

| Risk                                 | Mitigation                             |
| ------------------------------------ | -------------------------------------- |
| Accessibility retrofitting breaks UI | One component at a time, visual check  |
| GDPR endpoints expose attack surface | Require authentication + rate limiting |
| Translation audit reveals large gap  | Prioritize user-facing pages first     |
| Color contrast failures in glass     | Test dark/light variants independently |

### Completion Criteria

- [ ] 5.1 Skip link rendered in layout (utility exists, needs wiring)
- [ ] 5.3 All modals trap focus
- [ ] 5.6-5.7 Automated accessibility tests in CI
- [ ] 5.8 Color contrast passes WCAG AA
- [ ] 5.9 GDPR DPO contact visible on privacy page
- [ ] 5.10 Audit log covers all sensitive mutations
- [ ] 5.13-5.14 Translation parity enforced in CI

**Key Files:** `src/app/layout.tsx`, `src/i18n/locales/{pl,en,de}.json`, `SECURITY_COMPLIANCE_AUDIT_2026-03-15.md`

---

## Gap Analysis Summary (2026-03-22)

59 gaps identified during full codebase audit. All integrated into P0–P5.

| Category             | Total  | Critical | High   | Medium | Priority |
| -------------------- | ------ | -------- | ------ | ------ | -------- |
| Platform Reliability | 8      | 1        | 3      | 4      | P0 ✅    |
| CI/CD Security       | 8      | 1        | 3      | 4      | P1       |
| Testing              | 6      | 1        | 2      | 3      | P4       |
| Monitoring           | 8      | 1        | 3      | 4      | P1, P4   |
| Accessibility        | 7      | 0        | 2      | 5      | P5       |
| GDPR/Compliance      | 4      | 1        | 1      | 2      | P0, P5   |
| i18n                 | 4      | 0        | 0      | 4      | P5       |
| Database             | 5      | 1        | 2      | 2      | P2       |
| Documentation        | 5      | 1        | 1      | 3      | Ongoing  |
| Dependencies         | 4      | 0        | 1      | 3      | P1       |
| **Total**            | **59** | **7**    | **18** | **34** |          |

### Unadopted Best Practices

| Practice                          | Status          | Priority |
| --------------------------------- | --------------- | -------- |
| Centralized env validation (Zod)  | ✅ Delivered    | P0       |
| Health/readiness endpoints        | ✅ Delivered    | P0       |
| Structured logging (Sentry)       | ✅ Delivered    | P0       |
| Dependabot                        | Not configured  | P1       |
| SAST/DAST in CI                   | Not configured  | P1       |
| Secrets scanning pre-commit       | Not configured  | P1       |
| Vulnerability disclosure policy   | Missing         | P1       |
| Test coverage enforcement         | No CI gates     | P4       |
| Automated accessibility testing   | None            | P5       |
| Translation parity checks         | Manual          | P5       |
| OpenAPI/API schema documentation  | None            | P4       |
| Database ERD/schema visualization | None            | P2       |
| Performance budgets per route     | Global only     | P4       |
| Error response schema enforcement | ~70% consistent | P2       |

---

## Success Metrics

### P0 Reliability — ✅ COMPLETE

All 7 criteria met (health, readiness, env validation, Sentry, source maps, .env.production.example, GDPR DPO).

### P1 Security

- [ ] Zero new Critical/High vulnerabilities
- [ ] Sensitive endpoints authenticated; public endpoints rate-limited
- [ ] SAST scanning, dependency audit, secrets scanning active in CI
- [ ] Vulnerability disclosure policy published

### P2 Architecture

- [x] SEO and Content domain modules created and integrated
- [x] 100% API route standardization (186/186)
- [x] All controllers use validators (11/11)
- [ ] All raw SQL converted to Drizzle ORM

### P3 Features

- [x] SEO publish workflows enforce quality thresholds
- [x] Patient content visible on frontend
- [ ] News editor supports richer media and stronger paste
- [ ] Chatbot includes medical safety and multilingual controls

### P4 Performance & Quality

- [ ] Lighthouse ≥ 90, LCP < 2s, FCP < 1s, TTI < 3s
- [ ] TypeScript strict zero errors, ESLint zero errors, builds clean
- [x] Auth regression tests in place (8 files)
- [ ] Critical API routes ≥ 80% coverage; coverage threshold in CI
- [ ] E2E payment/booking flow tested
- [ ] Observability: DB, API latency, WAF, auth metrics

### P5 Accessibility & Compliance

- [ ] WCAG AA: skip link, focus management, aria attrs, contrast
- [ ] GDPR: DPO visible, data export/deletion, audit log coverage
- [ ] i18n: translation parity enforced across pl/en/de

---

## Cross-References

| Document                                                             | Purpose                           |
| -------------------------------------------------------------------- | --------------------------------- |
| [COMPLETED_WORK.md](./COMPLETED_WORK.md)                             | Archive of completed deliverables |
| [ARCHITECTURE_REFERENCE.md](./ARCHITECTURE_REFERENCE.md)             | System architecture               |
| [api-map.md](./api-map.md)                                           | API inventory                     |
| [components.md](./components.md)                                     | Component hierarchy               |
| [flows.md](./flows.md)                                               | Critical workflows                |
| [SECURITY_REMEDIATION_GUIDE.md](./SECURITY_REMEDIATION_GUIDE.md)     | Security fixes                    |
| [BROWSER_PERFORMANCE_STRATEGY.md](./BROWSER_PERFORMANCE_STRATEGY.md) | Performance                       |

### Key Source Files

| Area           | Files                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Auth/Security  | `middleware.ts`, `src/server/security/`, `src/server/services/auth/core/`                      |
| Env/Health     | `src/server/config/env.ts`, `src/app/api/health/route.ts`, `src/app/api/health/ready/route.ts` |
| Error Tracking | `sentry.*.config.ts`, `src/app/global-error.tsx`                                               |
| SEO            | `src/domains/seo/services/`, `src/lib/medicalSchema.ts`                                        |
| Performance    | `src/lib/performance/`, `src/hooks/usePageLoad.ts`                                             |
| Testing        | `src/**/*.test.ts`, `playwright.config.ts`                                                     |
| Accessibility  | `src/app/layout.tsx`, `src/components/shared/GlassPanel.tsx`                                   |
| CI/CD          | `.github/workflows/ci.yml`, `.github/workflows/lighthouse.yml`                                 |
| Prod Config    | `.env.production.example`                                                                      |

---

## Glossary

| Term     | Definition                                                   |
| -------- | ------------------------------------------------------------ |
| P0-P5    | Priority levels (P0 = highest)                               |
| S/M/L    | Effort: Small/Medium/Large                                   |
| SEO      | Search Engine Optimization                                   |
| LCP/INP  | Largest Contentful Paint / Interaction to Next Paint         |
| WebGL    | Web Graphics Library (3D rendering)                          |
| RBAC     | Role-Based Access Control                                    |
| WAF      | Web Application Firewall                                     |
| SAST     | Static Application Security Testing                          |
| WCAG     | Web Content Accessibility Guidelines                         |
| GDPR/DPO | General Data Protection Regulation / Data Protection Officer |

---

## Change Log

- 2026-03-22 · v6 · Condensed document ~20%. Updated P2 progress (2.1-2.4 ✅, 75% done). Updated P3/P4 completed items. Added GDPR `/api/privacy/requests` note. Refreshed platform scale (186 routes). Collapsed verbose completed-task analyses.
- 2026-03-22 · v5 · Marked P0 ✅ COMPLETE (8 tasks, e53ed53). Updated P2 Drizzle progress (4 APIs). Updated P4 auth tests. Added auth hardening notes.
- 2026-03-22 · v4 · Gap analysis: P0 (Reliability), P5 (Accessibility), CI security, 59 gaps, best practices
- 2026-03-22 · v3 · Added owners, dates, effort, risks, dependencies, key files, cross-refs, glossary
- 2026-03-22 · v2 · Split completed work into COMPLETED_WORK.md
- 2026-03-22 · v1 · Full ai-docs audit

---

**Document Status:** Active
**Next Review:** 2026-04-05
**Owner:** AMC AGENT
**Assigned Owners:** P1: Security/DevOps | P2: Backend Team | P3: Frontend/DevOps | P4: Frontend/DevOps
