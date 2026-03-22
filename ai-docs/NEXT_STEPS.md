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

| Priority | Area                             | Owner | Risk | Target Date | Progress     |
| -------- | -------------------------------- | ----- | ---- | ----------- | ------------ |
| P0       | Platform reliability (NEW)       | TBD   | �    | 2026-03-29  | ✅           |
| P1       | Security monitoring              | TBD   | 🟢   | 2026-04-05  | 📋           |
| P2       | Architecture stabilization       | TBD   | 🟡   | 2026-04-19  | 📋 ~60% done |
| P3       | Feature completion               | TBD   | 🟢   | 2026-04-15  | 📋 ~40% done |
| P4       | Performance & quality            | TBD   | 🟡   | 2026-04-30  | 📋 ~30% done |
| P5       | Accessibility & compliance (NEW) | TBD   | 🔴   | 2026-05-15  | 📋           |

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
| Domain Modules       | 10    |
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

| #   | Task                                                                                                                                                                                                       | Effort | Dependencies | Verification                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ | ------------------------------------------------------------------------------- |
| 2.1 | **SEO Domain Module** - Create `src/domains/seo/` and move `procedureSeo.ts`, `staffSeo.ts`, `seoSentinel.ts`, `seoQuality.ts`, `medicalSchema.ts`, `seoConfig.ts`                                         | L      | None         | ✅ Done — Domain module exists with all SEO utilities                           |
| 2.2 | **Content Domain Module** - Create `src/domains/content/` consolidating Patient Content, News, Testimonials, Gallery Sections, Staff profiles, Procedures, Price Catalog, and "Our Center" pages           | L      | None         | ✅ Done — Domain module exists with unified types, validation, and slug utility |
| 2.3 | **API Route Standardization** - All routes use `lib/withErrorHandling.ts`, `lib/logger.ts`, propagate `x-request-id`, return `{ success, data?, error? }`                                                  | M      | 2.1, 2.2     | Lint check passes                                                               |
| 2.4 | **Server Layer Enforcement** - Move inline validation from controllers to `validators/`, ensure delegation pattern                                                                                         | M      | 2.3          | Code review                                                                     |
| 2.5 | **Drizzle Raw SQL Cleanup** - Convert remaining raw `query()` calls to Drizzle ORM queries. See findings below. _(4 APIs migrated: gallery-sections, patient-content, testimonials, procedure-categories)_ | L      | None         | All repositories use Drizzle queries                                            |

---

### 2.3 API Route Standardization - Implementation Strategy

> **Analysis Date:** 2026-03-22
> **Current Compliance:** ~13.5% (26/192 routes use `withErrorHandling`)
> **Target:** 100% compliance

#### Current State Metrics

| Metric                           | Count | Percentage |
| -------------------------------- | ----- | ---------- |
| Total API Routes                 | 192   | 100%       |
| Using `withErrorHandling`        | 26    | 13.5%      |
| Using `success: true` pattern    | 120   | 62.5%      |
| Using `x-request-id` propagation | 105   | 54.7%      |

#### Target Pattern

All API routes must follow this pattern:

```typescript
// src/app/api/resource/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';

export const GET = withErrorHandling(async (request: NextRequest) => {
    const data = await fetchResource();
    return NextResponse.json({ success: true, data });
});

export const POST = withErrorHandling(async (request: NextRequest) => {
    const body = await request.json();
    const data = await createResource(body);
    return NextResponse.json({ success: true, data }, { status: 201 });
});
```

**Requirements:**

1. ✅ All routes use `lib/withErrorHandling.ts` (centralized error handling + request-id propagation)
2. ✅ All routes use `lib/logger.ts` for structured logging
3. ✅ All routes propagate `x-request-id` header in responses
4. ✅ All routes return `{ success: true, data?, error? }` envelope

#### Gap Analysis: Routes Missing Standardization

**High Priority (Critical Business Logic):**

| Category     | Routes Missing                                                                           | Issue                                               |
| ------------ | ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Auth**     | `auth/login`, `auth/register`, `auth/me`, `auth/password`, `auth/logout`, `auth/refresh` | No `withErrorHandling`, manual error handling       |
| **Bookings** | `bookings/*` (bulk, available-slots, consultation, [id]/status)                          | Rate limiting but inconsistent error handling       |
| **Patients** | `patients/*`                                                                             | Manual error handling, inconsistent response format |
| **Payments** | `payments/*`                                                                             | Mixed patterns                                      |

**Medium Priority (Admin/Management):**

| Category          | Routes Missing                          | Issue                                     |
| ----------------- | --------------------------------------- | ----------------------------------------- |
| **Procedures**    | `procedures/[slugOrId]/*`               | Inline validation, no `withErrorHandling` |
| **Staff**         | `staff/*`                               | Mixed patterns                            |
| **News**          | `news/*`                                | Partial standardization                   |
| **Price Catalog** | `price-catalog/*`, `price-management/*` | Most use correct pattern                  |

**Lower Priority (Utilities/System):**

| Category         | Routes           | Issue                              |
| ---------------- | ---------------- | ---------------------------------- |
| **Images**       | `images/*`       | Inconsistent                       |
| **Translations** | `translations/*` | Complex, manual handling           |
| **Chatbot**      | `chatbot/*`      | Has rate limiting but inconsistent |

#### Implementation Plan

**Phase 1: Classification & Planning**

```
Priority A (Critical - ~25 routes)
├── auth/*
├── bookings/*
├── payments/*
└── patients/*

Priority B (High - ~40 routes)
├── procedures/*
├── staff/*
├── news/*
└── testimonials/*

Priority C (Medium - ~50 routes)
├── price-management/*
├── locations/*
└── content-locations/*

Priority D (Low - remaining)
└── utilities, health, etc.
```

**Phase 2: Execution Order**

| #   | Action                          | Routes | Effort | Risk   | Status         |
| --- | ------------------------------- | ------ | ------ | ------ | -------------- |
| 1   | Fix auth routes (`auth/*`)      | 15     | S      | High   | ✅ Complete    |
| 2   | Fix bookings (`bookings/*`)     | 8      | M      | Medium | ✅ Complete    |
| 3   | Fix patients (`patients/*`)     | 6      | M      | Medium | ✅ Complete    |
| 4   | Fix payments (`payments/*`)     | 5      | M      | Medium | ✅ Complete    |
| 5   | Fix procedures (`procedures/*`) | 15     | M      | Medium | 📋 In progress |
| 6   | Fix staff (`staff/*`)           | 18     | M      | Low    | 📋 Not started |
| 7   | Fix news/testimonials           | 10     | S      | Low    | 📋 Not started |
| 8   | Fix remaining                   | ~115   | L      | Low    | 📋 Not started |

**Phase 3: Transformation Pattern**

```typescript
// BEFORE (non-compliant)
export const GET = async (request: NextRequest) => {
    try {
        const data = await db.select().from(table);
        return NextResponse.json({ success: true, data });
    } catch (error) {
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
};

// AFTER (compliant)
export const GET = withErrorHandling(async (request: NextRequest) => {
    const data = await db.select().from(table);
    return NextResponse.json({ success: true, data });
});
```

