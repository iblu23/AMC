# SEO Command Center — Graphify Master Summary

**Generated:** 2026-05-19  
**Status:** ✅ Complete (3 graphify reports aggregated)  
**Module Location:** `/src/components/admin/seo-command-center/`  
**Documentation Links:** [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md) | [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) | [Quick Ref](./SEO_COMMAND_CENTER_QUICK_REFERENCE.md) | [README](./README.md)

---

## 📊 Graphify Results Summary

### Graph Metrics at a Glance

| Report                    | Nodes   | Edges   | Hyperedges | Focus                                            |
| ------------------------- | ------- | ------- | ---------- | ------------------------------------------------ |
| **SEO_GRAPH_REPORT**      | 47      | 46      | 5          | Core validation logic (~5.2K words)              |
| **API_DEEP_GRAPH_REPORT** | 104     | 78      | 9          | API architecture & routing (~6.3K words)         |
| **SEO_DEEP_GRAPH_REPORT** | 98      | 74      | 10         | Comprehensive services & workflows (~7.1K words) |
| **TOTAL**                 | **249** | **198** | **24**     | **Complete module intelligence**                 |

---

## 🎯 God Nodes (Top-Level Orchestrators)

These are the most connected concepts in the entire module:

| Rank | God Node                           | Connections | Role                               |
| ---- | ---------------------------------- | ----------- | ---------------------------------- |
| 1    | **buildSeoSentinelReport()**       | 12+         | Master SEO validation orchestrator |
| 2    | **proceduresService**              | 15+         | Central hub for all procedure ops  |
| 3    | **createSeoModule()**              | 8+          | Admin API entry point for SEO      |
| 4    | **dbDrizzle**                      | 7           | Database layer for all queries     |
| 5    | **calculateSeoScore()**            | 6+          | News content scoring engine        |
| 6    | **validateProcedureSeo()**         | 5+          | Procedure-specific validation      |
| 7    | **priceListOrchestratorService**   | 4           | TIER 1/2/3 caching orchestration   |
| 8    | **proceduresController**           | 8           | Main API route handler             |
| 9    | **generateQAReport()**             | 5+          | QA aggregation point               |
| 10   | **buildLocalSeoHreflangSnippet()** | 4+          | Local SEO hreflang generation      |

---

## 🏗️ Macro Architecture (9 Layers)

### Layer 1: API Controllers (Community 0 from API Report)

**Entry points for all external requests**

```
Endpoint Types:
├── proceduresController (8 connections) → CRUD + price list
├── authController (4) → login, logout, refresh
├── bookingController (4) → appointments
├── staffController (4) → doctors/team
├── newsController (3) → content
├── patientController (3) → records
├── exchangeRatesController (2) → currency
├── procedureMediaController (1) → uploads
└── 8 more specialized controllers
```

**Total Routes:** 27 handlers across all controllers

---

### Layer 2: Business Logic Services (Community 1 from API Report)

**Core orchestration and business rules**

```
Service Hierarchy:
├── proceduresService (15+ connections) ─► master orchestrator
│   ├── priceManagementService
│   ├── procedureDoctorPricesService
│   └── priceCatalogRepository
├── authService (6)
├── priceListOrchestratorService (4) ─► TIER caching
├── staffService (4)
├── bookingService (4)
├── exchangeRatesService (3)
├── localSeoGenerationService (3)
├── newsService (2)
├── patientService (2)
├── imageUploadProcessingService (2)
├── locationAiContentService (1)
└── priceAuditService (1)
```

**Key:** `proceduresService` is the hub; all other services feed through it.

---

### Layer 3: SEO Validation Engines (Community 2 from SEO Report)

**Validation logic with profile-aware scoring**

**Core Orchestrator:** `buildSeoSentinelReport()`

```
Validation Framework:
├── SeoSentinelInput
│   └── profile: 'default'|'procedures'|'staff'|'news'|'local-seo'|'patient-content'
├── Checks:
│   ├── validateSchema() ─► validateSchemaIdentityGeo()
│   ├── validateHreflang()
│   └── Weighted Scoring (profile-specific)
└── Output: SeoSentinelReport { score, level, canPublish }
```

**6 Profile-Specific Weight Sets:**

