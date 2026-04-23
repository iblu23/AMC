# Architecture

# AMC Medical SaaS Architecture

**Goal:** Clinical-grade, $100k+ feel, SEO-dominant.

## The 7-Phase Pipeline

1. Analyze -> 2. Prune -> 3. Upgrade -> 4. Optimize -> 5. Validate -> 6. Polish -> 7. Growth

## System Highlights

- **System 8/17**: Security (PII) and Accessibility (WCAG AAA) are non-negotiable.
- **System 11/16**: Visual Rhythm & Brand Consistency (4px/8px grid).
- **System 9/14**: SEO Intelligence & Schema (E-E-A-T).

## Stack

- **Framework**: Next.js 16 App Router + React 19.
- **Data**: PostgreSQL (Neon) + Drizzle ORM / `pg`.
- **i18n**: `next-intl` (pl, en, de).
- **Interactive**: Three.js/R3F, Framer Motion, GSAP.
- **Observability**: Sentry, OpenTelemetry.

## Layout

1. **Routes**: `src/app/[locale]/(marketing|admin)`, `src/app/(country-markets)` (international SEO satellite pages).
2. **Business**: `src/features/**` (agent-platform, auth, booking, content, medical-travel, medieval-travel, news, price-management, procedures, seo).
3. **Components**: `src/components/**` (UI, 3D, effects, international, medical-travel, booking, admin).
4. **Server**: `src/server/**` (controllers/services/repositories/validators/security/integrations/utils), `src/app/api/**` (186 route handlers).
5. **Utils**: `src/lib/**`, `src/utils/**`, `src/db/**`.
6. **State**: `src/hooks/**` (35+), `src/contexts/**` (5), `src/stores/**` (zustand, 3).
7. **Middleware**: `src/middleware/**` (rateLimiting).
8. **Client services**: `src/services/**` (adminApi, galleryApi).
9. **AI**: `src/ai/**` — AI utilities and integrations.
10. **Other**: `src/motion/**`, `src/styles/**`, `src/i18n/**`, `src/config/**`, `src/constants/**`, `src/data/**`, `src/fonts/**`.

## Flow

- `src/middleware/rateLimiting.ts` (rate-limiting) → `src/app` (SSR/Layouts) → `src/app/api` (Route Handlers) → `src/server` (controllers → services → repositories) → `src/db` (SQL via Drizzle ORM).

## Multi-Agent Operations

The platform includes a server-side multi-agent runtime for task orchestration, automation dispatch, and reusable memory.

1. `src/app/api/ai/agents/route.ts` receives a task payload and validates it.
2. `Planner Agent` decomposes work into a workflow graph.
3. `RAG / Knowledge Agent` retrieves matching runtime memory and prepares vector-sync targets.
4. `Researcher Agent` validates source quality and recommends authoritative references.
5. `Coder / Executor Agent` dispatches allow-listed connector actions through env-driven endpoints.
6. `Reviewer Agent` approves or rejects the run before completion.
7. `Memory Agent` stores runtime summaries and mirrors payloads to configured vector ingestion endpoints.
8. `Monitor Agent` records latency, approval rate, and anomalies through the shared logging layer.

## Analytics Platform Governance

The analytics platform now follows a deterministic three-layer model:

1. **Schema lifecycle**: `src/db/schema.ts` defines typed tables, `drizzle/` contains executable migrations, and `db/migrations/rollbacks/` stores rollback SQL for the latest release candidate.
2. **Ingestion/write path**: `/api/visits` is insert-only and must never execute DDL at runtime.
3. **Reporting/read path**: `/api/dashboard/analytics` performs read-only aggregation against pre-provisioned analytics tables.

### Release Gates

- `npm run db:lint` blocks runtime DDL in application code and requires a rollback file for the latest migration.
- `npm run db:migrate:dry-run` applies migrations against an ephemeral database and validates Drizzle access.
- `npm run test:analytics-platform` covers analytics and audit-log regression paths.
- `npm run db:rollback:rehearse` executes the latest rollback, verifies annotated table assertions, then reapplies migrations.

### Freeze Policy

