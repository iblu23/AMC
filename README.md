# AMC Platform — Master Codebase

> **Phase 1 in progress:** This repository is being transformed from a single-clinic AMC-VISION implementation into a reusable **AMC Platform** master codebase. The current production behavior is frozen at tag `v2026.06.26-baseline`. Active Phase 1 work is on branch `phase1/platform-foundation`.
>
> See `PHASE1_PLATFORM_FOUNDATION_PLAN.md` for the full Phase 1 plan and `docs/architecture/` for the target architecture.

# AMC-VISION - Luxury Medical Platform

**Version:** 2026.03.12  
**Last Updated:** 2026-03-12

Production Next.js 15 platform for Art Medical Center — a luxury medical website with comprehensive admin dashboard, booking system, and AI-powered content management.

## Overview

AMC-VISION is a production-grade luxury medical platform serving Art Medical Center in Szczecin, Poland. The platform delivers a premium digital experience for discerning local and international clientele seeking aesthetic medicine procedures.

### Key Capabilities

- **Marketing Site**: 12+ content sections with premium glassmorphism design, 3D visuals, and scroll-triggered animations
- **Admin Dashboard**: 20+ management modules for bookings, staff, procedures, content, SEO, and analytics
- **Booking System**: Complete appointment flow with real-time availability, payments, and automated notifications
- **AI Integration**: Chatbot with medical-grade safety guardrails, content generation, and form auto-fill
- **Multi-language**: Full i18n support for Polish, English, and German
- **International Markets**: Dedicated landing pages for USA, UK, and Germany patients
- **Multi-Currency**: Dynamic pricing in PLN, EUR, USD, GBP with real-time exchange rates

## Tech Stack

| Category    | Technology                      | Version          |
| ----------- | ------------------------------- | ---------------- |
| Framework   | Next.js (App Router)            | 15.5.4           |
| Runtime     | React                           | 19.2.4           |
| Language    | TypeScript (strict)             | 5.9.3            |
| Styling     | TailwindCSS                     | 3.4.19           |
| Database    | PostgreSQL (Neon) + Drizzle ORM | 0.45.1           |
| i18n        | next-intl                       | 4.8.3            |
| 3D Graphics | Three.js + R3F + Drei           | 0.170.0          |
| Animation   | Framer Motion                   | 12.29.2          |
| State       | React Query + Zustand           | 5.90.20 / 5.0.11 |
| Testing     | Vitest + Playwright             | 4.0.18 / 1.58.2  |
| Payments    | Stripe                          | 16.12.0          |
| Currency    | Exchange Rates API              | Real-time        |

## Architecture

### Design System: Glassmorphism

The platform features a comprehensive glassmorphism design system with multi-layer visual effects:

