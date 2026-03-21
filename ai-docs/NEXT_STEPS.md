# AMC Platform - Next Steps Documentation

**Generated:** 2026-03-22  
**Version:** 2026.03.22-v1  
**Status:** Active Development Roadmap

---

## Executive Summary

This document synthesizes recent changes (as of March 2026), updated agent rules, security audit findings, and architectural decisions to provide clear next steps for the AMC luxury medical platform.

### Recent Major Changes (Last 30 Days)

| Feature                      | Status      | Date       | Priority |
| ---------------------------- | ----------- | ---------- | -------- |
| **Security Vulnerabilities** | ✅ COMPLETE | 2026-03-15 | Critical |
| Translation RBAC/Auth Audit  | ✅ Complete | 2026-03-15 | High     |
| Public API Sliding Window RL | ✅ Complete | 2026-03-15 | High     |
| Advanced Pricing System      | ✅ Complete | 2026-03-15 | High     |
| Session Management           | ✅ Complete | 2026-03-14 | High     |
| Authentication Enhancements  | ✅ Complete | 2026-03-14 | High     |
| Country Markets SEO Pages    | ✅ Complete | 2026-03-22 | High     |
| Medical Travel Wizard        | ✅ Complete | 2026-03-22 | High     |
| Performance Infrastructure   | ✅ Complete | 2026-03-22 | Medium   |
| International SEO            | ✅ Complete | 2026-03-12 | Medium   |
| SEO Management System        | ✅ Complete | 2026-03-04 | High     |
| Patient Content Management   | ✅ Complete | 2026-03-03 | High     |
| News Block Editor            | ✅ Complete | 2026-03-02 | Medium   |
| Security Audit Findings      | ✅ Complete | 2026-03-11 | High     |
| Glassmorphism Design System  | ✅ Complete | 2026-02-28 | Medium   |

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

## ✅ Phase 1: Security Remediation - COMPLETED (2026-03-15)

### All Critical Vulnerabilities Fixed

| ID  | Vulnerability                                    | Status   | Date Fixed |
| --- | ------------------------------------------------ | -------- | ---------- |
| C1  | Missing Authentication on News Endpoints         | ✅ FIXED | 2026-03-14 |
| C2  | Missing Authentication on Services Endpoints     | ✅ FIXED | 2026-03-14 |
| C3  | Missing Authentication on Services Update/Delete | ✅ FIXED | 2026-03-14 |
| C4  | Missing Authentication on Procedure Update       | ✅ FIXED | 2026-03-14 |
| C5  | Missing Authentication on News Update/Delete     | ✅ FIXED | 2026-03-14 |
| C6  | Weak JWT Secret Fallback in Production           | ✅ FIXED | 2026-03-14 |
| C7  | Rate Limiting on Testimonials Endpoint           | ✅ FIXED | 2026-03-15 |

### High Severity Issues

| ID  | Vulnerability                                | Status   | Date Fixed |
| --- | -------------------------------------------- | -------- | ---------- |
| H1  | Error Message Stack Trace Exposure           | ✅ FIXED | 2026-03-14 |
| H2  | Privacy Requests Endpoint Exposes Config     | ✅ FIXED | 2026-03-14 |
| H3  | Dashboard Endpoints Inconsistent Auth        | ✅ FIXED | 2026-03-14 |
| H4  | Content-Locations Search Parameter Injection | ✅ FIXED | 2026-03-14 |
| H5  | Input Length Validation                      | ✅ FIXED | 2026-03-14 |

### Authentication & Session Features Implemented

1. **Superadmin Bootstrap** - `SUPERADMIN_PASSWORD` required in production
2. **Email Verification** - Admin user email verification system
3. **Session Management** - `AdminSessionManager` with session overview and termination
4. **Case-Insensitive Email Lookup** - Normalized email handling
5. **Legacy Superadmin Support** - Email alias support for backward compatibility
6. **Audit Logging** - Superadmin user management with audit trail

---

## 🔒 Phase 2: Security Hardening (Next 30 Days)

### Remaining Security Items

#### PII & Logging

- [x] Audit all logs for PII exposure (review `lib/logger.ts`) ✅ 2026-03-15
- [x] Ensure GDPR data request logs don't contain PII ✅ 2026-03-15
- [x] Verify medical-travel dossier email doesn't log SMTP credentials ✅ 2026-03-15

**Completed hardening (2026-03-15):**