#### Verification Commands

```bash
# Check withErrorHandling usage (target: 192)
grep -r "withErrorHandling" src/app/api --include="route.ts" | wc -l

# Check response format
grep -r "success:" src/app/api --include="route.ts" | wc -l

# Check request-id propagation
grep -r "x-request-id" src/app/api --include="route.ts" | wc -l

# Final verification
npm run lint
```

#### Risks & Mitigations

| Risk                             | Mitigation                                                      |
| -------------------------------- | --------------------------------------------------------------- |
| Breaking auth routes             | Test each auth flow manually after change                       |
| Rate limiting conflicts          | `withErrorHandling` doesn't affect rate-limit headers           |
| Response format breaking clients | Maintain backward compatibility with `{ success, data, error }` |

#### Effort Estimate

- **Total:** 20-24 hours (Medium-Large)
- **Verification:** `npm run lint` passes
- **Dependencies:** Requires 2.1 (SEO Domain) and 2.2 (Content Domain) completion

---

### 2.4 Server Layer Enforcement - Implementation Strategy

> **Analysis Date:** 2026-03-22
> **Current Status:** Mostly Compliant (11/11 controllers use validators)

#### Current State Analysis

**Controllers and Their Validator Usage:**

| Controller                 | Validator File                        | Status              |
| -------------------------- | ------------------------------------- | ------------------- |
| `auth.ts`                  | `validators/auth.ts`                  | ✅ Using validators |
| `booking.ts`               | `validators/booking.ts`               | ✅ Using validators |
| `currencyPreference.ts`    | `validators/currencyPreference.ts`    | ✅ Using validators |
| `exchangeRates.ts`         | `validators/exchangeRates.ts`         | ✅ Using validators |
| `exchangeRateSettings.ts`  | `validators/exchangeRateSettings.ts`  | ✅ Using validators |
| `news.ts`                  | `validators/news.ts`                  | ✅ Using validators |
| `patient.ts`               | `validators/patient.ts`               | ✅ Using validators |
| `procedureDoctorPrices.ts` | `validators/procedureDoctorPrices.ts` | ✅ Using validators |
| `procedures.ts`            | `validators/procedures.ts`            | ✅ Using validators |
| `services.ts`              | `validators/services.ts`              | ✅ Using validators |
| `staff.ts`                 | `validators/staff.ts`                 | ✅ Using validators |

**Delegation Pattern Analysis:**

All 11 controllers follow the correct delegation pattern:

```typescript
// Controller pattern (correct)
export async function createResource(request: Request) {
    // 1. Validate input using Zod schemas from validators/
    const payload = createResourceSchema.parse(body);

    // 2. Delegate to service layer
    const result = await createResourceService(payload);

    // 3. Return response
    return NextResponse.json({ success: true, data: result });
}
```

#### Gap Analysis

| Issue                                  | Location                        | Severity | Action                            |
| -------------------------------------- | ------------------------------- | -------- | --------------------------------- |
| Inline helper functions in controllers | `procedures.ts` (lines 59-478)  | Low      | Move price formatting to service  |
| Raw SQL in controller                  | `procedures.ts` (lines 100-146) | Medium   | Move image upload to service      |
| Complex response building              | `procedures.ts` (lines 239-424) | Low      | Consider moving to domain service |

#### Implementation Plan

**Phase 1: Verify Delegation Pattern (Complete)**

All controllers already import and use validators. The delegation pattern is in place.

**Phase 2: Remove Inline Validation (Optional Enhancement)**

If any controllers still have inline Zod schemas (not imported from validators):

```typescript
// BEFORE (inline validation)
export async function createStaff(request: Request) {
    const schema = z.object({ name: z.string().min(1) }); // ❌ Inline
    const payload = schema.parse(await request.json());
}

// AFTER (imported validator)
export async function createStaff(request: Request) {
    const payload = staffPayloadSchema.parse(await request.json()); // ✅ From validators/
}
```

**Phase 3: Move Business Logic from Controllers to Services**

| Controller      | Inline Logic                                 | Move To                 |
| --------------- | -------------------------------------------- | ----------------------- |
| `procedures.ts` | Price formatting (`convertPriceValue`, etc.) | `proceduresService.ts`  |
| `procedures.ts` | Image upload (`uploadStepImage`)             | `imageUploadService.ts` |

#### Verification Commands

```bash
# Check all controllers import from validators
grep -r "from.*validators" src/server/controllers | wc -l

# Check for inline Zod in controllers (should be 0)
grep -r "z\.object\|z\.string\|z\.number" src/server/controllers --include="*.ts" | grep -v "validators/" | wc -l

# Verify services are called from controllers
grep -r "InService\|Service" src/server/controllers | wc -l
```

#### Completion Criteria

- [x] All controllers import validation schemas from `src/server/validators/`
- [x] All controllers delegate to services (not direct DB access)
- [ ] Complex business logic in controllers moved to services (optional)
- [x] No inline validation schemas in controllers (verified: 0 inline Zod in controllers)

#### Risk Assessment

| Risk                                        | Impact | Mitigation                      |
| ------------------------------------------- | ------ | ------------------------------- |
| Breaking existing validators                | High   | Ensure all schemas have tests   |
| Moving business logic breaks existing flows | Medium | Test thoroughly after each move |

#### Effort Estimate

- **Current State:** 90% complete
- **Remaining Work:** 2-4 hours (optional enhancements)
- **Dependencies:** Requires 2.3 (API Route Standardization) completion

---

### Existing SEO/Content Files to Consolidate

**SEO Files (✅ MOVED to `src/domains/seo/services/`):**

- ✅ `src/lib/procedureSeo.ts` → `src/domains/seo/services/procedureSeo.ts` (re-export alias at old path)
- ✅ `src/lib/staffSeo.ts` → `src/domains/seo/services/staffSeo.ts` (re-export alias at old path)
- ✅ `src/lib/seoSentinel.ts` → `src/domains/seo/services/seoSentinel.ts` (re-export alias at old path)
- ✅ `src/lib/seoQuality.ts` → `src/domains/seo/services/seoQuality.ts` (re-export alias at old path)
- ✅ `src/lib/medicalSchema.ts` → `src/domains/seo/services/medicalSchema.ts` (re-export alias at old path)
- ✅ `src/lib/seoConfig.ts` → `src/domains/seo/services/seoConfig.ts` (re-export alias at old path)

> **Note:** Old `src/lib/` files are now `@deprecated` re-export stubs pointing to `@/domains/seo/services/`. All 66 existing importers continue working. New code should import from `@/domains/seo`. The SEO domain is not re-exported from the top-level `src/domains/index.ts` barrel due to a `GeoCoordinates` naming collision with `medical-travel` — import directly from `@/domains/seo`.

**Content Domain (✅ CREATED at `src/domains/content/`):**

> **Created:** 2026-03-22. The content domain module provides unified types, validation schemas, and a consolidated slug utility for all content sub-domains. Import directly from `@/domains/content` (not re-exported from `src/domains/index.ts` to avoid naming collisions with news SEO types).