- No ad-hoc DDL in route handlers, repositories, or services.
- Schema changes must land via `src/db/schema.ts`, `drizzle/`, and a matching rollback file.
- Application rollout happens only after migrations complete successfully.

## Location-Based SEO Infrastructure

### Overview

The platform now supports dynamic location-procedure intersection pages for enhanced local SEO targeting. This creates unique landing pages for every combination of medical service and geographic location.

### Key Components

1. **Database Layer** (`src/db/schema.ts`)
    - `locations` table - Geographic entities with SEO metadata
    - `content_locations` junction - Links content to locations
    - `location_faqs` - Location-specific FAQ content
    - `location_testimonials` - Regional patient testimonials
    - `ai_content_queue` - AI generation job queue
    - `indexation_status` - Google index monitoring
    - `duplicate_content_groups` - Duplicate detection
    - `price_catalog_entries` - Dedicated default pricing records for the admin/editor and public price list, including `is_price_list_only` support for entries hidden from the procedures manager but visible in the price list
    - `price_catalog_doctor_overrides` - Doctor-specific pricing overrides for the dedicated price catalog
    - `doctor_procedure_prices` - Legacy mirrored override table kept in sync for backward compatibility

2. **API Layer** (`src/app/api/`)
    - `/api/locations/*` - Location CRUD operations
    - `/api/content-locations` - Content-location mappings
    - `/api/ai/generate-location-content` - AI content generation

3. **Page Layer** (`src/app/[locale]/(marketing)/`)
    - `/zabiegi/[slug]/[location]/page.tsx` - Procedure-location intersection pages
    - Full Schema.org markup with speakable properties
    - Voice search optimization

4. **Schema.org Markup** (`src/lib/medicalSchema.ts`)
    - Location-aware MedicalProcedure schema
    - ServiceArea with GeoCircle (500km radius)
    - Speakable markup for voice search
    - LocalBusiness with location context
    - FAQPage with speakable Q&A

5. **QA System** (`src/lib/seoQuality.ts`, `src/lib/seoSentinel.ts`)
    - Duplicate content detection (SimHash)
    - Canonical tag management
    - Indexation monitoring
    - Content quality scoring

### URL Structure

```
/zabiegi/{procedure-slug}/{location-slug}
/zespol/{staff-slug}/{location-slug}
/aktualnosci/{news-slug}/{location-slug}
```

### Service Area

Primary service area is defined as a 500km GeoCircle around Szczecin, covering:

- Poland (domestic)
- Germany (primary international)
- Additional target cities via `locations` table

## Country Markets (International SEO)

### Route Group: `src/app/(country-markets)/`

Standalone international SEO satellite pages targeting procedure-specific and country-specific search intent. These live outside the locale route to serve English-language content at root-level URLs.

**Structure:**

```
src/app/(country-markets)/
├── _shared/                            # Shared layout/components
├── breast-augmentation/                # Procedure-specific landing
├── facelift/
├── liposuction/
├── rhinoplasty/
├── tummy-tuck/
├── germany/                            # Country hub pages
├── uk/
├── usa/
├── international/
├── poland/
├── germany-vs-poland-plastic-surgery-cost/  # Comparison pages
├── uk-vs-poland-breast-augmentation/
├── usa-vs-europe-facelift-cost/
└── is-plastic-surgery-in-poland-safe/       # Trust/safety content
```

### Medical Travel Domain (`src/features/medical-travel/`)

Full domain module for medical tourism workflow:

- `types/` — Travel dossier, wizard, concierge types
- `validation/` — Travel form and dossier validation
- `services/` — API clients and travel logic

### Medical Travel Components (`src/components/medical-travel/`)

Wizard-based concierge experience for international patients:

- `WizardShell` / `WizardPhaseIndicator` — Multi-phase wizard
- `ConciergeChat` — AI-powered travel concierge
- `CostComparisonWidget` — Price comparison across countries
- `TravelDossier` — Personalized travel document generation
- `MedicalTravelWidget` — Embeddable travel CTA

## Security Architecture

### Core Security Components

