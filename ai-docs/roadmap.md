# Codebase Roadmap

A comprehensive guide for reading and understanding the AMC luxury medical platform codebase. This roadmap provides a logical flow for code exploration, starting from foundational components and progressing to more complex modules.

---

## Purpose

This roadmap helps developers and AI systems understand the codebase hierarchy and dependencies efficiently, reducing context requirements and improving comprehension speed.

---

## Reading Order

### Phase 1: Foundation (Start Here)

Read these files first to understand the core architecture and configuration:

1. **`src/app/layout.tsx`** - Root layout, providers setup, font configuration
2. **`src/app/[locale]/layout.tsx`** - Locale-specific layout, i18n providers
3. **`src/app/providers/index.tsx`** - All React providers (Query, Theme, etc.)
4. **`next.config.ts`** - Next.js configuration, redirects, headers, Sentry wrapping

### Phase 2: Configuration & Utilities

6. **`lib/logger.ts`** - Logging utilities, request tracking
7. **`lib/withErrorHandling.ts`** - API error handling wrapper
8. **`src/db/drizzle.ts`** - Database connection and configuration
9. **`src/db/schema.ts`** - Database schema definitions (Drizzle ORM)
10. **`src/data/themePresets.ts`** - Theme configuration, color palettes

### Phase 3: Core Application Structure

11. **`src/app/[locale]/page.tsx`** - Homepage entry point
12. **`src/app/[locale]/(marketing)/layout.tsx`** - Marketing pages layout shell
13. **`src/components/LandingHeader.tsx`** - Primary navigation header
14. **`src/components/Footer.tsx`** - Footer component

### Phase 4: Design System Components

15. **`src/components/shared/GlassPanel.tsx`** - Core glassmorphism component
16. **`src/components/Hero.tsx`** - Hero section with premium design
17. **`src/components/StaffCarousel.tsx`** - Staff showcase with glassmorphism

### Phase 5: Feature Components

18. **`src/components/Partners.tsx`** - Partners/logo section
19. **`src/components/Services.tsx`** - Services listing
20. **`src/components/Testimonials.tsx`** - Testimonials with glassmorphism
21. **`src/components/News.tsx`** - News/Blog section
22. **`src/components/FeaturedGallery.tsx`** - Gallery showcase

### Phase 6: API & Server Layer

23. **`src/app/api/route.ts`** - Root API endpoint
24. **`src/server/controllers/`** - API request handlers
25. **`src/server/services/`** - Business logic layer
26. **`src/server/repositories/`** - Data access layer
27. **`src/server/validators/`** - Input validation (Zod schemas)

### Phase 7: Feature Modules

28. **`src/features/index.ts`** - Feature exports
29. **`src/features/booking/`** - Booking feature (types, validation, services, API, components)
30. **`src/features/auth/`** - Authentication feature (types, validation, services, API, components)
31. **`src/features/content/`** - Content feature (types, validation, services)
32. **`src/features/procedures/`** - Procedures feature (types, validation, services, api, components)
33. **`src/features/medical-travel/`** - Medical travel feature (types, validation, services)
34. **`src/features/medieval-travel/`** - Medieval travel feature (types, validation, services)
35. **`src/features/news/`** - News feature (types, validation, seo-utils)
36. **`src/features/price-management/`** - Price management feature (types, validation)
37. **`src/features/seo/`** - SEO feature (types, validation, services)
38. **`src/features/agent-platform/`** - Agent platform feature (types, validation)

### Phase 8: 3D & Effects

37. **`src/components/3d/PremiumBackground.tsx`** - 3D background component
38. **`src/components/effects/`** - Visual effects (GlassElevation, etc.)

### Phase 9: Admin & Booking

39. **`src/components/admin/`** - Admin dashboard components
40. **`src/components/booking/`** - Booking flow components

### Phase 10: Medical Travel & International

41. **`src/components/medical-travel/`** - Medical travel wizard components
42. **`src/components/international/`** - International patient page components
43. **`src/app/(country-markets)/`** - Country market satellite pages

### Phase 11: State Management & Middleware

44. **`src/stores/`** - Zustand stores (financial, medical travel wizard, visual styles)
45. **`src/middleware/rateLimiting.ts`** - Rate limiting middleware
46. **`src/services/`** - Client-side API service layers

---

## File Categories

### Configuration Files

- `next.config.ts` - Next.js configuration
- `src/db/schema.ts` - Database schema
- `src/data/themePresets.ts` - Theme configuration
- `package.json` - Dependencies (66 runtime + 57 dev)
- `src/middleware/rateLimiting.ts` - Rate limiting middleware module

### Layout & Shell

- `src/app/layout.tsx` - Root layout
- `src/app/[locale]/layout.tsx` - Locale layout
- `src/app/[locale]/(marketing)/layout.tsx` - Marketing layout
- `src/app/(country-markets)/_shared/` - Country markets shared layout

### Core Components

- `LandingHeader`, `MedicalHeader` - Navigation
- `Footer` - Footer
- `Hero`, `HeroSection` - Hero sections
- `GlassPanel` - Design system component

### Feature Components

