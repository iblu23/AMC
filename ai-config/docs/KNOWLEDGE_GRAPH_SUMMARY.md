# AMC Platform - Knowledge Graph Summary

**Generated:** 2026-04-23

---

## Complete System Architecture

### Source Code Graph (graphify-out/)

| Area | Files | Words | Status |
|------|-------|-------|--------|
| `src/app` | 461 | 144K | ✅ Graphed |
| `src/components` | 409 | 340K | ✅ Graphed |
| `src/app/api` | 305 | 108K | ✅ Graphed |
| `src/lib` | 154 | 73K | ✅ Graphed |
| `src/server` | 175 | 129K | ✅ Graphed |
| `src/features` | 123 | 50K | ✅ Graphed |
| `src/design-system` | 60 | 8.8K | ✅ Graphed |
| `src/hooks` | 48 | 21K | ✅ Graphed |
| `src/utils` | 37 | 23K | ✅ Graphed |
| `src/services` | 13 | 17K | ✅ Graphed |
| `src/db` | 8 | 12K | ✅ Graphed |
| `src/stores` | 7 | 2.8K | ✅ Graphed |
| `src/middleware` | 3 | 2.6K | ✅ Graphed |
| `src/contexts` | 5 | 3.4K | ✅ Graphed |
| `src/types` | 3 | 1.1K | ✅ Graphed |
| `src/data` | 6 | 17K | ✅ Graphed |
| `src/workers` | 2 | 800 | ✅ Graphed |
| **Total** | **2,163** | **1.17M** | ✅

---

## API Routes (305 endpoints)

### Core Resources
- `procedures` - Medical procedures CRUD, price-list, doctor-prices
- `bookings` - Appointments, available-slots, consultation
- `staff` - Staff list, calendar, availability
- `patients` - Patient records, bookings, communications

### Security
- `auth` - Login, logout, register, refresh, 2FA, password, users
- `admin/security` - Security events, CSP reporting

### Content
- `news` - News articles with block editor
- `services` - Service catalog
- `testimonials` - Patient reviews
- `specialties` - Medical specialties

### SEO
- `sitemap` - Procedures, staff, news, patients sitemaps
- `admin/seo-command-center` - 40+ SEO management endpoints

### Admin
- `admin/redirects` - URL redirects
- `admin/media` - Media management
- `admin/page-seo` - Page SEO overrides

### AI
- `ai/agents` - Multi-agent platform
- `ai/procedure-content-generator` - AI content generation
- `ai/local-seo-assist` - Local SEO assistance

### Finance
- `exchange-rates` - NBP-powered currency rates
- `price-management` - Price catalog CRUD

---

## Components (409 files, 20 categories)

### Core Categories

| Category | Size | Key Components |
|----------|------|----------------|
| `admin` | 67 | ProceduresManager, PriceManagerUnified, BlockEditor |
| `pricing` | 48 | UnifiedPriceList, CategoryList, DoctorFilter, PriceTag |
| `3d` | 15 | Scene3D, PremiumBackground, ParticleField, Hero3D |
| `effects` | 10 | SilkReveal, MagneticTilt3D, OrchidBloom, LiquidMorph |
| `performance` | 11 | WebVitalsMonitor, CriticalSection, IntentPrefetchManager |
| `observability` | 11 | ObservabilityOverviewDashboard, MetricsSummary |
| `medical-travel` | 9 | WizardShell, ConciergeChat, TravelDossier |
| `international` | 10 | InternationalHero, PatientJourneySection |

### Hyperedge Systems

1. **UnifiedPriceListSystem**: UnifiedPriceList → ServerWrapper → ClientIsland
2. **3DRenderingSystem**: Scene3D → MedicalModel → ParticleField → AdaptiveQuality
3. **MedicalTravelSuite**: WizardShell → ConciergeChat → TravelDossier → CostComparison
4. **ProcedureManagementSuite**: ProceduresManager → ProcedureEditor → BlockEditor
5. **PhotoEffectsLibrary**: SilkReveal, MagneticTilt3D, OrchidBloom, LiquidMorph

---

## Hooks (48 hooks)

### Performance Hooks
- `useAdaptivePerformance` - GPU tier adaptation
- `useHardwareCapabilities` - Device detection
- `useGalleryPerformance` - Gallery quality config