| Component         | Location                                            | Purpose                                     |
| ----------------- | --------------------------------------------------- | ------------------------------------------- |
| WAF               | `src/server/security/waf.ts`                        | SQLi/XSS/LFI protection, anomaly scoring    |
| Password Policy   | `src/server/security/passwordPolicy.ts`             | NIST SP 800-63B compliance, HIBP checking   |
| Audit Sanitizer   | `src/server/security/auditSanitizer.ts`             | PII redaction in audit logs                 |
| Authentication    | `middleware.ts`, `src/server/services/auth/core/`   | JWT-based auth, RBAC                        |
| 2FA/TOTP          | `src/server/security/totp.ts`                       | Two-factor authentication                   |
| Password Security | `src/server/security/passwordHasher.ts`             | Argon2/Bcrypt hashing                       |
| Encryption        | `src/server/security/encryption.ts`                 | Data encryption                             |
| Email Validation  | `src/server/security/emailValidation.ts`            | Email format/domain validation              |
| Captcha           | `src/server/security/captcha.ts`                    | hCaptcha server verification                |
| JWT Secret        | `src/server/security/jwtSecret.ts`                  | Secure JWT secret management                |
| Auth Env          | `src/server/security/authEnv.ts`                    | Auth environment validation                 |
| Startup Config    | `src/server/security/startupConfigValidation.ts`    | Production config safety checks             |
| Event Aggregator  | `src/server/security/securityEventAggregator.ts`    | Security event aggregation and reporting    |
| Rate Limiting     | `src/middleware/rateLimiting.ts`                    | Sliding-window middleware-level rate limits |
| CSP Reporting     | `src/app/api/security/csp-report/`                  | Content Security Policy violation reports   |
| HTML Sanitization | `src/lib/security/html.ts`                          | Server-side HTML sanitization               |
| PII Redaction     | `lib/logger.ts`, `src/lib/sanitizeSensitiveData.ts` | Log sanitization                            |
| Safe Error Log    | `src/lib/safeErrorLog.ts`                           | Allowlisted error details for logging       |

### Modular Auth Core (`src/server/services/auth/core/`)

| Module                 | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `tokens.ts`            | JWT signing, verification, request parsing |
| `session.ts`           | Login, logout, session management          |
| `passwords.ts`         | Registration, password change, validation  |
| `webauthn.ts`          | 2FA/WebAuthn registration/authentication   |
| `emailVerification.ts` | Email verification flows                   |
| `adapters.ts`          | Auth provider adapters                     |
| `legacy.ts`            | Backward compatibility wrapper             |

## Design System (Glassmorphism)

### Color Palette

| Token                  | Hex     | Usage                                    |
| ---------------------- | ------- | ---------------------------------------- |
| `--beige-richest-hex`  | #cea378 | Champagne gold accent, highlights        |
| `--beige-cashmere-hex` | #e4dde2 | Light backgrounds (soft warm white)      |
| `--beige-iris-hex`     | #eae4ec | Secondary backgrounds (light lavender)   |
| `--dark-plum`          | #2e192b | Base text, dark backgrounds (soft plum)  |
| `--glass-violet`       | #8b5cf6 | Purple glass border accent (20% opacity) |

### Transparent Header Design

The platform uses a transparent header approach that adapts based on scroll state:

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Navigation items use: `rounded-full bg-transparent px-6 py-3 text-sm font-medium tracking-widest uppercase`
- Buttons use: `rounded-full bg-transparent px-8 py-4 border border-primary/20`

Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects)

### GlassPanel Multi-Layer Glassmorphism

GlassPanel component uses multi-layer glassmorphism:

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame using `linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)`
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5**: Radial highlights (`ellipse at 30% 0%` and `ellipse at 70% 100%`)
- Optional texture overlay with SVG noise filter

### Animations

- **Scroll-triggered animations**: Components animate into view with refined timing using Framer Motion
- **Wave pattern animation**: Staggered entrance animation based on row/column position
- **Reduced motion support**: Use CSS `prefers-reduced-motion` and Framer Motion's `useReducedMotion`

### Components Following Glassmorphism