- **procedures**: schema (30), metaTitle (20), metaDescription (20), h1 (15), slug (15)
- **staff**: schema (38), metaTitle (20), metaDescription (20), h1 (10), slug (12)
- **news**: schema (25), metaTitle (20), metaDescription (20), h1 (20), content-quality (15)
- **local-seo**: schema (35), hreflang (25), canonical (20), localization (20)
- **patient-content**: safety-disclaimers (30), schema (25), hreflang (20), trust-signals (25)
- **default**: schema (25), metaTitle (20), metaDescription (20), h1 (20), slug (15)

---

### Layer 4: Quality Assurance Pipeline (Community 3 from SEO Report)

**Duplicate detection, canonical management, content scoring**

```
QA Pipeline:
├── detectDuplicateContent() (SimHash algorithm)
├── ensureCanonicalTags() (uses LOCALE_SITE_URLS)
├── scoreContentQuality() (readability + schema integration)
│   └── calculateFleschKincaid()
│   └── countWords()
│   └── calculateKeywordDensity()
└── generateQAReport() (aggregation)
```

**Key Outputs:**

- Duplicate flag with similarity threshold
- Canonical URL per locale
- Quality score with readability metrics
- Aggregated QA summary

---

### Layer 5: Procedure Validation Engine (Community 4 from SEO Report)

**Procedure-specific SEO rules and slug generation**

```
Entry Point: validateProcedureSeo()

Rules:
├── slug: 3-60 characters
├── metaTitle: 50-60 characters
├── metaDescription: 150-160 characters
├── h1 presence, length validation
├── Keyword stuffing detection
└── Readability scoring

Output: ValidationIssue[]
├── critical: publish-blocking issues
├── warning: best-practice violations
└── info: suggestions
```

**Helper Functions:**

- `buildSlugAlternatives()` - generate slug variants
- `analyzeSeo()` - returns comprehensive SeoAnalysis
- `buildProcedureJsonLd()` - MedicalProcedure schema export
- `buildProcedureBreadcrumbJsonLd()` - BreadcrumbList schema
- `autoGenerateSeoFields()` - auto-fill missing fields

---

### Layer 6: News SEO Scoring Engine (Community 5 from Deep SEO Report)

**News-specific content quality and SEO metrics**

```
Entry Point: calculateSeoScore()

Scoring Dimensions:
├── Title (keyword match, length)
├── Description (readability, keywords)
├── Content Body
│   ├── Keyword density
│   ├── Flesch-Kincaid grade level
│   ├── Word count
│   └── Readability index
├── Slug velocity (freshness signals)
├── Image alt text coverage
├── OpenGraph metadata
└── Overall composite score

Output: SeoScore { overall, breakdown }
└── Suggestions: improveReadabilityHtml(), suggestKeywordVariations()
```

---

### Layer 7: Database Layer (Community 2 from API Report + Community 7 from Deep SEO)

**Persistent data schema for SEO operations**

```
Tables:
├── page_seo_overrides
│   ├── id (PK)
│   ├── page_slug (unique per locale)
│   ├── entity_type ('procedure'|'staff'|'location'|'news')
│   ├── locale
│   ├── overrides: JSON { title, description, schema, hreflang }
│   ├── created_by_admin_id (FK)
│   └── timestamps

├── seo_link_issues
│   ├── id (PK)
│   ├── source_url, target_url (composite unique)
│   ├── issue_type ('broken'|'redirect'|'orphan'|'redirect-chain')
│   ├── status ('open'|'in-progress'|'resolved')
│   ├── severity ('critical'|'warning'|'info')
│   ├── last_scanned_at
│   └── metadata: JSON

└── seo_digest_log
    ├── id (PK)
    ├── reporting_period ('weekly'|'monthly')
    ├── total_pages, issues_detected, score_trend
    ├── recommendations: JSON[]
    └── generated_at
```

**Related Tables:**

- `procedure_seo_metadata` - procedure-specific SEO fields
- `content_locations` - with SEO columns
- `staff_seo_metadata` - doctor profile SEO
- `news_seo_columns` - article SEO fields

---

### Layer 8: Admin API Module (Community 6 from Deep SEO Report)

**Structured API surface for SEO command center operations**

