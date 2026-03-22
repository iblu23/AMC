# AMC Platform - Next Steps Documentation

**Generated:** 2026-03-22  
**Version:** 2026.03.22-v3  
**Status:** Active Action Roadmap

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

| Priority | Area                       | Owner | Risk | Target Date | Progress |
| -------- | -------------------------- | ----- | ---- | ----------- | -------- |
| P1       | Security monitoring        | TBD   | 🟢   | 2026-04-05  | 📋       |
| P2       | Architecture stabilization | TBD   | 🟡   | 2026-04-19  | 📋       |
| P3       | Feature completion         | TBD   | 🟢   | 2026-04-15  | 📋       |
| P4       | Performance & quality      | TBD   | 🟡   | 2026-04-30  | 📋       |

> **Note:** Assign specific owners (e.g., "Backend Team", "Frontend Team", "Security Team", "DevOps") before execution.

---

## Executive Summary

The platform has completed the major March 2026 security remediation and several major feature deliveries. The remaining work is concentrated in four areas:

1. Security monitoring follow-through and operationalization
2. Architecture consolidation and server-layer standardization
3. Feature completion for SEO, patient content, news editing, and chatbot safety
4. Performance and quality improvements around Lighthouse, bundle size, and regression coverage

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

| Priority | Area                    | Goal                                                                      | Status      | Risk | Dependencies |
| -------- | ----------------------- | ------------------------------------------------------------------------- | ----------- | ---- | ------------ |
| P1       | Security monitoring     | Turn completed hardening into automated monitoring and review loops       | In progress | 🟢   | None         |
| P2       | Feature polish          | Close remaining gaps in SEO, patient content, news editor, and chatbot    | In progress | 🟢   | P1           |
| P3       | Performance and quality | Improve Lighthouse, reduce bundle size, expand regression coverage        | In progress | 🟡   | P2           |
| P4       | Architecture            | Align SEO/content modules and route patterns with domain-driven structure | Planned     | 🟡   | P3           |

### Priority Dependencies

```
P1 (Security) → P2 (Features) → P3 (Performance) → P4 (Architecture)
    │              │              │                 │
    └──────────────┴──────────────┴─────────────────┴──→ Production
```

**Execution Rule:** Each priority should achieve stability (≥80% criteria checked) before the next priority receives focus. Critical blocks escalate immediately.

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

### Risks & Mitigations

| Risk                                          | Impact | Mitigation                                |
| --------------------------------------------- | ------ | ----------------------------------------- |
| R1.1: Dashboard overload from false positives | Medium | Tune thresholds after 1 week of data      |
| R1.2: CI false positives causing delays       | Medium | Implement allowlist for known safe routes |

### Security Completion Criteria

- [ ] 1.1 Sensitive-route auth audit runs automatically in CI
- [ ] 1.2 Rate-limit telemetry is visible in operational reporting
- [ ] 1.3 Translation publish/review permissions have an ongoing review process
- [ ] Security monitoring dashboard is live and alerting

### Key Files

- `scripts/security/audit-protected-endpoints.mjs`
- `src/middleware/rateLimiting.ts`
- `src/server/utils/rateLimit.ts`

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

| #   | Task                                                                                                                                                      | Effort | Dependencies | Verification                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ | -------------------------------------------- |
| 2.1 | **SEO Domain Module** - Create `src/domains/seo/` and move `procedureSeo.ts`, `staffSeo.ts`, `seoSentinel.ts`, `seoQuality.ts`                            | L      | None         | Domain module exists with all SEO utilities  |
| 2.2 | **Content Domain Module** - Create `src/domains/content/` with Patient Content, News, Testimonials                                                        | L      | None         | Domain module exists with unified validation |
| 2.3 | **API Route Standardization** - All routes use `lib/withErrorHandling.ts`, `lib/logger.ts`, propagate `x-request-id`, return `{ success, data?, error? }` | M      | 2.1, 2.2     | Lint check passes                            |
| 2.4 | **Server Layer Enforcement** - Move inline validation from controllers to `validators/`, ensure delegation pattern                                        | M      | 2.3          | Code review                                  |
| 2.5 | **Drizzle Raw SQL Cleanup** - Convert 101 raw `query()` calls to Drizzle ORM queries. See findings below.                                               | L      | None         | All repositories use Drizzle queries          |