- `StaffCarousel`, `Staff` - Staff features
- `Partners` - Partners section
- `Services`, `FeaturedProcedures` - Service listing
- `Testimonials`, `News`, `Gallery` - Content sections
- `Contact`, `ContactForm` - Contact features
- `BookingWidget` - Booking widget

### Admin Components

- `AdminDashboard`, `AdminLogin` - Admin shell
- `BookingManager`, `StaffManager`, `ProceduresManager` - Management
- `PatientsManager`, `TestimonialsManager` - Content management
- `PriceManagerUnified`, `DoctorPriceOverridesManager` - Pricing
- `LocalSeoManager`, `SeoSentinel` - SEO management
- `AdminSessionManager`, `AdminUsersManager` - User/session management
- `WebAnalyticsDashboard` - Analytics
- `ChatbotManager`, `ClientMessagesManager` - Communication

### API & Backend

- `src/app/api/**/route.ts` - API endpoints (183+ routes)
- `src/server/controllers/` - Request handlers
- `src/server/services/` - Business logic (25+ service files)
- `src/server/repositories/` - Data access (17+ repository files)
- `src/server/security/` - Security modules (11 files)
- `src/server/integrations/` - External integrations (Google Maps)

### 3D & Effects

- `src/components/3d/*` - Three.js/R3F components
- `src/components/effects/*` - Visual effects

---

## Dependencies Flow

```
User Request
    ↓
src/middleware/rateLimiting.ts (sliding-window check)
    ↓
src/app/layout.tsx (providers)
    ↓
Page Component (Server Component)
    ↓
Client Components (interactive)
    ↓
API Calls (src/app/api/* — 183+ routes)
    ↓
Server Layer (controllers → services → repositories)
    ↓
Database (Drizzle ORM → PostgreSQL via Neon)
```

---

## Design System Flow

```
Theme Configuration
    ↓ (themePresets.ts)
Color Palette (CSS Variables)
    ↓
GlassPanel Component
    ↓ (multi-layer glassmorphism)
Enhanced Components
    ↓ (StaffCarousel, Hero, etc.)
Marketing Pages
```

---

## API Pattern

All API endpoints follow this pattern:

1. **Request** → `src/app/api/[domain]/route.ts`
2. **Validation** → `src/server/validators/[domain].ts`
3. **Controller** → `src/server/controllers/[domain]Controller.ts`
4. **Service** → `src/server/services/[domain]Service.ts`
5. **Repository** → `src/server/repositories/[domain]Repository.ts`
6. **Response** → `{ success: boolean, data?: T, error?: string }`

---

## Common Tasks & File References

### Adding a New API Endpoint

1. Read: `src/app/api/` structure
2. Read: `lib/withErrorHandling.ts`
3. Read: `src/server/validators/` examples
4. Create: `src/app/api/[domain]/route.ts`

### Adding a New Component

1. Read: `src/components/shared/GlassPanel.tsx`
2. Read: Existing component patterns (e.g., `StaffCarousel.tsx`)
3. Create: New component following glassmorphism patterns
4. Add: Export to relevant barrel file

### Modifying the Design System

1. Read: `src/data/themePresets.ts`
2. Read: `src/components/shared/GlassPanel.tsx`
3. Read: `src/components/StaffCarousel.tsx` (example implementation)
4. Update: CSS variables or component styles

### Database Changes

1. Read: `src/db/schema.ts`
2. Read: `drizzle.config.ts`
3. Create: Migration script (idempotent SQL)
4. Run: `npm run db:migrate`

### Adding a Feature Module

1. Read: `src/features/index.ts`
2. Read: Existing feature (e.g., `src/features/booking/`)
3. Create: New feature following pattern
4. Export: Add to `src/features/index.ts`

---

## High-Value Files Summary

| Priority | File                                   | Why                    |
| -------- | -------------------------------------- | ---------------------- |
| 1        | `src/app/layout.tsx`                   | Root of all rendering  |
| 2        | `src/app/providers/index.tsx`          | State providers        |
| 3        | `next.config.ts`                       | Build configuration    |
| 5        | `lib/logger.ts`                        | Logging/tracing        |
| 6        | `lib/withErrorHandling.ts`             | Error handling pattern |
| 7        | `src/db/drizzle.ts`                    | Database connection    |
| 8        | `src/db/schema.ts`                     | Data model             |
| 9        | `src/data/themePresets.ts`             | Design tokens          |
| 10       | `src/components/shared/GlassPanel.tsx` | Core UI component      |

---

## Quick Reference

### For AI Agents

Always read these files first (in order):

1. `ai-docs/architecture.md`
2. `ai-docs/file-map.md`
3. `ai-docs/api-map.md`
4. `ai-docs/components.md`
5. `ai-docs/dependencies.md`
6. `ai-docs/flows.md`
7. `ai-docs/glossary.md`
8. `ai-docs/prompts.md`
9. `ai-docs/roadmap.md` (this file)

### For Developers

When starting a new task:

1. Read relevant high-value files
2. Search for existing patterns
3. Plan minimal changes
4. Implement and verify

---

## Additional Resources