- **Color Palette**: Lighter champagne gold (#cea378), cashmere (#e4dde2), iris (#eae4ec) on soft plum (#2e192b) base with purple glass borders (#8b5cf6 at 20%)
- **Transparent Headers**: Scroll-aware navigation with backdrop blur
- **Glass Panels**: 5-layer glassmorphism with gradient borders and radial highlights
- **Animations**: Scroll-triggered entrances, wave patterns, reduced motion support

### Project Structure

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (marketing)/     # Public pages with glassmorphism design
│   │   └── (admin)/         # Admin dashboard
│   ├── api/                 # 120+ REST endpoints
│   └── components/          # App-level components
├── components/
│   ├── admin/               # 25+ management modules
│   ├── 3d/                  # Premium WebGL backgrounds
│   ├── effects/             # Visual effects (GlassElevation, etc.)
│   ├── booking/             # Booking flow steps
│   └── shared/              # Design system components
├── domains/                 # Domain modules (auth, booking, payments, procedures)
├── server/                  # Backend layer
│   ├── controllers/         # Request handlers
│   ├── services/            # Business logic
│   ├── repositories/        # Data access
│   └── validators/          # Input validation
├── lib/                     # Utilities
│   ├── seoQuality.ts        # SimHash duplicate detection
│   ├── procedureSeo.ts      # Polish transliteration
│   ├── medicalSchema.ts     # Schema.org structured data
│   └── cache/               # Caching policies
├── db/                      # Drizzle ORM schema
└── workers/                 # Web workers
```

## Core Features

### Marketing Site

- **Hero Section**: Premium 3D background with animated logo
- **Services**: Procedure catalog with category filtering
- **Staff Carousel**: Glassmorphism cards with wave animations
- **News**: Block-based editor with drag-and-drop
- **Gallery**: Optimized image grid with lazy loading
- **Testimonials**: Patient reviews with star ratings
- **Contact**: hCaptcha-protected forms
- **Partners**: Logo showcase with glassmorphism

### Admin Dashboard

- **Booking Manager**: Calendar view, status management, bulk operations
- **Staff Manager**: Profiles, certifications, availability, calendar
- **Procedures Manager**: SEO scoring, price history, staff assignment
- **Price Catalog Manager**: Doctor-specific pricing, multi-currency display, exchange rate management
- **Patient Content**: "Dla Pacjentów" guides, preparation instructions, FAQs
- **News Manager**: Block editor with AI-assisted writing
- **Gallery Manager**: Section organization, photo uploads, reordering
- **SEO Tools**: Per-entity scoring, duplicate detection, indexation tracking
- **Chatbot Manager**: Prompt configuration, conversation history
- **Translation Manager**: Multi-language content management

### International Patient Pages (Medical Tourism)

The platform includes dedicated landing pages for international patients:

| Route                                   | Target Market         |
| --------------------------------------- | --------------------- |
| `/plastic-surgery-usa-patients`         | American patients     |
| `/plastic-surgery-uk-patients`          | British patients      |
| `/plastic-surgery-germany-patients`     | German patients       |
| `/international-plastic-surgery-poland` | General international |

Features include country-specific pricing comparisons, patient journey timelines, accommodation information, and FAQs.

### Pricing & Currency System

- **Price Catalog**: Dedicated tables for procedure pricing with doctor-specific overrides
- **Multi-Currency Display**: PLN, EUR, USD, GBP with real-time exchange rates
- **Currency Preferences**: User-selectable display currency with local storage persistence
- **Exchange Rate Management**: Admin-configurable margins and rounding rules
- **Doctor-Specific Pricing**: Individual doctors can have custom pricing per procedure

### API Highlights

- **120+ Endpoints** across 25+ domains
- Consistent envelope format: `{ success, data?, error? }`
- Request ID propagation for tracing
- Image optimization with Sharp (AVIF/WebP)
- Dynamic sitemap generation
- GDPR/CCPA cookie consent management

### AI & Automation

- **Chatbot**: Qwen2.5-72B-Instruct model with medical safety guardrails
    - No diagnosis or treatment advice
    - Mandatory consultation disclaimers
    - Emergency redirection protocols
- **Content Generation**: AI-powered SEO content for procedures and locations
- **Form Auto-fill**: Intelligent form completion from natural language

### SEO Infrastructure

- **Location-Based SEO**: Dynamic landing pages for procedure + location combinations
- **Schema.org Markup**: MedicalClinic, Physician, MedicalProcedure, FAQPage
- **Duplicate Detection**: SimHash algorithm with 64-bit fingerprints
- **Indexation Monitoring**: Google Search Console integration
- **Polish Transliteration**: Automatic slug generation (ą→a, ć→c, ę→e, etc.)

### SEO Sentinel (Admin)

- **Central tuning file**: `src/config/seoSentinelProfiles.ts`
- **Validator runtime**: `src/lib/seoSentinel.ts` (consumes profile config)
- **Profile mapping**:
    - Procedures → `procedures`
    - Staff → `staff`
    - News → `news`
    - Local SEO → `local-seo`
    - Patient Content → `patient-content`
- **What to tune**:
    - `weights.*` controls checklist contribution to score
    - `thresholds.green/yellow` controls traffic-light state
    - `thresholds.publish` controls strict publish gating
    - `thresholds.publishDraft` controls draft-mode tolerance

**Recommended baseline thresholds (QA start point)**

| Profile           | Green ≥ | Yellow ≥ | Publish ≥ | Publish Draft ≥ |
| ----------------- | ------- | -------- | --------- | --------------- |
| `procedures`      | 82      | 55       | 74        | 64              |
| `staff`           | 82      | 55       | 74        | 64              |
| `news`            | 80      | 52       | 75        | 62              |
| `local-seo`       | 82      | 55       | 80        | 65              |
| `patient-content` | 78      | 50       | 68        | 58              |
| `default`         | 80      | 50       | 70        | 60              |

### Security & Compliance

- **JWT-based authentication** with secure cookie storage
- **hCaptcha integration** for bot protection
- **Security headers** via middleware (CSP, X-Frame-Options, etc.)
- **PII redaction** in logs using sensitive key patterns
- **GDPR/CCPA compliant** cookie consent management
- **Encrypted payment processing** (Stripe)
- **WAF (Web Application Firewall)** with three modes:
    - `off` - Disabled
    - `monitor` - Log-only, non-blocking
    - `enforce` - Active blocking
- **SQL injection & XSS protection** via WAF signatures
- **Healthcare-aware signatures** (MRN, ICD-10, HL7 FHIR)
- **2FA/TOTP support** for admin accounts
- **Rate limiting** on EHR-adjacent APIs
- **Bot management** with hCaptcha challenges
- **Geo-blocking** for non-essential regions
- **Slowloris & HTTP flood protection**

**Security Audit (2026-03-05):** 7 Critical, 5 High, 8 Medium, 4 Low vulnerabilities identified and remediated.

See: `SECURITY_AUDIT_REPORT_2026-03-05.md`, `ai-docs/SECURITY_REMEDIATION_GUIDE.md`, `ai-docs/waf-roadmap.md`

### Performance

- **Lighthouse Target**: ≥ 90
- **Load Time Target**: < 2s
- Server Components by default
- Lazy-loaded 3D components
- Web Workers for heavy computations
- Cloudflare R2 CDN for media

## Database Schema

### Core Tables

- `procedures` - Medical procedures with SEO metadata
- `staff` - Medical staff profiles with certifications
- `bookings` - Appointment reservations with payment status
- `patients` - Patient records and communications
- `news` - Articles with block-based content
- `testimonials` - Patient reviews with translations

### Pricing Tables

- `price_catalog_entries` - Default pricing records for procedures
- `price_catalog_doctor_overrides` - Doctor-specific pricing overrides
- `doctor_procedure_prices` - Legacy mirrored override table (backward compatibility)
- `exchange_rates` - Currency exchange rates (PLN base)
- `exchange_rate_settings` - Margin and rounding configuration

### SEO Tables

- `locations` - Geographic entities for local SEO
- `content_locations` - Content-location junction
- `ai_content_queue` - AI generation jobs
- `indexation_status` - Google index monitoring
- `duplicate_content_groups` - Duplicate detection storage

### Supporting Tables

- `gallery_sections` - Photo organization
- `patient_content` - "Dla Pacjentów" content
- `translations` - Multi-language content
- `site_settings` - Configuration storage

## Development Standards

- **TypeScript**: Strict mode, no `any` types
- **Components**: Small, focused (< 300 lines), reusable
- **API**: RESTful with consistent error handling
- **Database**: Drizzle ORM, idempotent migrations
- **Testing**: Vitest unit tests, Playwright E2E
- **Documentation**: AI docs in `ai-docs/`

## Important Notes

- **App Router Only**: No Pages Router (`src/pages` deprecated)
- **Server Components Preferred**: Client components only when necessary
- **Legacy Code**: `legacy/` directory removed - all code is App Router
- **AI Documentation**: See `ai-docs/` for architecture, API map, components, and agent rules
- **Rule Sync**: Run `npm run rules:check` to verify copilot instructions are synchronized

### Admin First Login

- Set `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD` in your active environment.
- Optionally set `SUPERADMIN_LOGIN_ALIASES` (comma-separated) to allow legacy superadmin login emails after email changes.
- Set `NEXT_PUBLIC_SUPERADMIN_EMAIL_HINT` to the same value as `SUPERADMIN_EMAIL` so the admin login form suggests the correct email.
- If migrating older deployments, add prior superadmin emails to `SUPERADMIN_LOGIN_ALIASES` for compatibility.

## License

Proprietary — All rights reserved. Art Medical Center.

---

**Maintained by the AMC development team.**