| Component        | File                                   | Key Features                                           |
| ---------------- | -------------------------------------- | ------------------------------------------------------ |
| StaffCarousel    | `src/components/StaffCarousel.tsx`     | Premium glass cards, wave animations, hover effects    |
| GlassPanel       | `src/components/shared/GlassPanel.tsx` | Gradient borders, radial highlights, scroll animations |
| HeroSection      | `src/components/Hero.tsx`              | Premium logo section, animated gradient                |
| Partners         | `src/components/Partners.tsx`          | Glassmorphism section design                           |
| Testimonials     | `src/components/Testimonials.tsx`      | Navigation, enhanced card styling                      |
| News             | `src/components/News.tsx`              | Premium glassmorphism design                           |
| FeaturedGallery  | `src/components/FeaturedGallery.tsx`   | Glassmorphism visual effects                           |
| Services         | `src/components/Services.tsx`          | Glassmorphism with scroll animations                   |
| ConsultationPage | `src/components/ConsultationPage.tsx`  | Premium glassmorphism effects                          |

## Performance Optimizations

### Image Optimization

- **Sharp-based optimization** (`src/app/api/optimize-image/route.ts`): On-the-fly image resizing and format conversion.
- **WebP/AVIF support**: Automatic modern format serving with JPEG fallback.
- **Responsive images**: `src/components/images/ResponsiveImage.tsx` and `ProgressiveImage.tsx` with lazy loading.
- **CDN integration**: Cloudflare R2 for media storage with edge caching.

### Caching Strategy

| Cache Type       | Policy                                                                   | Use Case           |
| ---------------- | ------------------------------------------------------------------------ | ------------------ |
| Immutable Assets | `public, max-age=31536000, immutable`                                    | Versioned JS/CSS   |
| Public SWR Long  | `public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000` | Static content     |
| Semi-Dynamic SWR | `public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`       | API responses      |
| Private Short    | `private, max-age=30, stale-while-revalidate=120`                        | User-specific data |

Cache policies defined in `src/lib/cache/policies.ts`.

### Code Splitting & Lazy Loading

- **Deferred sections** (`src/components/DeferredHomeSections.tsx`): Below-fold content lazy loaded.
- **Heavy component dynamic imports**: 3D backgrounds, effect modules loaded on demand.
- **Web Workers**: Photo grid calculations offloaded to `src/workers/photoGridRows.worker.ts`.

### Performance Monitoring

- **Performance Orchestrator** (`src/lib/performance/PerformanceOrchestrator.ts`): Central coordination of all performance subsystems.
- **Long Task Observer** (`src/lib/performance/longTaskObserver.ts`): Monitors main thread blocking.
- **Interaction Monitor** (`src/lib/performance/interactionMonitor.ts`): Tracks INP and interaction latency.
- **Memory Intelligence** (`src/lib/performance/memoryIntelligence.ts`): Device memory-based quality adaptation.
- **Session Model** (`src/lib/performance/sessionModel.ts`): Per-session quality tracking.
- **Telemetry** (`src/lib/performance/telemetry.ts`): Performance metric collection and reporting.
- **SSR Adaptation** (`src/lib/performance/ssrAdaptation.ts`): Server-side rendering optimization.
- **Hydration Strategy** (`src/lib/performance/hydrationStrategy.tsx`): Progressive hydration control.
- **Adaptive Asset Loader** (`src/lib/performance/adaptiveAssetLoader.ts`): Quality-aware asset loading.
- **Idle Load** (`src/lib/performance/idleLoad.ts`): requestIdleCallback-based deferred loading.
- **Core Web Vitals**: Integrated with `@vercel/speed-insights`.
- **Analytics deferral**: Non-critical analytics scripts loaded after hydration.
- **22 performance modules** in `src/lib/performance/` totaling ~5,700 LOC.
- **4-tier caching**: HTTP, Distributed (Redis/Upstash), Session, Client Memory.
- **Quality modes**: Premium (55fps), Balanced (45fps), Efficient (30fps), Survival.
- **Server-side data fetching**: Optimized hooks for price list without TanStack Query runtime, deferred rendering, database-integrated caching.

## SEO Architecture

### Slug Management

- **Polish transliteration** (`src/lib/procedureSeo.ts`, `src/lib/staffSeo.ts`): Automatic character mapping (ą→a, ć→c, etc.).
- **Cross-entity uniqueness**: `src/app/api/admin/check-slug/route.ts` validates slugs across procedures, staff, services, news.
- **Locale-aware URLs**: Language-prefixed routes (`/pl/`, `/en/`, `/de/`) with German TLD support.