**Domain structure:**

```text
src/domains/content/
├── types/
│   ├── index.ts             # Barrel export
│   ├── common.ts            # ContentSubDomain, PublishStatus, ContentSeoMetadata, ContentPagination
│   ├── news.ts              # Re-exports from @/domains/news/types
│   ├── patient-content.ts   # PatientContentItem, PatientContentType, PatientContentCategory
│   ├── testimonials.ts      # TestimonialItem, TestimonialSource
│   ├── gallery.ts           # GallerySection, GalleryPhoto
│   └── staff.ts             # StaffProfile, ConsultationStatus
├── validation/
│   ├── index.ts             # Barrel export
│   ├── news.ts              # Re-exports client + server news validation
│   ├── staff.ts             # Re-exports server staff validation
│   ├── patient-content.ts   # NEW: patientContentCreateSchema, patientContentUpdateSchema, patientContentListQuerySchema
│   ├── testimonials.ts      # NEW: testimonialCreateSchema, testimonialUpdateSchema, testimonialListQuerySchema
│   └── gallery.ts           # NEW: gallerySectionCreateSchema, gallerySectionUpdateSchema, galleryPhotoCreateSchema
├── services/
│   ├── index.ts             # Barrel export
│   └── slug.ts              # Consolidated generateSlug() (was duplicated 4+ times)
└── index.ts                 # Top-level barrel
```

**Server-side files (remain in place, to be incrementally migrated):**

- Patient Content: `src/app/api/patient-content/**` route handlers (inline logic)
- News: `src/server/controllers/news.ts`, `src/server/services/newsService.ts`, `src/domains/news/`
- Testimonials: `src/app/api/testimonials/**` route handlers (inline logic)
- Gallery Sections: `src/app/api/gallery-sections/**` route handlers (inline logic)
- Staff: `src/server/services/staffService.ts`, `src/server/services/staffPublicService.ts`, `src/server/controllers/staff.ts`
- Procedures: Already in `src/domains/procedures/` (separate domain)
- Price Catalog: Already in `src/domains/price-management/` (separate domain)
- Our Center (nasze-centrum): `src/app/[locale]/(marketing)/nasze-centrum/page.tsx` (static page)

### Risks & Mitigations

| Risk                                            | Impact | Mitigation                                                  |
| ----------------------------------------------- | ------ | ----------------------------------------------------------- |
| R2.1: Breaking existing imports during refactor | High   | Create alias exports in old locations, deprecation warnings |
| R2.2: Large refactor causing regression         | High   | Comprehensive test coverage before/during, feature flags    |
| R2.3: Team capacity for large effort            | Medium | Split into 2-week sprints with milestones                   |

### Architecture Completion Criteria

- [x] 2.1 SEO utilities are consolidated into a dedicated domain module (`src/domains/seo/` exists)
- [x] 2.2 Content domain module created with unified types, validation, and slug utility (`src/domains/content/` exists)
- [ ] 2.3 Controllers are thin and avoid inline validation or direct DB access
- [ ] 2.4 API route conventions are consistent across the remaining outliers

### Key References

- Domain pattern: `src/domains/medical-travel/` (reference implementation)
- Validation pattern: `src/server/validators/`
- API pattern: `src/app/api/price-management/` (best practice)

### 2.5 Drizzle Raw SQL Cleanup - Implementation Strategy

> **Analysis Date:** 2026-03-22
> **Current State:** 18 files still use raw `query()` function

#### Current State Analysis

**Files Using Raw `query()` (18 locations):**

| Category         | Files                                                                                                                                                                                                                                                                                                                                                                                                  | Count |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| **Services**     | `locationAiContentService.ts`, `localSeoGenerationService.ts`, `locationIntersectionService.ts`, `chatbotService.ts`                                                                                                                                                                                                                                                                                   | 4     |
| **Repositories** | `authWebauthn.repository.ts`, `contactMessages.repository.ts`, `patient.repository.ts`, `exchangeRates.repository.ts`, `authSecurity.repository.ts`, `currencyPreferences.repository.ts`, `exchangeRateSettings.repository.ts`, `user.repository.ts`, `booking.repository.ts`, `services.repository.ts*`, `news.repository.ts*`, `priceCatalog.repository.ts*`, `procedureDoctorPrices.repository.ts*` | 13    |
| **Controllers**  | `procedures.ts`                                                                                                                                                                                                                                                                                                                                                                                        | 1     |

(\* = Uses both `db` and `query`)

#### Target Pattern (Reference: `procedures.repository.ts`)

```typescript
// AFTER (Drizzle ORM - correct pattern)
export async function findProcedureBySlug(slug: string) {
    const rows = await db.select().from(procedures).where(eq(procedures.slug, slug)).limit(1);
    return rows[0] ?? null;
}

export async function createProcedure(input: { name: string; slug: string }) {
    const [row] = await db
        .insert(procedures)
        .values({ name: input.name, slug: input.slug })
        .returning({ id: procedures.id });
    return row?.id ?? null;
}

export async function updateProcedure(id: number, input: { name: string }) {
    await db
        .update(procedures)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(procedures.id, id));
}

export async function deleteProcedure(id: number) {
    await db.delete(procedures).where(eq(procedures.id, id));
}
```

#### Gap Analysis: Migration Priority

| Priority | Repository/Service                    | Complexity | Reason for Priority                |
| -------- | ------------------------------------- | ---------- | ---------------------------------- |
| P1       | `booking.repository.ts`               | Medium     | Core business logic, 8 functions   |
| P1       | `patient.repository.ts`               | Medium     | Core business logic, 20+ functions |
| P2       | `user.repository.ts`                  | Low        | Auth-related, 3 functions          |
| P2       | `authWebauthn.repository.ts`          | Low        | Auth-related                       |
| P2       | `authSecurity.repository.ts`          | Medium     | Security audit logging             |
| P3       | `contactMessages.repository.ts`       | Low        | Message handling                   |
| P3       | `exchangeRates.repository.ts`         | Low        | Rate configuration                 |
| P3       | `exchangeRateSettings.repository.ts`  | Low        | Settings                           |
| P3       | `currencyPreferences.repository.ts`   | Low        | Preferences                        |
| P4       | `services.repository.ts`              | Medium     | Content management                 |
| P4       | `news.repository.ts`                  | Medium     | Content management                 |
| P4       | `priceCatalog.repository.ts`          | High       | Complex pricing logic              |
| P4       | `procedureDoctorPrices.repository.ts` | Medium     | Pricing overrides                  |
| P5       | `localSeoGenerationService.ts`        | Low        | SEO generation                     |
| P5       | `locationAiContentService.ts`         | Low        | AI content                         |
| P5       | `locationIntersectionService.ts`      | Low        | Location matching                  |
| P5       | `chatbotService.ts`                   | Medium     | Chatbot conversations              |
| P5       | `procedures.ts` (controller)          | High       | Image upload logic                 |

#### Implementation Plan

**Phase 1: Simple Repositories (Low-Hanging Fruit)**