### API Hooks
- `usePriceList` - Price list fetching with React Query
- `useExchangeRates` - NBP currency rates
- `useContactForm` - Form with validation + captcha

### i18n Hooks
- `useTranslatedContent` - Content language utilities
- `useContentLang` - API language handling

### SEO Hooks
- `usePageLoad` - Page loading tracking
- `useNews` - News with content normalization

---

## Stores (7 zustand stores)

| Store | Purpose |
|-------|---------|
| `cennikViewPreferencesStore` | Price list view mode (table/card/list) |
| `cennikUiStore` | UI state: hydration, currency, ready state |
| `cennikLiveStore` | SSE: connection status, revision tracking |
| `cennikFiltersStore` | Filters: search, doctor, category, subcategory |
| `visualStylesStore` | Typography, animation, glassmorphism config |
| `medicalTravelWizardStore` | 4-phase wizard: assessment → destination → temporal → recovery |
| `financialStore` | Costs, contingency rates, loading states |

---

## Middleware (3 files)

| Middleware | Purpose |
|------------|----------|
| `redirects` | In-memory redirect cache |
| `rateLimiting` | Redis sliding window + token bucket fallback |

---

## Types (theme system)

| Type | Description |
|------|-------------|
| `HSLColor` | Hue, saturation, lightness, alpha |
| `RGBAColor` | Red, green, blue, alpha |
| `ColorPalette` | Primary, secondary, accent, warm, muted |
| `ThemeConfig` | Complete theme configuration |
| `ExtendedColorPalette` | Luxury beige-purple-white medical system |

---

## Design System (src/design-system/, 60 files)

| Module | Exports |
|--------|---------|
| `tokens` | brandTokens, typographyTokens, animationTokens, layoutTokens, lightTheme, darkTheme |
| `primitives` | Button, buttonVariants |
| `components` | GlassPanel, glassPanelVariants |
| `a11y` | SkipToContent, VisuallyHidden, FocusTrap, LiveRegion |
| `motion` | ScrollReveal, fadeUpVariants, fadeInVariants, slideInVariants |

---

## Services (src/services/, 13 files)

### Public API (apiService)
- `submitContactForm`, `getPriceList`, `getCurrencyPreference`

### Admin API (AdminApiService)
Modular architecture with 40+ methods across:
- `createStaffModule` - Staff CRUD, calendar, availability
- `createNewsModule` - News CRUD
- `createPricingModule` - Price management, exchange rates
- `createProceduresModule` - Procedures, media, steps
- `createSeoModule` - SEO command center (40+ methods)

---

## Contexts (src/contexts/, 5 files)

| Context | Purpose |
|---------|---------|
| `LoadingOverlayContext` | Page loading overlay state with progress tracking |

---

## Workers (src/workers/, 2 files)

| Worker | Purpose |
|--------|---------|
| `imageProcessingWorker` | Image format detection, metadata extraction |
| `photoGridRowsWorker` | Photo grid layout calculations |

---

## Utils (src/utils/, 37 files)

| Category | Modules |
|----------|---------|
| Performance | PerformanceMonitor, WebVitalsMonitor, memoryMonitor |
| Network | fetchWithRetry, debounce, throttle, batchRequests |
| Workers | WorkerPoolManager |
| Validation | formValidation, sanitize, RateLimiter |
| Accessibility | checkColorContrast, createFocusTrap |

---

## Data (src/data/, 6 files)

| Constant | Purpose |
|----------|---------|
| `galleryImages` | Gallery image data |
| `themePresets` | Theme configuration presets |
| `newsData` | News content data |

---

## Database Schema (93 tables)

### Core Content
- `staff`, `news`, `services`, `procedures`
- `procedureCategories`, `procedureSteps`

### SEO
- `procedureSeoMetadata`, `pageSeoOverrides`
- `redirects`, `sitemap`

### Pricing
- `priceCatalogEntries`, `priceCatalogDoctorOverrides`
- `priceHistory`, `exchangeRates`

### Bookings
- `bookings`, `patients`, `patientBookings`
- `patientCommunications`

### Auth
- `adminUsers`, `authSessions`, `authAuditLog`
- `adminWebauthnCredentials`

### Media
- `images`, `gallerySections`, `procedureMediaAssets`