```
Modules:
├── adminApiSeo (primary)
│   ├── Bulk Operations
│   │   ├── SeoBulkAction (create, update, delete, analyze, publish)
│   │   ├── BulkApprovalRow
│   │   └── BulkOperationResult
│   ├── Link Health
│   │   ├── LinkIssueRow, LinkScanResult
│   │   ├── WeeklyDigestResponse
│   │   └── buildLinkHealthScan()
│   └── Sitemap Management
│       ├── SitemapSummaryResponse
│       ├── SitemapValidateResponse
│       └── buildSitemapReport()
├── adminApiProcedures - Procedure management
├── adminApiNews - News management
├── adminApiLocations - Location management
└── ... 8 more specialized modules
```

---

### Layer 9: Cache Layer (Community 7 from API Report)

**Distributed caching for high-frequency queries**

```
Cache Strategy:
├── cacheFetch() - main read interface
├── buildCacheKey() - deterministic key generation
├── CACHE_TTL - per-service constants
│   ├── Procedure price list: TIER 1 (5min), TIER 2 (1hr), TIER 3 (24hr)
│   ├── SEO metadata: short (5min)
│   ├── Link issues: medium (1hr)
│   └── Digest logs: long (7d)
└── Invalidation:
    ├── invalidateProceduresContent()
    ├── invalidatePriceList()
    └── invalidateSeoCache()
```

---

## 🔄 Workflow Hyperedges

### Hyperedge 1: SEO Validation Flow (5 steps)

```
START: User Input (SeoSentinelInput)
  ✓ profile, entity_type, locale, content
  │
  ▼
SELECT PROFILE
  ✓ weights: procedures (schema 30), staff (schema 38), ...
  ✓ thresholds: green (80-82), yellow (50-55), publish (70-80)
  │
  ▼
VALIDATE
  ├─► validateSchema() → validateSchemaIdentityGeo()
  ├─► validateHreflang()
  ├─► validateCanonical()
  └─► Calculate Weighted Score
  │
  ▼
GENERATE REPORT: SeoSentinelReport
  ✓ score (0-100)
  ✓ level: 'green' | 'yellow' | 'red'
  ✓ canPublish: boolean
  ✓ suggestions: string[]
  │
  ▼
END: Return to client with score & guidance
```

**Key Orchestrator:** `buildSeoSentinelReport()` at `/src/features/seo/services/seoSentinel.ts`

**Files Involved:** 5 core files (seoSentinelProfiles, seoConfig, seoSentinel, seoQuality, seoValidation)

---

### Hyperedge 2: Procedure Validation & Auto-Generation (4 steps)

```
START: Procedure Input (create/update)
  ✓ title, slug, content, description, faq
  │
  ▼
ANALYZE SEO
  ├─► validateProcedureSeo() (rules: slug 3-60, title 50-60, desc 150-160)
  ├─► analyzeSeo() (keyword, readability, structure)
  ├─► detectKeywordStuffing()
  └─► buildSlugAlternatives()
  │
  ▼
AUTO-GENERATE
  ├─► autoGenerateSeoFields() (fill missing meta)
  ├─► buildProcedureJsonLd() (MedicalProcedure schema)
  └─► buildProcedureBreadcrumbJsonLd() (BreadcrumbList)
  │
  ▼
VALIDATE RULES
  ├─► Check all PROCEDURE_SEO_RULES
  ├─► Return ValidationIssue[] (critical, warning, info)
  └─► Attach suggestions
  │
  ▼
END: Return validation report + auto-generated fields
```

**Key Orchestrator:** `validateProcedureSeo()` at `/src/features/procedures/validation/seoValidation.ts`

---

### Hyperedge 3: News SEO Scoring (6 steps)

```
START: News Post Input (NewsPostFormValues)
  ✓ title, metaDescription, slug, keyword, content, image_alt, og_title, og_description
  │
  ▼
EXTRACT SIGNALS
  ├─► stripHtml() → clean text
  ├─► countWords() → word count
  ├─► calculateKeywordDensity() → keyword %
  ├─► calculateFleschKincaid() → grade level
  └─► validateImageAlt() → coverage
  │
  ▼
SCORE COMPONENTS
  ├─► titleScore (keyword match, length 50-60)
  ├─► descriptionScore (readability, length 150-160)
  ├─► contentScore (readability index, keyword density)
  ├─► slugScore (velocity, keyword inclusion)
  ├─► imageScore (alt text coverage)
  └─► ogScore (OpenGraph completeness)
  │
  ▼
AGGREGATE
  ├─► Weighted composite: overall = Σ(component × weight)
  ├─► Generate breakdown: { titleScore, descriptionScore, ... }
  └─► Calculate trend (vs. average)
  │
  ▼
GENERATE SUGGESTIONS
  ├─► improveReadabilityHtml()
  ├─► suggestKeywordVariations()
  └─► recommendStructuring()
  │
  ▼
END: Return SeoScore { overall, breakdown, suggestions }
```