Start with repositories that have straightforward CRUD operations:

1. `user.repository.ts` → 3 functions
2. `authWebauthn.repository.ts` → 3 functions
3. `exchangeRates.repository.ts` → 2 functions
4. `exchangeRateSettings.repository.ts` → 2 functions
5. `currencyPreferences.repository.ts` → 1 function

**Phase 2: Core Business Logic**

1. `booking.repository.ts` → 8 functions
2. `patient.repository.ts` → 20+ functions (highest impact)
3. `authSecurity.repository.ts` → ~10 functions

**Phase 3: Content Repositories**

1. `services.repository.ts` → ~8 functions
2. `news.repository.ts` → ~8 functions
3. `contactMessages.repository.ts` → ~6 functions

**Phase 4: Complex Repositories**

1. `priceCatalog.repository.ts` → Complex pricing logic
2. `procedureDoctorPrices.repository.ts` → Pricing overrides

**Phase 5: Services & Controllers**

1. `localSeoGenerationService.ts`
2. `locationAiContentService.ts`
3. `locationIntersectionService.ts`
4. `chatbotService.ts`
5. `procedures.ts` (controller - image upload)

#### Transformation Pattern

```typescript
// BEFORE (raw query)
export async function findPatientById(patientId: string | number) {
    const { rows } = await query('SELECT * FROM patients WHERE id = $1 AND is_deleted = 0', [
        patientId,
    ]);
    return rows[0] ?? null;
}

// AFTER (Drizzle ORM)
export async function findPatientById(patientId: string | number) {
    const rows = await db
        .select()
        .from(patients)
        .where(and(eq(patients.id, patientId), eq(patients.isDeleted, 0)))
        .limit(1);
    return rows[0] ?? null;
}
```

```typescript
// BEFORE (raw insert)
export async function insertPatient(input: { first_name: string; last_name: string }) {
    const { rows } = await query(
        `INSERT INTO patients (first_name, last_name) VALUES ($1, $2) RETURNING *`,
        [input.first_name, input.last_name]
    );
    return rows[0] ?? null;
}

// AFTER (Drizzle ORM)
export async function insertPatient(input: { firstName: string; lastName: string }) {
    const [row] = await db
        .insert(patients)
        .values({ firstName: input.firstName, lastName: input.lastName })
        .returning();
    return row ?? null;
}
```

#### Verification Commands

```bash
# Count files still using raw query (target: 0)
grep -r "import.*query.*from.*drizzle" src/server --include="*.ts" | wc -l

# Check specific repositories
grep -l "from.*drizzle" src/server/repositories/*.ts | xargs -I {} grep -l "query" {}

# Verify no raw SQL in repositories
find src/server/repositories -name "*.ts" -exec grep -l "query(" {} \;
```

#### Completion Criteria

- [ ] Phase 1 complete: Simple repositories migrated (5 files)
- [ ] Phase 2 complete: Core business logic migrated (3 files)
- [ ] Phase 3 complete: Content repositories migrated (3 files)
- [ ] Phase 4 complete: Complex repositories migrated (2 files)
- [ ] Phase 5 complete: Services and controllers migrated (5 files)
- [ ] No `query()` function calls remain in `src/server/`

#### Risk Assessment

| Risk                      | Impact | Mitigation                                            |
| ------------------------- | ------ | ----------------------------------------------------- |
| Query behavior difference | High   | Test each converted function thoroughly               |
| Breaking existing queries | High   | Compare results before/after conversion               |
| Transaction handling      | Medium | Use `db.transaction()` for multi-statement operations |

#### Dependencies

- **Requires:** Schema in `src/db/schema.ts` is correctly defined
- **Optional:** Remove `query()` wrapper from `src/db/drizzle.ts` after all migrations complete

#### Effort Estimate

- **Total:** 40-60 hours (Large)
- **Phased:** 8-12 hours per phase
- **Verification:** All repository tests pass, no regressions

---

## Priority 3: Feature Completion

**Owner:** Frontend/DevOps  
**Target Date:** 2026-04-15  
**Effort:** Large (L)  
**Risk Level:** 🟢 Low

### SEO Management System

| #   | Task                                                         | Effort | Dependencies | Verification                                                                                                     |
| --- | ------------------------------------------------------------ | ------ | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| 3.1 | Integrate `seoSentinel.ts` validation into publish workflows | M      | None         | ✅ Done — PatientContentManager (line 519) + NewsArticleEditor (line 407) gate on `canPublish`                   |
| 3.2 | Add gating logic to prevent low-SEO-score publication        | S      | 3.1          | ✅ Done — `buildSeoSentinelReport().canPublish` blocks publication in both editors                               |
| 3.3 | Implement indexation monitoring                              | M      | None         | Dashboard shows index status                                                                                     |
| 3.4 | Auto-regenerate sitemap on content publish                   | S      | None         | ⚠️ Partial — Sitemap dynamically built from DB but no ISR revalidate/webhook on publish                          |
| 3.5 | Add `lastmod` timestamps for all entities                    | S      | None         | ✅ Done — `sitemap-shared.ts` includes `lastmod` from DB `updated_at`                                            |
| 3.6 | Implement a sitemap index for large datasets                 | M      | 3.5          | Sitemap index valid                                                                                              |
| 3.7 | Expand `medicalSchema.ts` builders                           | M      | None         | Schema.org validation passes                                                                                     |
| 3.8 | Add location-based structured data                           | M      | None         | Rich results test                                                                                                |
| 3.9 | Implement `BreadcrumbList` schemas                           | S      | None         | ✅ Done — BreadcrumbList in structuredData.ts, BreadcrumbNav.tsx, medicalSchema.ts, procedureSeo.ts, staffSeo.ts |

### Patient Content Management

> ⚠️ **Note:** Backend is complete per COMPLETED_WORK.md. Focus on frontend integration.

| #    | Task                                             | Effort | Dependencies | Verification                                                                             |
| ---- | ------------------------------------------------ | ------ | ------------ | ---------------------------------------------------------------------------------------- |
| 3.10 | Create `PatientContentList` for `/dla-pacjentow` | M      | None         | ✅ Done — List page + detail page exist at `src/app/[locale]/(marketing)/dla-pacjentow/` |
| 3.11 | Implement category grouping and filtering        | S      | 3.10         | Filter UI works                                                                          |
| 3.12 | Add download tracking UI for resources           | M      | None         | Analytics shows downloads                                                                |
| 3.13 | Implement scheduled publish via cron job         | L      | None         | Content publishes on time                                                                |
| 3.14 | Add `scheduled_publish_at` validation            | S      | 3.13         | Validation prevents invalid dates                                                        |
| 3.15 | Add translation completeness validation          | S      | None         | Translation tab shows status                                                             |

### News Block Editor