- **Rules**: `.github/copilot-instructions.md` (canonical source)
- **Changelog**: `CHANGELOG.md` (recent changes)
- **Testing**: `playwright.config.ts`, `vitest.config.ts`
- **CI/CD**: `.github/workflows/`

---

## Notes

- This roadmap is designed to minimize context requirements
- Start with Phase 1 and progress sequentially
- Skip phases only when you have specific knowledge requirements
- Always verify changes with `npm run typecheck && npm run lint && npm run build`

---

## Current Focus (2026-04-23)

Since 2026-03-29 the repository has gained sizeable new surfaces. Read these when working in the affected areas:

### Unified Price List (primary product surface)

- Entry: `src/components/UnifiedPriceList.tsx`
- Module: `src/components/pricing/` (40+ files) — header, filters, controls, rows, skeletons, tokens, view-models
- Services: `src/server/services/priceManagementService.ts`, `src/server/services/proceduresService.ts`
- Live updates: `src/hooks/usePriceListSSE.ts`, `src/hooks/usePersistedExpandedKeys.ts`
- Currency: `src/components/pricing/CurrencySelector.tsx`, `src/server/services/currency/*` (NBP source)
- Docs: `src/components/pricing/{CATEGORY_UX_LOGIC,DESIGN_SYSTEM,PRICE_DISPLAY_GUIDE,UNIFIED_PRICELIST_FRONTEND_CONTENT,TEST_PLAN}.md`
- Cursor rule: `.cursor/rules/amc-unified-pricelist-doctor-ordering.mdc`
- **Updates since 2026-04-19**: `showFromIndicator`, `showFromLabelDoctor`/`showFromLabelGeneral`, subcategory reordering, Performance Orchestrator integration, DELETE API for doctor prices

### Treatment Procedure Modal

- Entry: `src/features/procedures/components/TreatmentProcedureModal.tsx`
- Supporting: `TreatmentMediaSection.tsx`, `TreatmentStructuredSectionsPanel.tsx`, `StructuredSectionImageCarousel.tsx`, `ProcedureFaqAccordion.tsx`
- Acceptance: `src/features/procedures/components/TreatmentProcedureModal.acceptance.md`
- Schema markup + multipart video upload support live here.

### SEO Command Center v2 (superadmin hub)

- Entry: `src/components/admin/seo-command-center/*`
- Features: 11-panel shell, dynamic `robots.txt` from DB, Google Search Console + GA4 + CrUX API integration
- E-A-T signals, link health monitoring, custom sitemap XML management, bulk actions + changelog
- Docs: `ai-docs/SEO_LOCATIONS_MAP.md#10-seo-command-center-hub-admina`

### Performance Orchestrator

- Entry: `src/lib/performance/PerformanceOrchestrator.ts`
- Features: server-side data fetching orchestration, no TanStack Query runtime, deferred rendering
- Caching strategies with database integration, optimized hooks for price list

### Design-system scaffolding

- Root: `src/design-system/` (`tokens/`, `primitives/`, `components/`, `motion/`, `a11y/`, `utils/`)
- Primitives introduced: Pagination, RadioGroupField, SectionHeader, SelectField, SwitchField, Tabs, TextAreaField, TextInput, Toast, ValidationMessage
- Multi-step refactor artefacts: `ai-docs/design-system-refactor/step-1…12-*`
- Brand consistency auditor: see commit `1ff19302`

### Observability & RUM

- Doc: `ai-docs/observability/unified-performance-observability.md`
- Runtime: page-lifecycle unload-safe telemetry (`pagehide` / `visibilitychange`) wired in RealUserMonitoring
- WAF/Rate-limit tuning: SSE streams and visit analytics exempt from flood rules

### LLM Rate Limiting

- Entry: `src/server/security/rateLimiting.ts` (circuit breaker pattern)
- Rate limiting per endpoint with increased limits for SSE/analytics

### AMC agent platform (in-repo)

- Core: `amc-agents/core/{EngineeringAgent, PlannerAgent, PerformanceAgent, RAGKnowledgeAgent, ReviewerAgent, ParallelExecutionEngine}`
- Specialists: `amc-agents/specialists/{ContentWriter, Design, I18n, Medical, Security, UIFigma}Agent/`
- Subagents: `amc-agents/subagents/{Explore, Memory, Monitor, Researcher}Agent/`
- Contracts & schemas: `amc-agents/contracts/`
- Validation pipeline: `amc-infrastructure/validation/` (a11y/compliance/perf checks + reviewer + reporter + provenance crypto)
- Context shards: `amc-context/` (5 shards: governance/pipeline/security/performance/delivery)
- Encrypted memory: `amc-memory/` (PII redaction + embeddings + governance)
- **21-System Mesh** (System 1-21): 7-phase pipeline from analyze to growth
- Doc: `ai-docs/agent-platform.md`

### Removed / superseded

- SEO Rich Blocks feature, `LoadingOverlay`/`PremiumLoadingOverlay` (→ `ThinkingOverlay`), `ProcedureIntentFilterSet`, `ServiceManager`, external exchange-rate feed (→ NBP)
- When editing legacy files in these areas, verify they still import the removed symbols before making changes.