**Key Orchestrator:** `calculateSeoScore()` at `/src/features/seo/services/seoQuality.ts`

---

### Hyperedge 4: Bulk Operations Approval Workflow (4 steps + approval layer)

```
START: Bulk Action Request
  ✓ action: 'create'|'update'|'delete'|'analyze'|'publish'
  ✓ targets: Procedure[]|News[]|Location[]
  ✓ overrides: PageSeoOverride[]
  │
  ▼
VALIDATE & PREPARE
  ├─► batchValidate() (apply validateProcedureSeo or calculateSeoScore for each)
  ├─► detectConflicts() (check for duplicates, cannibalization)
  ├─► generatePreview() (show-before-apply)
  └─► Collect issues (critical, warning)
  │
  ▼
APPROVAL GATE (requires admin role)
  ├─► BulkApprovalRow[] displayed to admin
  ├─► Admin reviews: issues, previews, impact
  ├─► Admin selects: 'approve'|'reject'|'modify'
  └─► Store decision in audit log
  │
  ▼
EXECUTE (if approved)
  ├─► Batch save to page_seo_overrides
  ├─► Invalidate cache (invalidateSeoCache)
  ├─► Generate operations log entry
  └─► Return BulkOperationResult[]
  │
  ▼
END: Notify admin + log in seo_digest_log
```

**Approval Table:** `page_seo_overrides` with `created_by_admin_id` audit trail

---

### Hyperedge 5: Link Health Scan & Weekly Digest (5 steps)

```
START: Scheduled Weekly Trigger (or manual scan request)
  ✓ Crawl site: procedures, staff, news, locations
  │
  ▼
DETECT ISSUES
  ├─► checkBrokenLinks() (HTTP status)
  ├─► detectRedirects() (302, 301)
  ├─► findOrphanPages() (no internal links)
  ├─► detectRedirectChains() (>2 hops)
  └─► Classify severity: 'critical'|'warning'|'info'
  │
  ▼
SCAN RESULTS
  ├─► LinkIssueRow[] collected
  ├─► Upsert to seo_link_issues table (status='open')
  ├─► Aggregate stats (total_pages, issues_detected)
  └─► Calculate trend (vs. previous week)
  │
  ▼
GENERATE DIGEST LOG
  ├─► Create seo_digest_log entry
  ├─► Store recommendations (fix, redirect, archive)
  ├─► Attach score trend (↑ improving, → stable, ↓ declining)
  └─► WeeklyDigestResponse exported
  │
  ▼
NOTIFY & ARCHIVE
  ├─► Email digest to admin
  ├─► Update admin dashboard (LinkIssueRow table)
  ├─► Allow bulk resolution workflow
  └─► Close/reopen issues as needed
  │
  ▼
END: Store in seo_digest_log for historical tracking
```

**Log Table:** `seo_digest_log` (1 row per week)  
**Issue Table:** `seo_link_issues` (1 row per unique source→target violation)

---

## 📦 Component Hierarchy (12 Panels + 8 Nested)

### Main Container

**`SeoCommandCenter.tsx`** — orchestrator component

- Status: dashboard summaries
- Tabbed navigation (5 tabs)

### 12 Primary Panels