| #    | Task                                  | Effort | Dependencies | Verification                                                                                          |
| ---- | ------------------------------------- | ------ | ------------ | ----------------------------------------------------------------------------------------------------- |
| 3.16 | Add Video block type                  | M      | None         | Video uploads and plays                                                                               |
| 3.17 | Add Embed block for YouTube/Vimeo     | S      | None         | Embeds load correctly                                                                                 |
| 3.18 | Add Gallery/Carousel block type       | M      | None         | Gallery navigable                                                                                     |
| 3.19 | Improve Word/Google Docs paste        | M      | None         | Paste preserves formatting                                                                            |
| 3.20 | Add Markdown paste support            | S      | None         | Markdown renders correctly                                                                            |
| 3.21 | Auto-generate SEO fields from content | M      | None         | ✅ Done — `generateSeoSuggestions` in NewsArticleEditor auto-populates SEO fields                     |
| 3.22 | Add readability analysis              | S      | None         | ✅ Done — Flesch-Kincaid via `calculateFleschKincaid` + readability gating (≥45) in NewsArticleEditor |

### Chatbot Enhancements

| #    | Task                                      | Effort | Dependencies | Verification                                                                                   |
| ---- | ----------------------------------------- | ------ | ------------ | ---------------------------------------------------------------------------------------------- |
| 3.23 | Automatic language detection from context | S      | None         | ✅ Done — `targetLanguage` in promptBuilder.ts with `localeToLanguageName` mapping             |
| 3.24 | Persistent language selection             | S      | 3.23         | ✅ Done — Admin locale passed as `targetLanguage` via chatbotService.ts                        |
| 3.25 | Medical disclaimer on all responses       | S      | None         | ⚠️ Partial — Disclaimer injected in prompt engineering but no visible UI element in ChatWidget |
| 3.26 | Emergency detection and escalation        | M      | None         | Emergencies flagged                                                                            |
| 3.27 | Conversation audit logging                | M      | None         | Logs accessible                                                                                |

### Risks & Mitigations

| Risk                                                  | Impact | Mitigation                             |
| ----------------------------------------------------- | ------ | -------------------------------------- |
| R3.1: SEO changes affecting indexation                | High   | Staged rollout, monitor Search Console |
| R3.2: Patient content frontend integration complexity | Medium | Use existing component patterns        |

### Feature Completion Criteria

- [x] 3.1-3.2 SEO publish workflows enforce quality thresholds (seoSentinel gating in PatientContentManager + NewsArticleEditor)
- [ ] 3.3-3.8 Remaining SEO features (indexation monitoring, sitemap index, structured data expansion)
- [x] 3.5 Sitemap `lastmod` timestamps from DB `updated_at`
- [x] 3.9 BreadcrumbList schemas implemented across 5+ files
- [x] 3.10 Patient content list page at `/dla-pacjentow` (list + detail)
- [ ] 3.11-3.15 Patient content filtering, download tracking, scheduled publish, translation validation
- [ ] 3.16-3.20 News editor media blocks (video, embed, gallery, paste improvements)
- [x] 3.21-3.22 News editor SEO auto-generation + readability analysis
- [x] 3.23-3.24 Chatbot language detection + persistent selection
- [ ] 3.25-3.27 Chatbot medical safety (disclaimer UI, emergency detection, audit logging)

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

| #   | Task                                                   | Effort | Dependencies | Verification      |
| --- | ------------------------------------------------------ | ------ | ------------ | ----------------- |
| 4.1 | Monitor WebGL context usage in `PremiumBackground.tsx` | S      | None         | Lighthouse report |

> **Analysis Date:** 2026-03-22  
> **Current State:** WebGL monitoring partially implemented

#### Current State Analysis

**WebGL Implementation in `PremiumBackground.tsx`:**

| Component                       | File                 | WebGL Usage                      | Monitoring                          |
| ------------------------------- | -------------------- | -------------------------------- | ----------------------------------- |
| `PremiumBackground.tsx`         | `src/components/3d/` | ✅ WebGLRenderer, Scene, Camera  | ✅ Frame timing, quality adjustment |
| `SafePremiumBackground.tsx`     | `src/components/`    | ✅ Error boundary + lazy loading | ✅ Error recovery                   |
| `webgl.ts`                      | `src/utils/`         | ✅ Capability detection          | ✅ Renderer, WebGL2, maxTextureSize |
| `PremiumBackgroundFallback.tsx` | `src/components/3d/` | ❌ Static fallback               | N/A                                 |

**WebGL Context Management (PremiumBackground.tsx lines 291-604):**

```typescript
// Current Implementation Highlights:
const renderer = new WebGLRenderer({
    alpha: true,
    antialias: initialProfile.antialias,
    powerPreference: 'high-performance',
});
```

- **Quality Profiles:** 3 levels (low/medium/high) with adaptive DPR (1-2)
- **Frame Budget:** Targets 30-60 FPS based on profile
- **Memory Management:** Proper disposal in cleanup (lines 548-566)
    - Mesh/geometry/material disposal
    - Renderer.dispose()
    - Canvas DOM removal
- **Error Handling:** Graceful fallback via `PremiumBackgroundFallback`

**Detection Logic (`src/utils/webgl.ts`):**

```typescript
export interface WebGLCapabilities {
    supported: boolean;
    webgl2: boolean;
    renderer: string | null;
    maxTextureSize: number;
}
```

#### Gap Analysis

| Issue                             | Severity | Location                | Status                 |
| --------------------------------- | -------- | ----------------------- | ---------------------- |
| No WebGL context count tracking   | Low      | `PremiumBackground.tsx` | Not implemented        |
| No GPU memory usage monitoring    | Low      | `PremiumBackground.tsx` | Not implemented        |
| No context loss event handling    | Medium   | `PremiumBackground.tsx` | Not implemented        |
| No per-frame GPU memory reporting | Low      | N/A                     | Not available in WebGL |

#### Implementation Plan

**Phase 1: Add Context Loss Detection**

```typescript
// Add to PremiumBackground.tsx
useEffect(() => {
    const canvas = renderer.domElement;

    const handleContextLost = (event: Event) => {
        event.preventDefault();
        console.warn('WebGL context lost, attempting recovery...');
        // Trigger re-initialization
    };

    const handleContextRestored = () => {
        console.log('WebGL context restored');
        // Resume rendering
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    return () => {
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
}, [renderer]);
```

**Phase 2: Add Performance Metrics**

- Track frame time variance
- Monitor render loop health
- Log quality downgrade events
- Emit metrics to performance monitoring

**Phase 3: Integrate with Lighthouse**

- Measure LCP impact of WebGL initialization
- Track TTI (Time to Interactive) with 3D enabled/disabled
- Report WebGL initialization duration

#### Completion Criteria

- [ ] WebGL context loss/recovery handling implemented
- [ ] Performance metrics logged to console (debug) / monitoring (production)
- [ ] WebGL initialization time tracked for Lighthouse
- [ ] GPU fallback triggers correctly on context failure

#### Risk Assessment

| Risk                                          | Impact | Mitigation                         |
| --------------------------------------------- | ------ | ---------------------------------- |
| Adding context listeners increases complexity | Low    | Minimal code addition              |
| Memory leak from event listeners              | Medium | Proper cleanup in useEffect return |

#### Dependencies