### Dynamic Sitemaps

- **Sitemap index** (`src/app/sitemap.xml/`): Dynamic sitemap index.
- **Locale sitemaps**: `src/app/sitemap-pl.xml/`, `sitemap-en.xml/`, `sitemap-de.xml/` per language.
- **International sitemap**: `src/app/sitemap-international.xml/` for country-market pages.
- **Shared sitemap logic**: `src/app/sitemap-shared.ts` shared generation utilities.
- **API sitemaps** (`src/app/api/sitemap/`): Entity sitemaps for procedures, staff, news, patient content.
- **Robots**: `src/app/robots.ts` dynamic robots.txt generation.

### Metadata Generation

- **OpenGraph support** (`src/lib/generatePageMetadata.ts`): Dynamic OG images, titles, descriptions.
- **JSON-LD structured data**: Schema.org Physician markup for staff profiles.
- **Canonical URLs**: Locale-aware canonical link generation.

## SEO Management System

### Overview

Comprehensive SEO management with real-time scoring, validation, and quality assurance.

### Procedure SEO (`src/lib/procedureSeo.ts`)

**Features:**

- Real-time SEO scoring with 9 weighted metrics (title, description, slug, keywords, imageAlt, ogTags, canonical, readability, keywordDensity)
- Polish character transliteration (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z)
- AI-powered auto-generation of SEO fields from procedure content
- Visual score meters with color coding (red/yellow/green)
- Character limits: title (30-60), description (120-160), slug (max 75)

**SEO Score Thresholds:**

```typescript
SEO_LIMITS = {
    title: { min: 30, optimal: 50, max: 60 },
    description: { min: 120, optimal: 150, max: 160 },
    slug: { max: 75 },
    keywords: { min: 3, max: 10 },
};
```

### Staff SEO (`src/lib/staffSeo.ts`)

- Mirrored functionality for staff/doctor profiles
- Schema.org Physician structured data generation
- Real-time slug availability checking
- Bio content analysis for keyword density

### SEO Sentinel (`src/lib/seoSentinel.ts`)

Profile-based validation engine with publish gating.

**Profiles:**

| Profile           | Use Case           | Key Metrics                               |
| ----------------- | ------------------ | ----------------------------------------- |
| `procedure`       | Medical procedures | Title, description, keywords, readability |
| `staff`           | Doctor profiles    | Bio, specialties, certifications          |
| `news`            | News articles      | Headline, excerpt, content quality        |
| `local-seo`       | Location pages     | Geo-targeting, local keywords             |
| `patient-content` | Patient guides     | Educational value, accessibility          |

### SEO Quality Assurance (`src/lib/seoQuality.ts`)

- **Duplicate Detection**: SimHash-based fingerprinting (64-bit hashes)
- **Content Fingerprinting**: N-gram analysis for similarity detection
- **Indexation Monitoring**: Google index status tracking
- **Canonical Management**: Automatic canonical URL generation

## Patient Content Management System

### Overview

Structured content management for patient-facing educational materials, guides, and resources.

### Content Types

| Type          | Description                            | Example                   |
| ------------- | -------------------------------------- | ------------------------- |
| `guide`       | Medical guides and educational content | Post-operative care guide |
| `preparation` | Pre-visit preparation instructions     | Before surgery checklist  |
| `faq`         | Frequently asked questions             | Recovery timeline FAQ     |
| `resource`    | Downloadable resources and documents   | Consent forms, brochures  |

### Content Categories

- `before-visit` - Pre-appointment preparation
- `post-op` - Post-operative care instructions
- `stay` - Clinic stay information
- `finance` - Payment and financing information
- `general` - General information

### Architecture

```
Database Layer:
├── patient_content table (main content entity)
├── content_translations table (multi-language support)
└── file attachments with download tracking

API Layer:
├── GET /api/patient-content (list with filters)
├── POST /api/patient-content (create - admin only)
├── GET /api/patient-content/[id] (single item)
├── PUT /api/patient-content/[id] (update - admin only)
└── DELETE /api/patient-content/[id] (delete - admin only)

UI Layer:
├── PatientContentManager (admin interface)
│   ├── List view with search/filter
│   ├── Drag-and-drop reordering
│   ├── TranslationTabs integration
│   └── AIFormFillButton support
└── Patient content display components (marketing pages)
```

