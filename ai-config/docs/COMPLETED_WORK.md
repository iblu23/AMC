# AMC Platform - Completed Work

**Generated:** 2026-03-22 · **Updated:** 2026-04-19  
**Version:** 2026.04.19-v2  
**Status:** Delivery Archive

---

## Purpose

This document captures work that has already been completed and moved out of [NEXT_STEPS.md](./NEXT_STEPS.md) so the active roadmap can stay focused on remaining execution.

---

## Recent Major Changes (2026-03-29 → 2026-04-19)

| Feature / Area                                      | Status      | Date       | Priority |
| --------------------------------------------------- | ----------- | ---------- | -------- |
| **Unified Price List system**                       | ✅ Complete | 2026-04-19 | High     |
| Treatment Procedure Modal (FAQ + schema + video)    | ✅ Complete | 2026-04-16 | High     |
| NBP exchange-rate source (migrated from ext feed)   | ✅ Complete | 2026-03-30 | High     |
| Design-system scaffolding (`src/design-system/`)    | ✅ Complete | 2026-04-07 | Medium   |
| AMC multi-agent platform (`amc-agents/`)            | ✅ Complete | 2026-03-30 | High     |
| ParallelExecutionEngine DAG planner                 | ✅ Complete | 2026-04-08 | Medium   |
| `amc-context/` sharded context summaries            | ✅ Complete | 2026-04-07 | Medium   |
| `amc-infrastructure/validation` pipeline            | ✅ Complete | 2026-04-07 | Medium   |
| `amc-memory` encrypted memory subsystem             | ✅ Complete | 2026-04-07 | Medium   |
| Modern page-lifecycle RUM telemetry                 | ✅ Complete | 2026-04-18 | Medium   |
| Five Pillars 3D walkthrough section                 | ✅ Complete | 2026-04-03 | Medium   |
| HeartbeatSeparator EKG + GPU accel + BPM drift      | ✅ Complete | 2026-04-18 | Low      |
| SmartImage + ThinkingOverlay (replaces PremiumLoader) | ✅ Complete | 2026-04-16 | Low    |
| Admin AI run history + native LLM connectors        | ✅ Complete | 2026-03-30 | High     |
| Admin managed options + action menus                | ✅ Complete | 2026-03-30 | Medium   |
| Staff profile media (R2 multipart upload)           | ✅ Complete | 2026-04-09 | Medium   |
| GDPR retention policy enforcement + tests           | ✅ Complete | 2026-04-07 | High     |
| WAF/SSE + visit-analytics flood-rule exemptions     | ✅ Complete | 2026-04-18 | Medium   |
| CSP nonce centralisation + GA/GTM compliance        | ✅ Complete | 2026-04-19 | Medium   |
| Procedure schema markup + structured sections       | ✅ Complete | 2026-04-16 | High     |
| Phase-11 technical SEO plan                         | 📋 Doc     | 2026-04-16 | Medium   |
| Phase-12 procedures integration readiness           | 📋 Doc     | 2026-04-16 | Medium   |

### Removals (deprecated / superseded)

- SEO Rich Blocks feature → removed (2026-04-16)
- `LoadingOverlay`, `PremiumLoadingOverlay` → replaced by `ThinkingOverlay` (2026-04-16)
- `ProcedureIntentFilterSet` → removed (2026-04-03)
- `ServiceManager` → removed; specialist-selection translations updated (2026-04-08)
- External exchange-rate feed → migrated to NBP (2026-03-30)

## Older Major Changes (archive)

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

---

## Phase 1: Security Remediation - Completed

**Completion date:** 2026-03-15

### Critical Vulnerabilities Fixed

| ID  | Vulnerability                                    | Status   | Date Fixed |
| --- | ------------------------------------------------ | -------- | ---------- |
| C1  | Missing Authentication on News Endpoints         | ✅ FIXED | 2026-03-14 |
| C2  | Missing Authentication on Services Endpoints     | ✅ FIXED | 2026-03-14 |
| C3  | Missing Authentication on Services Update/Delete | ✅ FIXED | 2026-03-14 |
| C4  | Missing Authentication on Procedure Update       | ✅ FIXED | 2026-03-14 |
| C5  | Missing Authentication on News Update/Delete     | ✅ FIXED | 2026-03-14 |
| C6  | Weak JWT Secret Fallback in Production           | ✅ FIXED | 2026-03-14 |
| C7  | Rate Limiting on Testimonials Endpoint           | ✅ FIXED | 2026-03-15 |

### High Severity Issues Fixed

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

## Phase 2: Security Hardening - Completed Deliveries

### PII & Logging Hardening

- Expanded `src/lib/sanitizeSensitiveData.ts` with direct PII pattern redaction for email, phone, IP, SSN/PESEL, passport-like IDs, IBAN, and payment cards.
- Replaced full error-object logging in `lib/withErrorHandling.ts` with allowlisted safe error details (`errorName`, `errorMessage`, `errorCode`, `statusCode`).
- Added safe metadata allowlisting via `src/lib/safeLogContext.ts` for GDPR and medical-travel dossier logging paths.
- Added regression tests for sanitizer and safe error logging behavior.

### Input Validation Hardening