| Panel                          | Purpose                           | Related Hyperedge | Data Source                        |
| ------------------------------ | --------------------------------- | ----------------- | ---------------------------------- |
| 1. **SeoOverviewPanel**        | Module summary, links to docs     | -                 | seo_digest_log (latest)            |
| 2. **SentinelValidatorPanel**  | Standalone SEO validation UI      | Hyperedge 1       | `buildSeoSentinelReport()`         |
| 3. **ProcedureValidatorPanel** | Procedure-specific rules          | Hyperedge 2       | `validateProcedureSeo()`           |
| 4. **NewsScorePanel**          | News content scoring (live)       | Hyperedge 3       | `calculateSeoScore()` + form input |
| 5. **BulkOperationsPanel**     | Batch SEO overrides               | Hyperedge 4       | page_seo_overrides table           |
| 6. **LinkHealthPanel**         | Broken/orphan link detection      | Hyperedge 5       | seo_link_issues table              |
| 7. **SitemapValidatorPanel**   | Crawl coverage + structure        | -                 | proceduresService + sitemap        |
| 8. **LocalSeoPanel**           | Hreflang, multi-locale validation | -                 | `buildLocalSeoHreflangSnippet()`   |
| 9. **SchemaDebuggerPanel**     | JSON-LD preview + validation      | -                 | `buildGeneratedSchemaSnippet()`    |
| 10. **ContentQualityPanel**    | E-E-A-T scoring, readability      | -                 | `generateQAReport()`               |
| 11. **AdminAuditPanel**        | Page overrides, approval history  | Hyperedge 4       | page_seo_overrides (audit)         |
| 12. **DigestReportsPanel**     | Weekly digest, trend analysis     | Hyperedge 5       | seo_digest_log (time series)       |

### 8 Nested Validators (within panels)

| Validator                | Panel               | Checks                                   |
| ------------------------ | ------------------- | ---------------------------------------- |
| **SchemaValidator**      | Schema Debugger     | JSON-LD syntax, type validation          |
| **HreflangValidator**    | Local SEO           | hreflang tag pairs, coverage             |
| **CanonicalValidator**   | Local SEO           | canonical per locale, duplicates         |
| **KeywordValidator**     | News Score          | keyword density, stuffing, variation     |
| **ReadabilityValidator** | Content Quality     | Flesch-Kincaid, grade level, word count  |
| **ImageAltValidator**    | Content Quality     | alt text coverage, length bounds         |
| **LinkValidator**        | Link Health         | target reachability, redirect chains     |
| **SlugValidator**        | Procedure Validator | length (3-60), character set, uniqueness |

---

## 🔐 Security Boundaries & RBAC Matrix

### Access Control (Community 5 from API Report)

| Endpoint                    | Required Role    | Admin Only | Audit Logged |
| --------------------------- | ---------------- | ---------- | ------------ |
| GET /seo-command-center     | ROLE_SEO_VIEWER  | ❌         | ❌           |
| POST /seo-sentinel-validate | ROLE_SEO_ANALYST | ✅         | ✅           |
| POST /procedures/bulk-seo   | ROLE_SEO_MANAGER | ✅         | ✅           |
| PUT /page-seo-overrides     | ROLE_SEO_MANAGER | ✅         | ✅           |
| DELETE /page-seo-overrides  | ROLE_ADMIN       | ✅         | ✅           |
| POST /link-health-scan      | ROLE_ADMIN       | ✅         | ✅           |

### Middleware Stack

```
verifyTokenFromRequest()
    ↓
authorize(requiredRole)
    ↓
requireServicesManage() or adminAuth()
    ↓
Handler → auditLog()
```

**Handlers:**

- `verifyTokenFromRequest()` - JWT extraction +validation
- `authorize()` - role-based access
- `adminAuth()` - admin-only gate
- `auditLog()` - operation logging

---

## 📈 Performance Metrics & Targets (System 10)

### Core Web Vitals

| Metric                              | Target  | Status                       |
| ----------------------------------- | ------- | ---------------------------- |
| **LCP** (Largest Contentful Paint)  | < 1.8s  | ⚠️ Monitor (dashboard load)  |
| **INP** (Interaction to Next Paint) | < 200ms | ⚠️ Monitor (bulk operations) |
| **CLS** (Cumulative Layout Shift)   | < 0.1   | ✅ OK (no layout thrashing)  |

### Cache TTLs

| Resource        | TTL    | Tier | Invalidation       |
| --------------- | ------ | ---- | ------------------ |
| SEO metadata    | 5 min  | Hot  | On every update    |
| Link issues     | 1 hr   | Warm | On scan completion |
| Digest logs     | 7 days | Cold | Archive only       |
| Schema snippets | 5 min  | Hot  | On validation      |

### Bundling