### Features

- Multi-language support via `content_translations` table
- Icon selection using Lucide icons
- File attachments with download count tracking
- SEO metadata per content item
- Publish/draft workflow with scheduling
- Order index for manual sorting
- Admin-only write operations with RBAC

## Constraints

- App Router only (no `/pages`).
- Luxury aesthetic + stable animations.
- Mandatory security headers + request tracking.
- GDPR/CCPA compliant cookie consent.

---

## Server vs Client Component Architecture

### Server Components (Default)

Server Components render exclusively on the server and are the default in Next.js App Router:

```tsx
// Server Component Example - No 'use client' directive
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';

// Server Components can be async
export async function generateMetadata(): Promise<Metadata> {
    return { title: 'Page Title' };
}

export default async function Page() {
    // Can access server-only resources directly
    const data = await db.query.procedures.findMany();
    return <div>{/* Render data */}</div>;
}
```

**Characteristics:**

- No `'use client'` directive at top of file
- Can be async functions
- Can access database, file system, and other server-only APIs
- Cannot use React hooks (useState, useEffect, etc.)
- Cannot use browser-only APIs (window, document, localStorage)
- Smaller client bundle size (no JS shipped for pure Server Components)
- Better SEO as content is in initial HTML

### Client Components

Client Components run in the browser and must be explicitly marked:

```tsx
// Client Component Example
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function InteractiveComponent() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        // Browser-only code
        localStorage.setItem('key', 'value');
    }, []);

    return <motion.div animate={{ opacity: 1 }} />;
}
```

**Characteristics:**

- Must include `'use client'` directive at the very top
- Can use all React hooks
- Can use browser APIs
- Cannot access server-only resources directly
- Included in client JavaScript bundle
- Rendered on server for initial HTML (hydrated on client)

### When to Use Each

| Use Case               | Component Type | Example                    |
| ---------------------- | -------------- | -------------------------- |
| Static content, SEO    | Server         | Page layout, metadata      |
| Database queries       | Server         | Data fetching in page.tsx  |
| Form handling (server) | Server         | Server Actions             |
| Animations             | Client         | Framer Motion components   |
| Interactive UI         | Client         | Buttons, modals, carousels |
| Browser storage        | Client         | localStorage usage         |
| Custom hooks           | Client         | useFocusTrap, useDebounce  |
| Third-party React libs | Client         | Most npm React components  |

---

## Dynamic Import Patterns

### Basic Dynamic Import

```tsx
import dynamic from 'next/dynamic';

// Default: SSR enabled (component pre-rendered on server)
const Component = dynamic(() => import('@/components/Component'));
```

### Client-Only Dynamic Import

```tsx
// SSR disabled - only renders on client
const HeavyComponent = dynamic(() => import('@/components/HeavyComponent'), {
    ssr: false,
});
```

### With Loading State

```tsx
const ComponentWithSkeleton = dynamic(() => import('@/components/Component'), {
    loading: () => <Skeleton />,
});
```

### Marketing Page Pattern (March 2026)

The marketing page uses a tiered loading strategy:

```tsx
// src/app/[locale]/(marketing)/page.tsx
import dynamic from 'next/dynamic';
import Hero from '@/components/Hero'; // Static import - critical

// Dynamic imports for code splitting
const AboutSection = dynamic(() => import('@/components/AboutSection'));
const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'));
const Partners = dynamic(() => import('@/components/Partners'));

// Deferred sections (client-only)
const DeferredHomeSections = dynamic(() => import('@/components/DeferredHomeSections'), {
    ssr: false,
});

export default function HomePage() {
    return (
        <>
            <Hero /> {/* Immediate - critical */}
            <FeaturedGallery /> {/* Dynamic with SSR */}
            <AboutSection /> {/* Dynamic with SSR */}
            <DeferredHomeSections /> {/* Client-only deferred */}
            <Partners /> {/* Dynamic with SSR for SEO */}
        </>
    );
}
```

### Deferred Loading Strategy