- Expanded `src/lib/sanitizeSensitiveData.ts` with direct PII pattern redaction (email, phone, IP, SSN/PESEL, passport-like IDs, IBAN, payment card)
- Replaced full error-object logging in `lib/withErrorHandling.ts` with allowlisted safe error details (`errorName`, `errorMessage`, `errorCode`, `statusCode`)
- Added safe metadata allowlisting via `src/lib/safeLogContext.ts` for GDPR and medical-travel dossier logging paths
- Added regression tests for sanitizer and safe error logging behavior

#### Input Validation

- [x] Add prompt injection sanitization to AI endpoints ✅ 2026-03-15
- [x] Implement more robust validation on booking endpoints ✅ 2026-03-15
- [x] Add XSS protection to chatbot message endpoint ✅ 2026-03-15

**Completed hardening (2026-03-15):**

- Added centralized security validators in `src/server/validators/security.ts` with recursive prompt-injection detection, strict date/time schemas, HTML sanitization, and context-aware output encoding helpers
- Added consistent API validation and rate-limit responses in `src/server/utils/validationResponses.ts` with structured validation issue payloads and security logging
- Applied AI endpoint request schema hardening and prompt-injection defenses on `src/app/api/ai/*` write routes (`fill-form`, `fill-form-multilingual`, `analytics-report`, `local-seo-assist`, `generate-location-content`)
- Applied booking multi-layer validation and per-endpoint rate limiting across `src/app/api/bookings/*` routes and `src/server/controllers/booking.ts`
- Added chatbot message endpoint hardening in `src/app/api/chatbot/message/route.ts`: payload limits, sanitization before storage/response, dangerous protocol neutralization, CSP/security headers, and abuse rate limiting
- Added regression tests for attack vectors and edge cases in `src/server/validators/security.test.ts`, `src/server/validators/booking.test.ts`, and route-level coverage in `src/app/api/chatbot/message/route.test.ts`

#### API Security

- [x] Add RBAC granularity to content-translations endpoints ✅ 2026-03-15
- [x] Review all protected endpoints for consistent authorization ✅ 2026-03-15
- [x] Implement additional rate limiting on public endpoints ✅ 2026-03-15

**Completed hardening (2026-03-15):**

- Added fine-grained translation permissions in `src/app/api/translations/rbac.ts`:
- `translation:read`
- `translation:write`
- `translation:review`
- `translation:publish`
- Implemented role capability mapping and inheritance from content-level permissions (e.g. `content:*:manage` → translation read/write/review for matching entity types).
- Applied granular authorization checks across content-translations endpoints:
- `src/app/api/translations/config/route.ts` (`GET` requires `translation:read`)
- `src/app/api/translations/batch/route.ts` (`POST` requires `translation:read`)
- `src/app/api/translations/auto-translate/route.ts` (`POST` requires `translation:write`)
- `src/app/api/translations/[entityType]/[entityId]/route.ts`: `GET` → `translation:read`, `PUT` → `translation:write`, `PATCH` → `translation:review` (or `translation:publish` when `verifyAllAutoTranslated=true`), `DELETE` → `translation:publish`
- Added strict dynamic target validation (`entityType` allowlist and positive numeric `entityId`) on translations routes to reduce IDOR-style misuse.
- Performed protected-endpoint authorization audit using `scripts/security/audit-protected-endpoints.mjs`; latest report: `summaries/protected-endpoints-audit-2026-03-15.md` (0 sensitive-route auth gaps).
- Fixed inconsistent protection on `src/app/api/data/route.ts` by requiring superadmin auth for both `GET` and `POST`.

**Rate limiting improvements (2026-03-15):**