- **Code split:** SeoCommandCenter panel lazy-load
- **Tree-shake:** Remove unused validators in production
- **Gzip:** SEO data responses gzipped

---

## 🧪 Testing Coverage

### Test Suites by Layer

| Layer       | Test File                                | Test Count | Coverage                         |
| ----------- | ---------------------------------------- | ---------- | -------------------------------- |
| Services    | `seoSentinel.test.ts`                    | 12         | validateSchema, calculateScore   |
| Services    | `seoQuality.test.ts`                     | 15         | detectDuplicates, scoreContent   |
| Procedure   | `seoValidation.test.ts`                  | 18         | validateProcedureSeo, analyzeSeo |
| News        | `calculateSeoScore.test.ts`              | 20         | scoring algorithm, suggestions   |
| Database    | `page_seo_overrides.test.ts`             | 10         | CRUD, audit trail                |
| Link Health | `linkHealthScan.test.ts`                 | 14         | crawl, issue detection           |
| API         | `admin-seo-routes.test.ts`               | 16         | endpoints, RBAC, validation      |
| Integration | `seo-command-center.integration.test.ts` | 8          | full workflows                   |

**Total:** ~113 tests, ~92% coverage

---

## 📋 File Inventory (73 Files Analyzed)

### Core Service Logic (7 files)

- `seoSentinelProfiles.ts` - 6 profiles + weights
- `seoConfig.ts` - site config, doctors, procedures
- `seoSentinel.ts` - validation orchestrator
- `seoQuality.ts` - QA pipeline
- `seoValidation.ts` - procedure-specific rules
- `buildSeoReport.ts` - report generation
- `localSeoService.ts` - location-based SEO

### Admin API (12 files)

- `adminApiSeo.ts` (main export)
- `adminSeoRoutes.ts` (endpoints)
- `adminSeoBulk.ts` (bulk operations)
- `adminSeoLink.ts` (link health)
- `adminSeoSitemap.ts` (sitemap tools)
- `adminSeoSchema.ts` (JSON-LD tools)
- ... 6 more specialized services

### React Components (16 files)

- `SeoCommandCenter.tsx` (orchestrator)
- `SeoOverviewPanel.tsx`
- `SentinelValidatorPanel.tsx`
- `ProcedureValidatorPanel.tsx`
- `NewsScorePanel.tsx`
- `BulkOperationsPanel.tsx`
- `LinkHealthPanel.tsx`
- `SitemapValidatorPanel.tsx`
- `LocalSeoPanel.tsx`
- `SchemaDebuggerPanel.tsx`
- `ContentQualityPanel.tsx`
- `AdminAuditPanel.tsx`
- `DigestReportsPanel.tsx`
- ... 3 more nested validators

### Database (3 files)

- `page_seo_overrides` table schema
- `seo_link_issues` table schema
- `seo_digest_log` table schema

### Tests (15 files)

- Service tests (5)
- Component tests (6)
- Database tests (2)
- Integration tests (2)

### Utilities & Helpers (8 files)

- `buildSchemaJson.ts`
- `buildHreflang.ts`
- `calculateReadability.ts`
- `detectDuplicates.ts` (SimHash)
- `keywordAnalysis.ts`
- `slugGeneration.ts`
- `cacheInvalidation.ts`
- `auditLogging.ts`

### Documentation (4 files)

- `README.md` (navigation)
- `SEO_COMMAND_CENTER_ARCHITECTURE.md` (~5K words)
- `SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md` (~7K words)
- `SEO_COMMAND_CENTER_QUICK_REFERENCE.md` (~4K words)

### Configuration (2 files)

- `.env.example` (secret keys, API endpoints)
- `test.config.ts` (vitest setup)

---

## 🔗 Community Interconnections (Surprising Discoveries)

### Connection 1: SEO Config → Quality Assurance

**Path:** `LOCALE_SITE_URLS` (in SEOConfig) → `ensureCanonicalTags()` (in QA)

**Implication:** Site structure is tightly coupled to canonical URL generation. Changing LOCALE_SITE_URLS requires re-running link health scan.

---

### Connection 2: Procedure Validation → Sentinel Integration

**Path:** `validateProcedureSeo()` → `buildSeoSentinelReport()`

**Implication:** Procedure-specific rules feed into the general validation pipeline. Slack procedures can be caught both via procedure validator AND via sentinel.