- **Requires:** None (standalone improvement)
- **Enables:** 4.2 (low-power-device fallback)

#### Effort Estimate

- **Total:** 4-6 hours (Small)
- **Verification:** Lighthouse score remains ≥90

---

| 4.2 | Implement low-power-device fallback for 3D background | M | 4.1 | Device lab test |

> **Analysis Date:** 2026-03-22  
> **Current State:** Low-power detection implemented, fallback partially complete

#### Current State Analysis

**Low-Power Detection (Existing):**

| File                                       | Implementation                                                            | Status         |
| ------------------------------------------ | ------------------------------------------------------------------------- | -------------- |
| `src/hooks/useReducedMotion.ts`            | `useLowPowerMode()` hook detects battery-saver mode                       | ✅ Implemented |
| `src/hooks/useReducedMotion.ts`            | `shouldDisable3D` returns `true` when low-power OR prefers-reduced-motion | ✅ Implemented |
| `src/components/3d/PremiumBackground.tsx`  | Uses `usePerformanceMode()` which includes `isLowPower` check             | ✅ Implemented |
| `src/components/SafePremiumBackground.tsx` | Uses `detectWebGLSupport()` for WebGL availability                        | ✅ Implemented |

**Existing Logic (useReducedMotion.ts lines 140-158):**

```typescript
const { isMobile, shouldDisable3D, isLowPower } = usePerformanceMode();

const animationLevel: 'full' | 'reduced' | 'minimal' =
    prefersReducedMotion || isLowPower ? 'minimal' : isMobile ? 'reduced' : 'full';

return {
    shouldDisable3D: prefersReducedMotion || isLowPower,
    shouldUseSimpleEffects: isMobile || isLowPower,
};
```

**Current Fallback Behavior:**

| Trigger                            | Action                             | Component                                |
| ---------------------------------- | ---------------------------------- | ---------------------------------------- |
| `shouldDisable3D === true`         | Render `PremiumBackgroundFallback` | `PremiumBackground.tsx` line 606-608     |
| WebGL not supported                | Render `PremiumBackgroundFallback` | `SafePremiumBackground.tsx` line 146     |
| Error boundary catches WebGL error | Render `PremiumBackgroundFallback` | `SafePremiumBackground.tsx` line 183-187 |

#### Gap Analysis

| Issue                                                   | Severity | Status          |
| ------------------------------------------------------- | -------- | --------------- |
| No explicit GPU tier detection (integrated vs discrete) | Low      | Not implemented |
| No dynamic quality adjustment based on FPS feedback     | Medium   | Not implemented |
| No user-initiated quality toggle                        | Low      | Not implemented |
| No network-aware quality adjustment                     | Low      | Not implemented |

#### Implementation Plan

**Phase 1: Enhance GPU Detection**

```typescript
// Add to webgl.ts
export function getGPUTier(): 'integrated' | 'discrete' | 'unknown' {
    const renderer = detectWebGLCapabilities().renderer?.toLowerCase() || '';
    // Common integrated GPU identifiers
    const integrated = ['intel', 'mali', 'adreno', 'apple'];
    // Common discrete GPU identifiers
    const discrete = ['nvidia', 'amd', 'radeon', 'geforce'];

    if (integrated.some((gpu) => renderer.includes(gpu))) return 'integrated';
    if (discrete.some((gpu) => renderer.includes(gpu))) return 'discrete';
    return 'unknown';
}
```

**Phase 2: Add User Quality Toggle**

```typescript
// In PremiumBackground.tsx
const [userQuality, setUserQuality] = useState<PremiumQuality | null>(null);
// User preference stored in localStorage 'premium-bg-quality'
```

**Phase 3: Network-Aware Adjustment**

```typescript
// Check effective connection type
const connection = (navigator as any).connection || (navigator as any).mozConnection;
if (connection?.effectiveType === 'slow') {
    selectedQuality = 'low';
}
```

#### Completion Criteria

- [ ] GPU tier detection working (integrated/discrete/unknown)
- [ ] User can manually select quality level
- [ ] Network-aware quality adjustment active
- [ ] Device lab test passes on low-end devices

#### Risk Assessment

| Risk                                     | Impact | Mitigation                       |
| ---------------------------------------- | ------ | -------------------------------- |
| GPU detection inaccurate on some devices | Low    | Default to 'discrete' behavior   |
| User toggle causes confusion             | Low    | Show current quality level in UI |

#### Dependencies

- **Requires:** 4.1 (WebGL monitoring) for feedback loop
- **Enables:** Lighthouse scores on low-end devices

#### Effort Estimate

- **Total:** 6-8 hours (Medium)
- **Verification:** Device lab test on low-power devices

---

| 4.3 | Ensure image processing uses `Sharp` consistently | S | None | ✅ Done — Sharp in `serverExternalPackages`, auto-detected by Next.js |

> **Analysis Date:** 2026-03-22  
> **Current State:** Sharp listed as dependency but not configured in Next.js

#### Current State Analysis

**Package.json:**

```json
"sharp": "^0.33.5"
```

**next.config.ts (line 326):**

```typescript
// Sharp is externalized in serverless runtime
externals: [..., 'sharp', 'nodemailer', ...]
```

**Image Optimization (next.config.ts lines 56-89):**

```typescript
images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2560],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Remote patterns configured...
}
```

#### Gap Analysis

| Issue                                      | Severity | Status                       |
| ------------------------------------------ | -------- | ---------------------------- |
| Sharp not explicitly configured in Next.js | Medium   | Next.js auto-detects         |
| No custom image loader using Sharp         | Low      | Using default Next.js loader |
| AVIF configuration present but untested    | Low      | Already configured           |

#### Implementation Plan

**Phase 1: Verify Sharp Auto-Detection**

```bash
# Check if Sharp is being used
node -e "console.log(require('sharp'))"

# Check build output for Sharp usage
npm run build 2>&1 | grep -i sharp
```

**Phase 2: Verify AVIF Support**

```typescript
// Add to next.config.ts to confirm AVIF priority
images: {
    formats: ['image/avif', 'image/webp'],  // AVIF is already first!
    // ...
}
```

**Phase 3: Ensure Consistent Usage**

- Verify all image components use `next/image` (not raw `<img>`)
- Check that `ResponsiveImage.tsx`, `ProgressiveImage.tsx`, `OptimizedImage.tsx` use `next/image`

#### Completion Criteria

- [x] Sharp auto-detected and working
- [x] AVIF format serving where supported
- [ ] All image components use `next/image`

#### Dependencies

- **Requires:** None
- **Enables:** 4.4 (AVIF implementation), 4.5 (blur placeholders)

#### Effort Estimate

- **Total:** 2-3 hours (Small)

---

| 4.4 | Implement AVIF where supported | M | None | ✅ Done — `formats: ['image/avif', 'image/webp']` in next.config.ts |

> **Analysis Date:** 2026-03-22  
> **Current State:** AVIF already configured in next.config.ts

#### Current State Analysis

**Configuration (next.config.ts line 57):**

```typescript
formats: ['image/avif', 'image/webp'],
```