### Patient Content
- `patientContent`, `contentTranslations`
- `locations`, `contentLocations`

---

## AMC AI Platform

### Agents (16)
- **Core (5)**: Planner, Engineering, Performance, Reviewer, RAG
- **Specialist (6)**: Security, Design, Medical, I18n, ContentWriter, UIFigma
- **Subagents (4)**: Explore, Monitor, Memory, Researcher

### Systems (21)
- **Foundation**: System-01 (Tool wrapping), System-02 (Skills)
- **Intelligence**: System-06-09 (Prompts, Memory, Security, SEO)
- **Growth**: System-12-15 (CRO, E-E-A-T, Rich Snippets, Link Graph)
- **Polish**: System-16-17-21 (Brand, Accessibility, Final Polish)

### Infrastructure
- ValidationPipeline with CheckRegistry, Crypto, Reporter
- ParallelExecutionEngine for DAG execution

---

## Cross-Cutting Flows

### 1. Pricing Flow
```
Admin → PriceManagerUnified → priceCatalogEntries 
  → UnifiedPriceList → CategoryList → DoctorFilter → PriceTag
```

### 2. API Flow
```
route.ts → controller → service → repository → drizzle-orm → db
```

### 3. Security Flow
```
WAF → Auth → Encryption → Service → Repository → DB
```

### 4. SEO Flow
```
generatePageMetadata → medicalSchema → sitemap → robots.txt
```

### 5. 3D Rendering Flow
```
Scene3D → GPU Detection → Quality Mode → MedicalModel + ParticleField
```

### 6. Performance Flow
```
WebVitalsMonitor → Core Web Vitals → Adaptive Quality → Lazy Loading
```

---

## Key Hyperedges

1. **Scheduling System**: bookings, staff, availability
2. **Pricing System**: procedures, price_management, exchange_rates
3. **Content Management**: admin, sitemap, translations
4. **Security & Access**: auth, security, patients
5. **AI Content Generation**: ai, chatbot, content_locations
6. **Compliance**: privacy, consent, patients
7. **Monitoring**: health, telemetry, internal

---

## CI/CD Workflows (.github/, 7 files)

| Workflow | Purpose |
|----------|----------|
| `ci.yml` | CI Performance Gate: lint, typecheck, test, build, lighthouse |
| `integration-test.yml` | Phase 8 Integration Test (nightly) |
| `lighthouse.yml` | Lighthouse CI Route Budgets |
| `performance-native-parity.yml` | Native browser parity testing |
| `performance-regression.yml` | Multi-browser regression matrix |

---

## Agent Skills (.agents/, 7 files)

| Skill | Scope |
|-------|--------|
| `amc-engineering` | Next.js, Drizzle ORM, SSR/ISR, API routes |
| `amc-design` | Glassmorphism, Tailwind, three.js, animations |
| `amc-security` | WAF, JWT, Argon2, TOTP, RBAC, GDPR |
| `amc-performance` | LCP ≤2s, INP ≤150ms, CLS ≤0.05, Lighthouse ≥90 |
| `amc-medical` | Patient content, YMYL E-E-A-T, GDPR/HIPAA |
| `ui-figma-pipeline` | Extract → normalize → snapshot → sync → enhance |
| `antigravity-orchestrator` | Multi-step tasks, visual validation, sub-agent coordination |

---

## Kilocode Rules (.kilocode/, 9 files)

| Rule | Purpose |
|------|----------|
| `code.md` | Code mode: minimal edits, strict typing |
| `architect.md` | Architect mode: planning, backward compatibility |
| `performance.md` | Performance mode: CWV protection, lazy loading |
| `design.md` | Design mode: token reuse, glassmorphism |
| `security.md` | Security mode: validation, PII safety |
| `review.md` | Review mode: severity-ordered findings |
| `debug.md` | Debug mode: reproduce, isolate, minimal fix |
| `amc.md` | 21-System Mesh Orchestrator |

---

## Build Scripts (scripts/, 54 files)

| Script | Purpose |
|--------|----------|
| `perf-check.mjs` | Lighthouse baseline regression validation |
| `check-bundle-size.ts` | Bundle budget enforcement (500KB first load) |

---

*Graph generated by graphify on 2026-04-23*