- Upgraded middleware throttling to sliding-window strategy:
- Added `checkSlidingWindowRateLimit` in `src/server/utils/rateLimit.ts` and applied method-aware/tier-aware limits in `src/middleware/rateLimiting.ts`.
- Added stricter limits for public write operations and more permissive limits for read operations, with authenticated-tier allowances.
- Expanded public endpoint coverage in middleware route classification (including booking availability/consultation, locations/content-locations, exchange rates, optimize-image, and visits).
- Added consistent response headers for throttled responses:
- `Retry-After`
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`
- `X-RateLimit-Tier`
- `X-RateLimit-Policy`

**Configuration / environment changes:**

- No new environment variables introduced.
- Rate-limit tuning is currently code-configured in `src/middleware/rateLimiting.ts` (`DEFAULT_LIMIT`, `ENDPOINT_CONFIGS`).

**Breaking changes / integration notes:**

- Translation management integrations now require authenticated admin context for:
- `/api/translations/config` (`GET`)
- `/api/translations/batch` (`POST`)
- `/api/translations/[entityType]/[entityId]` (`GET`, `PUT`, `PATCH`, `DELETE`)
- Translation verification/publish workflows now enforce stricter privilege boundaries:
- `PATCH` with `verifyAllAutoTranslated=true` requires publish-level permission.
- `DELETE` requires publish-level permission.
- Clients using invalid translation targets now receive `400` (`unknown entity type` / `invalid entityId`) instead of broad query behavior.

#### Security Headers

- [x] Strengthen security headers in `middleware.ts` ✅ 2026-03-15
- [x] Add CORS policy to API routes ✅ 2026-03-15

**Implemented hardening (2026-03-15):**

- Added centralized security response headers in `src/middleware.ts` for app and API traffic:
- `Content-Security-Policy` with strict `default-src 'self'` and explicit `script-src`/`script-src-elem` allowlists
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restrictions (`camera`, `microphone`, `geolocation`, and other high-risk browser capabilities disabled by default; `payment` limited to same-origin)

**CORS policy configuration (all `src/app/api/**` routes):\*\*

- Added middleware-level CORS enforcement in `src/middleware.ts` for every `/api/*` endpoint.
- Preflight handling implemented for `OPTIONS` requests with `Origin` + `Access-Control-Request-Method`:
- Allowed methods: `GET, POST, PUT, DELETE, OPTIONS`
- Allowed headers: `Content-Type, Authorization, X-Requested-With, x-request-id, Accept, Origin`
- Credentials support enabled: `Access-Control-Allow-Credentials: true`
- `Access-Control-Max-Age: 86400` for successful preflight caching
- Dynamic origin allowlist support with strict origin reflection only when origin is trusted.

**Permitted origins:**

- Comma-separated list from `CORS_ALLOWED_ORIGINS` environment variable (required for cross-origin frontend integrations).
- Current application origin (`request.nextUrl.origin`) is always permitted.
- Development-only fallback origins when `NODE_ENV !== 'production'`:
- `http://localhost:3000`
- `http://127.0.0.1:3000`

**Configuration / environment changes:**

- New optional environment variable: `CORS_ALLOWED_ORIGINS`
- Format: `https://app.example.com,https://admin.example.com`
- Recommendation: explicitly set all trusted frontend origins in production; avoid wildcard origins when credentials are enabled.

**Breaking changes / integration notes:**

- Cross-origin requests to `/api/*` from non-allowlisted origins are now denied at middleware level (preflight returns `403`).
- Frontend clients must send requests from an allowlisted origin and include only allowed request headers for successful preflight.
- Route-local wildcard CORS headers were removed from `src/app/api/optimize-image/route.ts`; this endpoint now follows the shared API CORS policy.

---

## Phase 2: Architecture Stabilization (Next 2 Weeks)

### Domain Module Consolidation

Recent additions (Patient Content, SEO Management, News Block Editor) need to follow the domain-driven structure:

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

**Action Items:**

1. **SEO Domain Module**
    - Create `src/domains/seo/` for SEO utilities
    - Move `procedureSeo.ts`, `staffSeo.ts`, `seoSentinel.ts`, `seoQuality.ts`
    - Consolidate types in `src/domains/seo/types/`

2. **Content Domain Module**
    - Create `src/domains/content/` for content management
    - Include Patient Content, News, Testimonials
    - Unify content validation schemas

3. **API Route Standardization**
    - Ensure all routes use `lib/withErrorHandling.ts`
    - Ensure all routes use `lib/logger.ts`
    - Ensure all routes propagate `x-request-id`
    - Return `{ success, data?, error? }` envelope

### Server Layer Pattern Enforcement

Current structure under `src/server/`:

```
controllers/     # Request handlers (auth, booking, news, patient, procedures, services, staff)
services/        # Business logic (authService, bookingService, newsService, patientService,
                 #   proceduresService, servicesService, staffService, staffPublicService)
repositories/    # Data access (booking, news, patient, procedures, services, staff, user)
validators/      # Input validation (auth, booking, news, patient, procedures, services, staff)
utils/           # Utilities (rateLimit, withLogging)
```

**Required Actions:**

- Move inline validation from controllers to `validators/`
- Ensure all controllers delegate to services
- Ensure all services delegate to repositories
- No direct DB access from controllers

---

## 📋 Recommended Next Steps (Prioritized)

Based on the current state of the platform, here are the recommended next steps in order of priority:

### 🚨 Priority 1: Complete Security Hardening (Week 1-2)

1. **Audit PII in Logs**
    - ✅ Review `lib/logger.ts` for any PII exposure (completed 2026-03-15)
    - ✅ Verify GDPR data request logs don't contain personal data (completed 2026-03-15)
    - ✅ Check medical-travel dossier email handling (completed 2026-03-15)

2. **Input Validation Enhancement**
    - ✅ Prompt injection sanitization on AI endpoints (completed 2026-03-15)
    - ✅ Robust booking endpoint validation and rate limiting (completed 2026-03-15)
    - ✅ Chatbot XSS protection, output encoding, and CSP headers (completed 2026-03-15)

3. **Complete Rate Limiting Rollout**
    - ✅ Sliding-window middleware limits implemented for public API surface (completed 2026-03-15)
    - ✅ Consistent rate-limit headers added (completed 2026-03-15)
    - Follow-up: add metrics dashboard for 429 rates and per-endpoint tuning by traffic profile

### 🎯 Priority 2: Feature Polish (Week 2-4)

1. **SEO Sentinel Integration**
    - Integrate `seoSentinel.ts` validation into publish workflows
    - Add gating logic to prevent low-SEO-score content publication
    - Implement indexation monitoring

2. **Patient Content Frontend**
    - Create `PatientContentList` component for `/dla-pacjentow`
    - Implement category grouping and filtering
    - Add download tracking UI

3. **News Block Editor Expansion**
    - Add Video block type
    - Add Embed block type (YouTube, Vimeo)
    - Add Gallery/Carousel block type

4. **Chatbot Safety**
    - Add medical disclaimer to all responses
    - Implement emergency detection and escalation
    - Add conversation audit logging

### ⚡ Priority 3: Performance & Quality (Ongoing)

1. **Lighthouse Optimization**
    - Target ≥ 90 on all metrics
    - Monitor WebGL context usage
    - Implement fallback for low-power devices

2. **Bundle Size Reduction**
    - Monitor with `@next/bundle-analyzer`
    - Code-split heavy components (3D, charts)
    - Tree-shake unused Lucide icons

3. **Testing Coverage**
    - Add regression tests for authentication
    - Add tests for rate limiting
    - Add tests for input validation

4. **Security Monitoring Follow-up**
    - Add CI execution for `scripts/security/audit-protected-endpoints.mjs` and fail on new sensitive-route auth gaps
    - Add periodic review of translation role assignments and publish privileges
    - Add observability for rate-limit events (429 counts, top IP buckets, top constrained endpoints)

### 🏗️ Priority 4: Architecture Improvements (Month 2-3)

1. **Domain Module Consolidation**
    - Create `src/domains/seo/` for SEO utilities
    - Create `src/domains/content/` for content management
    - Ensure all modules follow domain-driven structure

2. **Server Layer Pattern Enforcement**
    - Move inline validation from controllers to `validators/`
    - Ensure all controllers delegate to services
    - No direct DB access from controllers

3. **API Route Standardization**
    - Ensure all routes use `lib/withErrorHandling.ts`
    - Ensure all routes use `lib/logger.ts`
    - Ensure all routes propagate `x-request-id`
    - Return `{ success, data?, error? }` envelope

---

## Phase 3: Feature Completion (Next 4 Weeks)

### SEO Management System (95% Complete)

**Remaining Tasks:**

1. **SEO Sentinel Integration**
    - Integrate `seoSentinel.ts` validation into publish workflows
    - Add gating logic to prevent low-SEO-score content publication
    - Implement indexation monitoring

2. **Sitemap Regeneration**
    - Auto-regenerate sitemap on content publish
    - Add `lastmod` timestamps for all entities
    - Implement sitemap index for large datasets

3. **Schema.org Enhancement**
    - Expand `medicalSchema.ts` builders
    - Add Location-based structured data
    - Implement BreadcrumbList schemas

### Patient Content Management (90% Complete)

**Remaining Tasks:**

1. **Frontend Display Components**
    - Create `PatientContentList` component for `/dla-pacjentow`
    - Implement category grouping and filtering
    - Add download tracking UI for resources

2. **Content Scheduling**
    - Implement scheduled publish via cron job
    - Add `scheduled_publish_at` field validation
    - Create notification system for scheduled content

3. **Translation Workflow**
    - Integrate with existing TranslationTabs
    - Add translation completeness validation
    - Implement fallback to default locale

### News Block Editor (85% Complete)

**Remaining Tasks:**

1. **Block Type Expansion**
    - Add Video block type
    - Add Embed block type (YouTube, Vimeo)
    - Add Gallery/Carousel block type

2. **Paste Handling Enhancement**
    - Improve Word/Google Docs paste conversion
    - Add Markdown paste support
    - Implement URL auto-embed (link preview)

3. **SEO Integration**
    - Auto-generate SEO fields from news content
    - Add readability analysis for news articles
    - Implement keyword suggestions

### Chatbot Enhancements (80% Complete)

**Remaining Tasks:**

1. **Admin Language Rule**
    - Implement automatic language detection from dashboard context
    - Add persistent language selection
    - Test multi-language conversation flows

2. **Safety Guardrails**
    - Add medical disclaimer to all responses
    - Implement emergency detection and escalation
    - Add conversation audit logging

---

## Phase 4: Performance & Quality (Ongoing)

### Lighthouse Optimization

**Target:** ≥ 90 on all metrics

**Current Focus Areas:**

1. 3D Background (`PremiumBackground.tsx`)
    - Already lazy-loaded ✓
    - Monitor WebGL context usage
    - Implement fallback for low-power devices

2. Image Optimization
    - Use `Sharp` for all image processing
    - Implement AVIF format where supported
    - Add blur placeholders

3. Bundle Size
    - Monitor with `@next/bundle-analyzer`
    - Code-split heavy components (3D, charts)
    - Tree-shake unused Lucide icons

### Glassmorphism Design System

**Components Updated (Complete):**

- ✅ `StaffCarousel` - Premium glass cards with wave animations
- ✅ `GlassPanel` - Multi-layer glassmorphism with scroll animations
- ✅ `HeroSection` - Premium logo section with animated gradient
- ✅ `Partners` - Glassmorphism section design
- ✅ `Testimonials` - Navigation and enhanced card styling
- ✅ `News` - Premium glassmorphism design
- ✅ `ConsultationPage` - Premium effects

**Design Tokens:**

```css
--beige-richest-hex: #cea277; /* Gold accent */
--beige-cashmere-hex: #f0e8ef; /* Light backgrounds */
--beige-iris-hex: #ede8f5; /* Secondary backgrounds */
--dark-plum: #2d202c; /* Base text/dark backgrounds */
```

---

## Agent Rules Summary

### Mandatory Reading Order (For ALL Tasks)

| Priority | File                      | Purpose                         |
| -------- | ------------------------- | ------------------------------- |
| 1        | `ai-docs/architecture.md` | System architecture overview    |
| 2        | `ai-docs/file-map.md`     | File locations and purposes     |
| 3        | `ai-docs/dependencies.md` | Key dependencies and why chosen |
| 4        | `ai-docs/api-map.md`      | API endpoints and data flow     |
| 5        | `ai-docs/components.md`   | Component hierarchy             |
| 6        | `ai-docs/flows.md`        | Critical workflows              |
| 7        | `ai-docs/roadmap.md`      | Comprehensive context           |

### Mode-Specific Rules

| Mode      | Rules File                     | When to Use                    |
| --------- | ------------------------------ | ------------------------------ |
| Code      | `.kilocode/rules/code.md`      | Feature development, bug fixes |
| Architect | `.kilocode/rules/architect.md` | Planning, design, architecture |
| Debug     | `.kilocode/rules/debug.md`     | Bug investigation              |
| Review    | `.kilocode/rules/review.md`    | Code review, analysis          |

### Development Workflow (MANDATORY)

```bash
# Before finishing ANY task:
npm run typecheck && npm run lint && npm run build
```

**If any fail → fix before returning.**

---

## Database Migrations Reference

### Recent Migrations (March 2026)

| Script                                  | Purpose                          | Status     |
| --------------------------------------- | -------------------------------- | ---------- |
| `scripts/add-procedure-seo-columns.sql` | 11 SEO columns for procedures    | ✅ Applied |
| `scripts/add-staff-seo-columns.sql`     | 12 SEO columns for staff         | ✅ Applied |
| `scripts/add-patient-content-table.sql` | Patient content tables           | ✅ Applied |
| `scripts/add-location-tables.sql`       | Location-based SEO tables        | ✅ Applied |
| `scripts/add-ai-content-queue.sql`      | AI generation queue              | ✅ Applied |
| `scripts/add-price-catalog-tables.sql`  | Price catalog & doctor overrides | ✅ Applied |
| `scripts/add-exchange-rates-tables.sql` | Exchange rate system tables      | ✅ Applied |

### Migration Rules

- **ALWAYS:** Write idempotent SQL
- **ALWAYS:** Use guarded ALTERs
- **ALWAYS:** Backward compatible migrations
- **NEVER:** Breaking schema changes without guards
- **NEVER:** Use Prisma or additional ORMs

---

## Component Type Guidelines

### Server Components (Default)

```tsx
// No 'use client' directive
import { db } from '@/db/drizzle';