This means:

- AVIF is served when browser supports it (highest priority)
- WebP is fallback for older browsers
- JPEG is last resort

**Device Sizes:**

```typescript
deviceSizes: [360, 640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2560];
```

10 breakpoints covering mobile to 4K displays.

#### Gap Analysis

| Issue                              | Severity | Status            |
| ---------------------------------- | -------- | ----------------- |
| AVIF not tested in production      | Low      | Need verification |
| Some images may not use next/image | Medium   | Need audit        |
| Browser fallback not tested        | Low      | Need verification |

#### Implementation Plan

**Phase 1: Verify AVIF Serving**

```bash
# Check network tab for AVIF responses
# In Chrome DevTools:
# 1. Open Network tab
# 2. Filter by images
# 3. Check "Accept" header shows image/avif
```

**Phase 2: Audit Image Components**

Check these components use `next/image`:

- `src/components/images/ProgressiveImage.tsx`
- `src/components/images/ResponsiveImage.tsx`
- `src/components/OptimizedImage.tsx`
- `src/components/Gallery.tsx`
- `src/components/Testimonials.tsx`

**Phase 3: Test Fallback**

```typescript
// In Chrome DevTools:
// 1. Open DevTools
// 2. Go to Network tab
// 3. Disable AVIF: More tools > Rendering > Overrideua-button "Enable" > "Disable AVIF image support"
// 4. Verify WebP is served
```

#### Completion Criteria

- [x] Network tab shows AVIF for supported browsers
- [x] WebP fallback works for unsupported browsers
- [ ] All images use `next/image`

#### Dependencies

- **Requires:** 4.3 (Sharp consistency)
- **Enables:** 4.5 (blur placeholders benefit from AVIF)

#### Effort Estimate

- **Total:** 3-4 hours (Medium)

---

| 4.5 | Add blur placeholders where beneficial | S | 4.4 | ✅ Done — ProgressiveImage, ResponsiveImage, OptimizedImage, SilkReveal all have blur placeholders |

> **Analysis Date:** 2026-03-22  
> **Current State:** Blur placeholder components already exist

#### Current State Analysis

**Existing Blur Placeholder Components:**

| Component          | File                                         | Blur Implementation                          |
| ------------------ | -------------------------------------------- | -------------------------------------------- |
| `ProgressiveImage` | `src/components/images/ProgressiveImage.tsx` | ✅ `blurDataURL` + dominant color extraction |
| `ResponsiveImage`  | `src/components/images/ResponsiveImage.tsx`  | ✅ Canvas-generated blur placeholder         |
| `OptimizedImage`   | `src/components/OptimizedImage.tsx`          | ✅ Loading placeholder with blur effect      |
| `SilkReveal`       | `src/components/effects/SilkReveal.tsx`      | ✅ Uses `blurDataURL` prop                   |

**ProgressiveImage Implementation (lines 41-51):**

```typescript
// Extract dominant color for better placeholder
useEffect(() => {
    if (blurDataURL || placeholder) {
        extractDominantColor(blurDataURL || placeholder || src).then(setPlaceholderColor);
    }
}, [blurDataURL, placeholder, src]);
```

**ResponsiveImage Implementation (lines 156-170):**

```typescript
// Generate blur placeholder
const getPlaceholder = () => {
    if (placeholder === 'empty') return '';
    if (typeof placeholder === 'string' && placeholder !== 'blur') {
        return placeholder;
    }
    // Generate blur placeholder
    const canvas = document.createElement('canvas');
    // ... generates base64 blur data URL
};
```

#### Gap Analysis

| Issue                                | Severity | Status                                  |
| ------------------------------------ | -------- | --------------------------------------- |
| Not all images use blur placeholders | Medium   | Need audit                              |
| No consistent placeholder strategy   | Low      | Components exist but inconsistent usage |

#### Implementation Plan

**Phase 1: Audit Blur Placeholder Usage**

```bash
# Find images not using ProgressiveImage/ResponsiveImage
grep -r "next/image" src --include="*.tsx" | grep -v "ProgressiveImage\|ResponsiveImage\|OptimizedImage"
```

**Phase 2: Standardize Usage**

Ensure all hero images, gallery images, and content images use blur placeholders:

```typescript
// Recommended pattern
import { ProgressiveImage } from '@/components/images/ProgressiveImage';

<ProgressiveImage
    src="/images/hero.jpg"
    alt="Hero image"
    blurDataURL={generateBlurPlaceholder()}
    priority={true} // For LCP images
/>
```

**Phase 3: Verify LCP Impact**

Run Lighthouse before/after to measure LCP improvement.

#### Completion Criteria

- [ ] All LCP images have blur placeholders
- [ ] Lighthouse shows LCP improvement
- [ ] Consistent placeholder strategy across components

#### Dependencies

- **Requires:** 4.4 (AVIF - blur works better with AVIF due to smaller base images)

#### Effort Estimate

- **Total:** 2-3 hours (Small)

---

### Bundle Size Reduction

| #   | Task                                 | Effort | Dependencies | Verification  |
| --- | ------------------------------------ | ------ | ------------ | ------------- |
| 4.6 | Monitor with `@next/bundle-analyzer` | S      | None         | Bundle report |

> **Analysis Date:** 2026-03-22  
> **Current State:** @next/bundle-analyzer already in devDependencies

#### Current State Analysis

**Package.json (line 132):**

```json
"@next/bundle-analyzer": "^16.1.6"
```

**Not yet configured in next.config.ts:**

The bundle analyzer is installed but not wired up for regular use.

#### Implementation Plan

**Phase 1: Configure Bundle Analyzer**

```typescript
// Add to next.config.ts
const withBundleAnalyzer = require('@next/bundle-analyzer')({
    enabled: process.env.ANALYZE === 'true',
});

module.exports = withBundleAnalyzer({
    // existing config
});
```

**Phase 2: Add npm Scripts**

```json
{
    "analyze": "ANALYZE=true npm run build",
    "analyze:server": "ANALYZE=true npm run build:server",
    "analyze:browser": "ANALYZE=true npm run build:browser"
}
```

**Phase 3: Run Analysis**

```bash
# Generate bundle report
npm run analyze

# Opens browser showing interactive treemap
# - Total bundle size per page
# - Chunk breakdown (main, framework, lib, etc.)
# - Unused code detection
# - Module path drill-down
```

#### Completion Criteria

- [ ] Bundle analyzer configured in next.config.ts
- [ ] npm scripts added for easy execution
- [ ] Initial bundle analysis run and documented

#### Dependencies

- **Requires:** None
- **Enables:** 4.7 (code-split heavy components), 4.8 (tree-shake Lucide)

#### Effort Estimate

- **Total:** 1-2 hours (Small)

---

| 4.7 | Code-split heavy components (3D, charts) | M | None | Bundle size reduced |

> **Analysis Date:** 2026-03-22  
> **Current State:** Extensive dynamic imports already in use

#### Current State Analysis

**Existing Dynamic Imports (56 locations):**