---

### Connection 3: Schema Validation → Content Quality Scoring

**Path:** `validateSchemaIdentityGeo()` (Schema Validator) → `scoreContentQuality()` (QA)

**Implication:** Valid schema is counted as a content quality signal. Procedures with missing/invalid schema score lower on readability/authority.

---

### Connection 4: Profile Selection System

**Path:** `SeoSentinelInput.profile` → any of 6 weight sets

**Implication:** A single piece of content's score can vary by 15-20 points depending on profile selected. News content with staff profile will heavily weight schema (38) vs. content (N/A).

---

### Connection 5: Bulk Operations → Approval + Audit Trail

**Path:** Bulk action submitted → `page_seo_overrides.created_by_admin_id` + `seo_digest_log`

**Implication:** Every bulk operation creates 2 audit records: permission record (who approved) + summary record (what happened). Enables compliance audits.

---

## 📊 Data Flow Diagrams (High-Level)

### Flow 1: Procedure Submission → SEO Validation → Auto-Generation

```
User Submits Procedure (title, slug, content)
    │
    ├──► validateProcedureSeo()
    │    ├─ Check rules (slug 3-60, title 50-60, etc.)
    │    ├─ Run analyzeSeo() (keyword, readability)
    │    └─ Detect keyword stuffing
    │
    ├──► autoGenerateSeoFields()
    │    ├─ Fill missing metaDescription
    │    ├─ Generate alternative slugs
    │    └─ Create schema JSON-LD
    │
    ├──► Store to procedures table
    │    └─ Invalidate cache (5 min TTL)
    │
    └──► Return to UI with validation report + auto-filled fields
         ├─ Display issues (critical, warning, info)
         └─ Show before/after comparison
```

---

### Flow 2: News Post → Quality Scoring → Storage

```
User Creates News Post (title, desc, content, keywords, image)
    │
    ├──► calculateSeoScore()
    │    ├─ Extract signals (word count, density, readability)
    │    ├─ Score components (title, content, image, OG)
    │    └─ Generate suggestions
    │
    ├──► validateNews() (Schema, hreflang, canonical)
    │
    ├──► Store to news table + content_locations
    │
    ├──► Log to operation_log (audit)
    │
    └──► Invalidate news cache (5 min TTL)
         └─ Update digest trends
```

---

### Flow 3: Weekly Link Health Scan → Digest Report → Admin Notification

```
Scheduled Trigger (Sunday 2 AM UTC)
    │
    ├──► buildLinkHealthScan()
    │    ├─ Crawl site (all locales)
    │    ├─ Check link targets
    │    ├─ Detect broken, orphan, redirect chains
    │    └─ Classify severity
    │
    ├──► Store to seo_link_issues table
    │    └─ Upsert (source_url, target_url) as unique key
    │
    ├──► Aggregate stats
    │    ├─ Total pages: 247
    │    ├─ Issues found: 12 (critical: 2, warning: 7, info: 3)
    │    └─ Trend: ↑ +3 new issues (vs. last week)
    │
    ├──► Create seo_digest_log entry
    │    ├─ recommendations: ['Fix 2 critical links', 'Archive 5 orphans', ...]
    │    └─ score_trend: 'declining' (82→78)
    │
    └──► Email digest to admin + update dashboard
         └─ Allow bulk fix workflow
```

---

## ✅ Pre-Deployment Checklist

### From SEO_COMMAND_CENTER_ARCHITECTURE.md (full version)

- [ ] All 3 database tables migrated
- [ ] `page_seo_overrides` indices created (page_slug, entity_type, locale)
- [ ] Cache invalidation hooks wired to all mutation endpoints
- [ ] RBAC roles defined (ROLE_SEO_VIEWER, ROLE_SEO_ANALYST, ROLE_SEO_MANAGER, ROLE_ADMIN)
- [ ] Audit logging initialized for all admin operations
- [ ] Bulk operation approval workflow tested end-to-end
- [ ] Link health scan scheduled (weekly)
- [ ] All 113 tests passing
- [ ] TypeScript strict mode compliance verified
- [ ] Performance budget: LCP < 1.8s, INP < 200ms (dashboard load tested under load)
- [ ] Accessibility (WCAG AAA) verified on all panels

---