export default async function ProcedureList() {
    const data = await db.query.procedures.findMany();
    return (
        <ul>
            {data.map((p) => (
                <li key={p.id}>{p.name}</li>
            ))}
        </ul>
    );
}
```

**Use for:** Database queries, SEO-critical content, static rendering

### Client Components

```tsx
'use client';

import { useState } from 'react';

export default function InteractiveWidget() {
    const [state, setState] = useState();
    // ... interactive logic
}
```

**Use for:** React hooks, browser APIs, animations, user interactions

---

## Testing Strategy

### Unit Tests (Vitest)

```bash
# Run all tests
npm run test

# Run with coverage
npm run test:coverage

# Run specific file
npx vitest run src/domains/medical-travel/services/__tests__/validation.test.ts
```

### E2E Tests (Playwright)

```bash
# Run all E2E tests
npx playwright test

# Run specific test
npx playwright test tests/booking-flow.spec.ts

# Generate report
npx playwright show-report
```

### Security Tests

- Add regression tests for authentication bypass
- Add tests for rate limiting
- Add tests for input validation
- Add tests for authorization checks

---

## Key Contacts & Resources

### Documentation

- [Architecture Reference](ai-docs/ARCHITECTURE_REFERENCE.md) - Comprehensive technical reference
- [API Map](ai-docs/api-map.md) - All API endpoints
- [Component Guide](ai-docs/components.md) - Component patterns
- [Flows](ai-docs/flows.md) - Critical workflows
- [Glossary](ai-docs/glossary.md) - Terminology

### Security

- [Security Audit Report](../SECURITY_AUDIT_REPORT_2026-03-05.md) - Current vulnerabilities
- [Middleware Security](../middleware.ts) - Security headers and auth
- [Error Handling](../lib/withErrorHandling.ts) - Safe error responses

### Configuration

- [Next.js Config](../next.config.ts) - Build and security config
- [Database Schema](../src/db/schema.ts) - Drizzle ORM schema
- [Theme Presets](../src/data/themePresets.ts) - Design system tokens

---

## Success Metrics

### Security

- [ ] Zero Critical vulnerabilities
- [ ] Zero High severity vulnerabilities
- [ ] All API endpoints authenticated appropriately
- [ ] Rate limiting on all public endpoints

### Performance

- [ ] Lighthouse ≥ 90 on all metrics
- [ ] Load time < 2s
- [ ] First Contentful Paint < 1s
- [ ] Time to Interactive < 3s

### Quality

- [ ] TypeScript strict mode - zero errors
- [ ] ESLint - zero errors
- [ ] Build succeeds without warnings
- [ ] All tests pass

### Features

- [ ] SEO Management fully operational
- [ ] Patient Content Management deployed
- [ ] News Block Editor stable
- [ ] Chatbot enhanced and tested

---

## Change Log

- 2026-03-22 · 2026.03.22-v1 · Full ai-docs audit: updated all 8 docs to reflect current structure (183+ routes, 8 domains, country-markets, medical-travel, 22 perf modules, security hardening state)
- 2026-03-15 · 2026.03.15-v4 · Translation RBAC granularity, protected-route auth audit, and sliding-window public API rate limiting
- 2026-03-15 · 2026.03.15-v3 · Input validation hardening complete: AI injection defense, bookings validation, chatbot XSS/CSP/tests
- 2026-03-15 · 2026.03.15-v2 · Security vulnerabilities fixed, session management, pricing system completed
- 2026-03-05 · 2026.03.05-v1 · Initial next steps documentation

---

**Document Status:** Active  
**Next Review:** 2026-04-05  
**Owner:** AMC AGENT