### Existing SEO/Content Files to Consolidate

**SEO Files (to move to `src/domains/seo/`):**

- `src/lib/seo/procedureSeo.ts` → `src/domains/seo/services/`
- `src/lib/seo/staffSeo.ts` → `src/domains/seo/services/`
- `src/lib/seoSentinel.ts` → `src/domains/seo/services/`
- `src/lib/seoQuality.ts` → `src/domains/seo/services/`
- `src/lib/medicalSchema.ts` → `src/domains/seo/services/`

**Content Files (to move to `src/domains/content/`):**

- Patient Content: `src/server/controllers/patientContent.ts`, `src/server/services/patientContentService.ts`
- News: `src/server/controllers/news.ts`, `src/server/services/newsService.ts`
- Testimonials: `src/server/controllers/testimonials.ts`

### Risks & Mitigations

| Risk                                            | Impact | Mitigation                                                  |
| ----------------------------------------------- | ------ | ----------------------------------------------------------- |
| R2.1: Breaking existing imports during refactor | High   | Create alias exports in old locations, deprecation warnings |
| R2.2: Large refactor causing regression         | High   | Comprehensive test coverage before/during, feature flags    |
| R2.3: Team capacity for large effort            | Medium | Split into 2-week sprints with milestones                   |

### Architecture Completion Criteria

- [ ] 2.1 SEO utilities are consolidated into a dedicated domain module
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

| #    | Task                                    | Effort | Dependencies | Verification      |
| ---- | --------------------------------------- | ------ | ------------ | ----------------- |
| 4.9  | Add regression tests for authentication | M      | None         | Test suite passes |
| 4.10 | Add tests for rate limiting             | S      | None         | Test suite passes |
| 4.11 | Add tests for input validation          | M      | None         | Test suite passes |
| 4.12 | Add tests for authorization checks      | M      | None         | Test suite passes |

### Risks & Mitigations

| Risk                                            | Impact | Mitigation                    |
| ----------------------------------------------- | ------ | ----------------------------- |
| R4.1: WebGL fallback breaks existing animations | Medium | Feature flag, gradual rollout |
| R4.2: Bundle splitting causes layout shifts     | Medium | Use stable layout components  |
| R4.3: New tests have false positives            | Medium | Run in CI before merge        |

### Performance Completion Criteria

- [ ] 4.1-4.5 Lighthouse scores reach or stay above `90`
- [ ] 4.2 Low-power devices avoid WebGL-heavy failure paths
- [ ] 4.6-4.8 Heavy client bundles are split or reduced
- [ ] 4.9-4.12 Security-sensitive areas have regression coverage

### Key References

- Performance modules: `src/lib/performance/`
- Lighthouse config: `lighthouserc.json`
- Bundle analysis: `next.config.ts` (analyze button)
- Tests: `src/**/*.test.ts`, `src/**/*.spec.ts`

---

## Success Metrics

### Security (P1)

- [ ] Zero new Critical vulnerabilities
- [ ] Zero new High severity vulnerabilities
- [ ] Sensitive endpoints remain authenticated appropriately
- [ ] Public endpoints remain covered by rate limiting and monitoring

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

| Area          | Files                                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| Auth/Security | `middleware.ts`, `src/server/security/`, `src/server/services/auth/core/`     |
| SEO           | `src/lib/seoSentinel.ts`, `src/lib/seoQuality.ts`, `src/lib/medicalSchema.ts` |
| Performance   | `src/lib/performance/`, `src/hooks/usePageLoad.ts`                            |
| Testing       | `src/**/*.test.ts`, `src/**/*.spec.ts`, `playwright.config.ts`                |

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

---

## Change Log

- 2026-03-22 · 2026.03.22-v3 · Added owners, target dates, effort estimates, risk assessments, dependencies, key files, cross-references, and glossary
- 2026-03-22 · 2026.03.22-v2 · Split completed work into `COMPLETED_WORK.md` and reduced `NEXT_STEPS.md` to active items only
- 2026-03-22 · 2026.03.22-v1 · Full ai-docs audit: updated all 8 docs to reflect current structure

---

**Document Status:** Active  
**Next Review:** 2026-04-05  
**Owner:** AMC AGENT  
**Assigned Owners:** P1: Security/DevOps | P2: Backend Team | P3: Frontend/DevOps | P4: Frontend/DevOps