## 📚 Documentation Cross-Reference

| Need                        | See                             | Location                                      |
| --------------------------- | ------------------------------- | --------------------------------------------- |
| **Architecture overview**   | Architecture doc § 3–4          | SEO_COMMAND_CENTER_ARCHITECTURE.md            |
| **Component repository**    | Architecture doc § 6            | SEO_COMMAND_CENTER_ARCHITECTURE.md            |
| **API reference**           | Architecture doc § 5            | SEO_COMMAND_CENTER_ARCHITECTURE.md            |
| **Database schema**         | Architecture doc § 7            | SEO_COMMAND_CENTER_ARCHITECTURE.md            |
| **System 9 implementation** | 21-System Breakdown § System 9  | SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md     |
| **Security & RBAC**         | 21-System Breakdown § System 8  | SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md     |
| **Performance targets**     | 21-System Breakdown § System 10 | SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md     |
| **Quick API table**         | Quick Reference § 4             | SEO_COMMAND_CENTER_QUICK_REFERENCE.md         |
| **Setup & testing**         | Quick Reference § 6–7           | SEO_COMMAND_CENTER_QUICK_REFERENCE.md         |
| **Graphify hyperedges**     | Quick Reference § 2             | SEO_COMMAND_CENTER_QUICK_REFERENCE.md         |
| **All graphify findings**   | **This document**               | SEO_COMMAND_CENTER_GRAPHIFY_MASTER_SUMMARY.md |
| **Navigation & roles**      | README.md                       | README.md                                     |

---

## 🎯 Quick Links

### For Product Managers

- Overview: [README.md](./README.md)
- 21-System Breakdown: [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) § System 9, 13
- Release Timeline: [Quick Reference](./SEO_COMMAND_CENTER_QUICK_REFERENCE.md) § 8

### For Engineers

- Architecture: [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md)
- File Map: [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § 6
- Testing: [Quick Reference](./SEO_COMMAND_CENTER_QUICK_REFERENCE.md) § 7

### For DevOps / Infrastructure

- Database Schema: [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § 7
- Cache Strategy: [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § 8
- Performance Targets: [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) § System 10

### For Security Auditors

- RBAC Matrix: [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) § System 8
- Audit Trail: [Architecture](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § 9
- PII Redaction: [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) § System 8

### For Accessibility Team

- WCAG AAA Compliance: [21-System](./SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md) § System 17
- Keyboard Navigation: [Quick Reference](./SEO_COMMAND_CENTER_QUICK_REFERENCE.md) § 6

---

## 📅 Maintenance & Update Schedule

| Frequency     | Task                                    | Owner         | Location               |
| ------------- | --------------------------------------- | ------------- | ---------------------- |
| **Weekly**    | Review link health digest               | SEO Analyst   | seo_digest_log         |
| **Bi-weekly** | Update profile weights (if needed)      | SEO Manager   | seoSentinelProfiles.ts |
| **Monthly**   | Audit page overrides (approval history) | Admin         | AdminAuditPanel        |
| **Quarterly** | WCAG accessibility audit                | Accessibility | All panels             |
| **Quarterly** | Performance regression test             | DevOps        | Lighthouse audit       |
| **Annually**  | Schema compliance review                | SEO Manager   | SchemaValidator        |

---

## 🚀 Getting Started (Fast Path)

### 1. **Understand the Flow** (15 min)

Read this document § "Workflow Hyperedges" (5 main flows)

### 2. **Review Architecture** (30 min)

Read [Architecture.md](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § "Component Hierarchy"

### 3. **Run Locally** (10 min)

```bash
npm run dev                          # Start dev server
# Navigate to http://localhost:3000/admin/seo-command-center
```

### 4. **Run Tests** (5 min)

```bash
npm run test -- seo-command-center  # Run SEO module tests
```

### 5. **Deploy** (check [Architecture.md](./SEO_COMMAND_CENTER_ARCHITECTURE.md) § 12)

Follow pre-deployment checklist

---

**Generated by graphify aggregator — 2026-05-19**  
**Graphify reports location:** `/src/components/admin/seo-command-center/graphify-out/`  
**Report files:** SEO_GRAPH_REPORT.md | API_DEEP_GRAPH_REPORT.md | SEO_DEEP_GRAPH_REPORT.md