- Added centralized security validators in `src/server/validators/security.ts` with recursive prompt-injection detection, strict date/time schemas, HTML sanitization, and context-aware output encoding helpers.
- Added consistent API validation and rate-limit responses in `src/server/utils/validationResponses.ts` with structured validation issue payloads and security logging.
- Applied AI endpoint request schema hardening and prompt-injection defenses on `src/app/api/ai/*` write routes.
- Applied booking multi-layer validation and per-endpoint rate limiting across `src/app/api/bookings/*` routes and `src/server/controllers/booking.ts`.
- Hardened `src/app/api/chatbot/message/route.ts` with payload limits, sanitization before storage/response, dangerous protocol neutralization, CSP/security headers, and abuse rate limiting.
- Added regression tests for attack vectors and edge cases in validation and chatbot route coverage.

### API Security Hardening

- Added fine-grained translation permissions in `src/app/api/translations/rbac.ts`:
    - `translation:read`
    - `translation:write`
    - `translation:review`
    - `translation:publish`
- Implemented role capability mapping and inheritance from content-level permissions.
- Applied granular authorization checks across translation endpoints.
- Added strict dynamic target validation for translation routes.
- Performed protected-endpoint authorization audit using `scripts/security/audit-protected-endpoints.mjs`.
- Fixed inconsistent protection on `src/app/api/data/route.ts` by requiring superadmin auth for both `GET` and `POST`.

### Rate Limiting Improvements

- Upgraded middleware throttling to a sliding-window strategy.
- Added `checkSlidingWindowRateLimit` in `src/server/utils/rateLimit.ts` and applied method-aware and tier-aware limits in `src/middleware/rateLimiting.ts`.
- Expanded public endpoint coverage in middleware route classification.
- Added throttling response headers:
    - `Retry-After`
    - `X-RateLimit-Limit`
    - `X-RateLimit-Remaining`
    - `X-RateLimit-Reset`
    - `X-RateLimit-Tier`
    - `X-RateLimit-Policy`

### Security Headers & CORS

- Added centralized security response headers in `middleware.ts`.
- Added middleware-level CORS enforcement for all `/api/*` endpoints.
- Implemented trusted-origin reflection and preflight handling.
- Removed route-local wildcard CORS handling from `src/app/api/optimize-image/route.ts` so it follows the shared API CORS policy.

---

## Completed Platform Deliveries

### Core Product Areas

- Country markets SEO pages
- Medical travel wizard
- Performance infrastructure
- International SEO
- SEO management system
- Patient content management backend
- News block editor foundation
- Advanced pricing system
- Authentication and session management enhancements

### Design System Rollout

**Completed component upgrades:**

- ✅ `StaffCarousel` - Premium glass cards with wave animations
- ✅ `GlassPanel` - Multi-layer glassmorphism with scroll animations
- ✅ `HeroSection` - Premium logo section with animated gradient
- ✅ `Partners` - Glassmorphism section design
- ✅ `Testimonials` - Navigation and enhanced card styling
- ✅ `News` - Premium glassmorphism design
- ✅ `ConsultationPage` - Premium effects

**Active design tokens delivered:**

```css
--beige-richest-hex: #cea378; /* Champagne gold accent */
--beige-cashmere-hex: #e4dde2; /* Light backgrounds */
--beige-iris-hex: #eae4ec; /* Secondary backgrounds */
--dark-plum: #2e192b; /* Soft plum text/dark backgrounds */
--glass-violet: #8b5cf6; /* Purple glass border accent */
```

---

## Applied Migrations

| Script                                  | Purpose                          | Status     |
| --------------------------------------- | -------------------------------- | ---------- |
| `scripts/add-procedure-seo-columns.sql` | 11 SEO columns for procedures    | ✅ Applied |
| `scripts/add-staff-seo-columns.sql`     | 12 SEO columns for staff         | ✅ Applied |
| `scripts/add-patient-content-table.sql` | Patient content tables           | ✅ Applied |
| `scripts/add-location-tables.sql`       | Location-based SEO tables        | ✅ Applied |
| `scripts/add-ai-content-queue.sql`      | AI generation queue              | ✅ Applied |
| `scripts/add-price-catalog-tables.sql`  | Price catalog & doctor overrides | ✅ Applied |
| `scripts/add-exchange-rates-tables.sql` | Exchange rate system tables      | ✅ Applied |

---

## Change Log

- 2026-03-22 · 2026.03.22-v1 · Completed-work archive created from `NEXT_STEPS.md`
- 2026-03-22 · 2026.03.22-v1 · Full ai-docs audit: updated all 8 docs to reflect current structure (183+ routes, 8 domains, country-markets, medical-travel, 22 perf modules, security hardening state)
- 2026-03-15 · 2026.03.15-v4 · Translation RBAC granularity, protected-route auth audit, and sliding-window public API rate limiting
- 2026-03-15 · 2026.03.15-v3 · Input validation hardening complete: AI injection defense, bookings validation, chatbot XSS/CSP/tests
- 2026-03-15 · 2026.03.15-v2 · Security vulnerabilities fixed, session management, pricing system completed
- 2026-03-05 · 2026.03.05-v1 · Initial next steps documentation

---

**Document Status:** Active  
**Owner:** AMC AGENT
