# AMC Platform - Next Steps Documentation

**Generated:** 2026-03-15  
**Version:** 2026.03.15-v1  
**Status:** Active Development Roadmap

---

## Executive Summary

This document synthesizes recent changes (as of March 2026), updated agent rules, security audit findings, and architectural decisions to provide clear next steps for the AMC luxury medical platform.

### Recent Major Changes (Last 30 Days)

| Feature                     | Status      | Date       | Priority |
| --------------------------- | ----------- | ---------- | -------- |
| Advanced Pricing System     | ✅ Complete | 2026-03-15 | High     |
| Session Management          | ✅ Complete | 2026-03-14 | High     |
| Authentication Enhancements | ✅ Complete | 2026-03-14 | High     |
| International SEO           | ✅ Complete | 2026-03-12 | Medium   |
| SEO Management System       | ✅ Complete | 2026-03-04 | High     |
| Patient Content Management  | ✅ Complete | 2026-03-03 | High     |
| News Block Editor           | ✅ Complete | 2026-03-02 | Medium   |
| Security Audit Findings     | ✅ Complete | 2026-03-11 | High     |
| Glassmorphism Design System | ✅ Complete | 2026-02-28 | Medium   |

---

## Phase 1: Security Remediation (IMMEDIATE - Next 48 Hours)

### Critical Vulnerabilities (7 Issues)

Based on the [Security Audit Report 2026-03-05](../SECURITY_AUDIT_REPORT_2026-03-05.md), the following MUST be fixed immediately:

#### C1-C3: Missing Authentication on News & Services Endpoints

**Files to Fix:**

- [`src/app/api/news/route.ts`](src/app/api/news/route.ts)
- [`src/app/api/news/[slug]/route.ts`](src/app/api/news/[slug]/route.ts)
- [`src/app/api/services/route.ts`](src/app/api/services/route.ts)
- [`src/app/api/services/[slug]/route.ts`](src/app/api/services/[slug]/route.ts)

**Required Pattern:**

```typescript
import { requireNewsManage } from './auth';

export async function POST(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    return createNews(request);
}
```

#### C4: Missing Authentication on Procedure Update

**Files to Fix:**

- [`src/server/controllers/procedures.ts`](src/server/controllers/procedures.ts:350)

**Implementation:**

```typescript
export async function updateProcedure(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    // ... existing logic
}
```

#### C6: JWT Secret Fallback in Production

**Files to Fix:**

- [`src/app/api/patient-content/auth.ts`](src/app/api/patient-content/auth.ts:9)
- [`src/app/api/procedure-categories/auth.ts`](src/app/api/procedure-categories/auth.ts:9)
- All other `auth.ts` files with similar pattern

**Required Addition:**

```typescript
if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}
```

#### C7: Rate Limiting on Public Testimonials Endpoint

**Files to Fix:**

- [`src/app/api/testimonials/route.ts`](src/app/api/testimonials/route.ts:9)

**Implementation:**

```typescript
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';

export async function GET(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `testimonials:${clientIp}`,
        limit: 100,
        windowMs: 60_000,
    });
    if (!rateLimit.allowed) {
        return error('Rate limit exceeded', 429);
    }
    // ... existing logic
}
```

### High Severity Issues (5 Issues)

1. **H1:** Error message stack trace exposure - Review [`lib/withErrorHandling.ts`](lib/withErrorHandling.ts)
2. **H2:** Privacy requests endpoint exposes internal config - Add auth check to [`src/app/api/privacy/requests/route.ts`](src/app/api/privacy/requests/route.ts)
3. **H3:** Dashboard endpoints use inconsistent auth - Create unified [`src/app/api/dashboard/auth.ts`](src/app/api/dashboard/auth.ts)
4. **H4:** Content-locations search parameter injection - Validate in [`src/app/api/content-locations/route.ts`](src/app/api/content-locations/route.ts)
5. **H5:** Additional endpoints without auth audit needed

### Security Checklist

- [ ] Fix all 7 Critical vulnerabilities
- [ ] Fix all 5 High severity issues
- [ ] Add rate limiting to all public read endpoints
- [ ] Standardize authentication middleware across all API routes
- [ ] Review all `auth.ts` files for JWT secret fallback issues
- [ ] Add regression tests for authentication bypass scenarios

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

| Script                                  | Purpose                       | Status     |
| --------------------------------------- | ----------------------------- | ---------- |
| `scripts/add-procedure-seo-columns.sql` | 11 SEO columns for procedures | ✅ Applied |
| `scripts/add-staff-seo-columns.sql`     | 12 SEO columns for staff      | ✅ Applied |
| `scripts/add-patient-content-table.sql` | Patient content tables        | ✅ Applied |
| `scripts/add-location-tables.sql`       | Location-based SEO tables     | ✅ Applied |
| `scripts/add-ai-content-queue.sql`      | AI generation queue           | ✅ Applied |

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

| Date       | Version       | Changes                          |
| ---------- | ------------- | -------------------------------- |
| 2026-03-05 | 2026.03.05-v1 | Initial next steps documentation |

---

**Document Status:** Active  
**Next Review:** 2026-03-12  
**Owner:** AMC AGENT