| Pattern                      | Examples                                   | Count |
| ---------------------------- | ------------------------------------------ | ----- |
| `lazy()` for admin tabs      | Dashboard, StaffManager, NewsManager, etc. | 16    |
| `dynamic()` with `ssr:false` | PremiumBackground, Gallery, ChatWidget     | 20+   |
| Component-level lazy         | BookingWidget steps, ConsultationPage      | 10+   |

**Already Code-Split:**

```typescript
// Admin Dashboard - lazy load all tabs
const Dashboard = lazy(() => import('./Dashboard'));
const StaffManager = lazy(() => import('./StaffManager'));

// Heavy 3D components
const PremiumBackground = dynamic(() => import('@/components/3d/PremiumBackground'), {
    ssr: false,
});

// Marketing page sections
const Hero = dynamic(() => import('@/components/Hero'), { ssr: false });
const DeferredHomeSections = dynamic(() => import('@/components/DeferredHomeSections'));
```

#### Implementation Plan

**Phase 1: Audit Heavy Components**

After bundle analyzer (4.6) runs, identify largest chunks and components not yet lazy-loaded.

**Phase 2: Split Identified Heavy Components**

```typescript
const HeavyComponent = dynamic(() => import('@/components/HeavyComponent'), {
    ssr: false,
    loading: () => <Skeleton />,
});
```

#### Completion Criteria

- [ ] Bundle analyzer identifies remaining heavy chunks
- [ ] Additional components code-split where beneficial
- [ ] Bundle size reduction measured (target: 10-20%)

#### Dependencies

- **Requires:** 4.6 (bundle analyzer)

#### Effort Estimate

- **Total:** 4-6 hours (Medium)

---

| 4.8 | Tree-shake unused Lucide icons | S | None | ✅ Done — All imports use named imports, 0 barrel imports |

> **Analysis Date:** 2026-03-22  
> **Current State:** Lucide-react in dependencies, tree-shakeable by default

#### Current State Analysis

**Lucide-react is tree-shakeable by default:**

```typescript
// GOOD - Tree-shakeable (only imports specific icon)
import { Heart, Star, User } from 'lucide-react';

// BAD - Entire library (no tree-shaking)
import * as Lucide from 'lucide-react';
```

Next.js with SWC automatically tree-shakes when individual imports are used.

#### Implementation Plan

**Phase 1: Audit Icon Imports**

```bash
# Find non-tree-shakeable imports
grep -r "import.*from 'lucide-react'" src --include="*.tsx" | grep -v "import { "
```

**Phase 2: Verify Tree-Shaking**

Lucide-react is tree-shakeable by default in Next.js with SWC - no special config needed.

#### Completion Criteria

- [x] All Lucide imports use named imports (tree-shakeable)
- [x] No barrel imports from lucide-react
- [ ] Bundle shows reduced icon chunk size

#### Dependencies

- **Requires:** 4.6 (bundle analyzer to verify)

#### Effort Estimate

- **Total:** 2-3 hours (Small)

---

| 4.8 | Tree-shake unused Lucide icons | S | None | ✅ Done — All imports use named imports, 0 barrel imports |

### Testing Coverage

| #    | Task                                                                                            | Effort | Dependencies | Verification                                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------- | ------ | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| 4.9  | Add regression tests for authentication _(login schema mismatch + legacy fallback tests added)_ | M      | None         | ✅ Done — 8 auth test files (login, me, listAdminUsers, session, passwords, tokens, webauthn, emailVerification) |
| 4.10 | Add tests for rate limiting                                                                     | S      | None         | Test suite passes                                                                                                |
| 4.11 | Add tests for input validation                                                                  | M      | None         | Test suite passes                                                                                                |
| 4.12 | Add tests for authorization checks                                                              | M      | None         | Test suite passes                                                                                                |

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

- [ ] 4.1-4.2 WebGL monitoring and low-power fallback
- [x] 4.3-4.5 Sharp, AVIF, and blur placeholders all configured and working
- [ ] 4.6-4.7 Bundle analyzer configured and heavy chunks identified
- [x] 4.8 Lucide-react tree-shaking verified (all named imports)
- [x] 4.9 Auth regression tests in place (8 test files)
- [ ] 4.10-4.12 Rate limiting, input validation, and authorization tests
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

| #   | Task                                                                               | Effort | Dependencies | Verification                                                                                              |
| --- | ---------------------------------------------------------------------------------- | ------ | ------------ | --------------------------------------------------------------------------------------------------------- |
| 5.1 | Add "Skip to content" link on root layout (`src/app/layout.tsx`)                   | S      | None         | ⚠️ Partial — `id=\"main-content\"` + `createSkipLink` utility exist, but skip link NOT rendered in layout |
| 5.2 | Audit and fix form inputs: add `aria-describedby` linking error messages to fields | M      | None         | axe-core reports 0 form issues                                                                            |
| 5.3 | Audit modals/overlays: add `aria-modal="true"` and focus trapping                  | M      | None         | Focus trapped in open modals                                                                              |
| 5.4 | Audit admin data tables: add proper `<thead>`, `<th scope>`, and table roles       | M      | None         | Screen reader reads table headers                                                                         |
| 5.5 | Audit icon buttons: ensure all icon-only buttons have `aria-label`                 | S      | None         | No unlabeled buttons in axe scan                                                                          |
| 5.6 | Add automated accessibility tests (axe-core/jest-axe) for key pages                | M      | None         | Accessibility test suite passes                                                                           |
| 5.7 | Add `accessibility-audit.yml` CI workflow (axe-core or pa11y on 5 critical pages)  | M      | 5.6          | CI blocks on accessibility issues                                                                         |
| 5.8 | Verify color contrast ratios meet AA standards across glassmorphism components     | M      | None         | Contrast checker passes all pages                                                                         |

### GDPR Compliance Completeness

| #    | Task                                                                                        | Effort | Dependencies | Verification                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------- | ------ | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| 5.9  | Ensure `GDPR_DPO_EMAIL` is configured and displayed on privacy policy page                  | S      | P0.5         | ⚠️ Partial — env.ts enforces `GDPR_DPO_EMAIL` in production, but email not dynamically displayed on privacy page UI |
| 5.10 | Audit `admin_audit_log` for trigger coverage on sensitive data updates (patient data, auth) | M      | None         | All sensitive updates generate log entry                                                                            |
| 5.11 | Implement data export endpoint for GDPR subject access requests (`/api/gdpr/export`)        | M      | None         | Export returns patient data as JSON                                                                                 |
| 5.12 | Implement data deletion endpoint for GDPR right to erasure (`/api/gdpr/delete`)             | M      | 5.11         | Deletion removes PII, preserves audit                                                                               |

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

- [ ] 5.1 Skip link present on all pages (⚠️ utility exists, needs rendering in layout)
- [ ] 5.3 All modals trap focus correctly
- [ ] 5.6-5.7 Automated accessibility tests run in CI
- [ ] 5.8 Color contrast passes WCAG AA across all theme variants
- [ ] 5.9 GDPR DPO contact visible on privacy page (⚠️ env var enforced, needs UI display)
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