```tsx
// src/components/DeferredHomeSections.tsx
'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const FeaturedProcedures = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false,
    loading: () => null,
});

const News = dynamic(() => import('@/components/News'), {
    ssr: false,
    loading: () => null,
});

export default function DeferredHomeSections() {
    const [show, setShow] = useState(false);

    useEffect(() => {
        // Use requestIdleCallback for non-critical content
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(() => setShow(true), { timeout: 2000 });
        } else {
            setTimeout(() => setShow(true), 900);
        }
    }, []);

    return show ? (
        <>
            <FeaturedProcedures />
            <News />
        </>
    ) : null;
}
```

### SSR Configuration Matrix

| Configuration              | Server Render | Client Hydrate | Use Case             |
| -------------------------- | ------------- | -------------- | -------------------- |
| `ssr: undefined` (default) | Yes           | Yes            | SEO-critical content |
| `ssr: true`                | Yes           | Yes            | Same as default      |
| `ssr: false`               | No            | Yes            | Browser-only code    |
| `loading: Component`       | -             | -              | Loading placeholder  |

---

## Pricing & Currency System

### Overview

The platform supports multi-currency pricing with doctor-specific overrides and real-time exchange rate management.

### Database Layer

**Tables:**

- `price_catalog_entries` - Default procedure pricing in PLN
- `price_catalog_doctor_overrides` - Doctor-specific pricing overrides
- `doctor_procedure_prices` - Legacy mirrored table for backward compatibility
- `exchange_rates` - Currency exchange rates (PLN base)
- `exchange_rate_settings` - Commercial margin and rounding configuration

### API Layer

| Endpoint                         | Method  | Description                              |
| -------------------------------- | ------- | ---------------------------------------- |
| `/api/procedures/price-list`     | GET     | Public pricing list with currency format |
| `/api/exchange-rates`            | GET     | Public exchange rates (PLN base)         |
| `/api/exchange-rates/settings`   | GET/PUT | Admin margin/rounding settings           |
| `/api/user/preferences/currency` | GET/PUT | User currency preference                 |

### Currency Features

1. **Multi-Currency Display**: PLN, EUR, USD, GBP
2. **Real-Time Conversion**: Base PLN rates with configurable margins
3. **User Preferences**: LocalStorage persistence per visitor
4. **Admin Controls**: Margin adjustment, rounding rules
5. **Doctor Overrides**: Individual pricing per doctor/procedure combination

---

## Component Boundary Decisions

### Marketing Page Component Tree

```
HomePage (Server)
├── script (JSON-LD - Server)
├── ScrollNarrativeSection (Client)
│   └── Hero (Client)
│       ├── SafePremiumBackground (Client - 3D)
│       └── LandingHeader (Client)
├── FeaturedGallery (Dynamic - SSR)
├── AboutSection (Dynamic - SSR)
├── DeferredHomeSections (Client wrapper)
│   ├── FeaturedProcedures (Dynamic - No SSR)
│   ├── News (Dynamic - No SSR)
│   └── Testimonials (Dynamic - No SSR)
└── Partners (Dynamic - SSR for SEO)
```

### Decision Rationale

1. **Hero**: Static import (critical above-fold content)
2. **FeaturedGallery/AboutSection**: Dynamic with SSR (important but not blocking)
3. **DeferredHomeSections**: Client-only wrapper (below-fold optimization)
4. **Partners**: Dynamic with SSR (SEO visibility for partner logos)

---

## Route Group Architecture

```
src/app/[locale]/
├── layout.tsx                  # Locale provider wrapper
├── (marketing)/               # Public marketing routes
│   ├── layout.tsx             # Transparent header + footer
│   ├── page.tsx               # Home with dynamic imports
│   ├── zabiegi/               # Procedures
│   ├── zespol/                # Team
│   └── ...
└── (admin)/                   # Protected admin routes
    ├── layout.tsx             # Admin shell
    ├── login/page.tsx         # Auth entry
    └── dashboard/             # Admin dashboard
```

**Route Groups Benefits:**

- Different layouts for marketing vs admin
- Parallel routes for modals (@modal slot)
- Shared loading/error boundaries per group
- Organized without affecting URL structure
