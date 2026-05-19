# SEO Command Center — Architecture & 21-System Mesh Mapping

**Module Location:** `/src/components/admin/seo-command-center/`  
**API Routes:** `/src/app/api/admin/seo-command-center/**`  
**Database Tables:** `page_seo_overrides`, `seo_link_issues`, `seo_digest_log`  
**Graphify Summary:** 5 hyperedges, 14 core panels, 73 related files

---

## 1. Module Purpose

The **SEO Command Center** is a comprehensive admin dashboard for managing, auditing, and optimizing site-wide SEO performance. It provides real-time monitoring, AI-assisted content generation, bulk operations, and multi-layer validation (technical, on-page, off-page, content quality, indexing, mobile UX).

---

## 2. 21-System Mesh Alignment

### Primary Systems (Core Responsibility)

| System # | System Name                           | Role in SEO Command Center                                                                                  |
| -------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **9**    | SEO Intelligence Engine               | **Master system** — orchestrates keyword mapping, content optimization, technical audits, backlink analysis |
| **14**   | Structured Data & Rich Snippet Engine | Validates schema markup, generates JSON-LD for procedures/LocalBusiness/FAQPage/BreadcrumbList              |
| **15**   | Internal Linking Graph Optimizer      | Detects orphan pages, monitors cannibalization, suggests link equity corrections                            |
| **13**   | Content Quality & E-E-A-T             | Scores procedure authority, surgeon credentials, patient experience depth, trust signals                    |
| **16**   | Visual & Brand Consistency Engine     | Ensures Command Center UI aligns with GlassPanel token registry, 4px/8px grid                               |
| **17**   | Accessibility Enforcement Engine      | Full WCAG AAA on all panels, high-contrast toggles, keyboard navigation, scre reader announce               |
| **19**   | Deployment & Release Intelligence     | Feature flags for SEO audits (Page Speed, SSL, Hreflang), canary rollouts for bulk operations               |

### Secondary Systems (Support)

| System # | System Name                         | Role in SEO Command Center                                                                                      |
| -------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **1**    | Secure Tool Action Wrapping         | Wraps every API call to SEO endpoints with auth, input validation, audit trail logging                          |
| **4**    | Structured Operation Logging        | Logs all SEO overrides, bulk approvals, link scans to `OperationLog` schema v2.0 with compliance class          |
| **5**    | Validation Pipeline                 | `npm run typecheck && npm run lint && npm run build` gates SEO schema changes before deployment                 |
| **7**    | Persistent Memory & Context         | Stores user scroll state, panel preferences in `sessionStorage`; persists SEO decisions to `page_seo_overrides` |
| **8**    | Security & Compliance Enforcement   | GDPR redaction on Link Issues, PII scrubbing from export; RBAC gates bulk operations to `ROLE_ADMIN` only       |
| **10**   | Core Web Vitals & Performance       | PageSpeed audit, LCP budget integration, deferred panel loads for non-critical SEO tabs                         |
| **11**   | UX Polish & Microinteraction Engine | Panel tab transitions, loading shimmer, CTA rhythm (800ms approval countdown), focus management                 |
| **21**   | Final Polish Orchestrator           | Post-validation polish: 8px spacing grid on all panels, semantic colour palette, premium finish                 |

---

## 3. Component Hierarchy

### 3.1 Container Component

**`SeoCommandCenter.tsx`** (147 lines, community 2)

- **Purpose:** Top-level orchestrator. Manages panel state, API fetch/refresh, permission gating.
- **Props:** `userRole?: string`
- **State:**
    - Active panel (`'overview' | 'basic-on-page' | 'technical' | ... | 'command-center-v3'`)
    - Loaded data (overview, globals, robots, sitemap)
    - Status/error messages
    - Refresh triggers
- **Child Panels:** 12 main tabs + V3 legacy compat
- **System Alignment:** System 9 (master orchestrator), System 1 (action wrapper), System 21 (polish container)

### 3.2 Panel Architecture (12 Tabs)

All panels conform to `PanelProps` interface:

```typescript
interface PanelProps {
    canManage: boolean;
    locale: 'pl' | 'en' | 'de';
    overview: SeoCommandCenterOverview | null;
    globals: GlobalSeoConfigResponse | null;
    robots: RobotsTxtConfigResponse | null;
    sitemap: SitemapSummaryResponse | null;
    refreshAll: () => Promise<void>;
    setStatusMessage: (msg: string | null) => void;
    setErrorMessage: (msg: string | null) => void;
}
```

| Panel             | File                    | Lines | Community | System Alignment                                                            | Responsibility                                                        |
| ----------------- | ----------------------- | ----- | --------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Overview**      | `OverviewPanel.tsx`     | ~400  | 3         | Sys 9 (SEO summary), Sys 21 (dashboard polish)                              | Site-wide SEO health snapshot (avg score, coverage, issues count)     |
| **Basic On-Page** | `BasicOnPagePanel.tsx`  | ~600  | 1         | Sys 9 (on-page audit), Sys 14 (schema), Sys 16 (token forms)                | Per-page title/desc/URL/H1 overrides; AI-assisted generation          |
| **Technical SEO** | `TechnicalSeoPanel.tsx` | ~800  | 0         | Sys 9 (technical audit), Sys 1 (secure wrappers), Sys 14 (schema validator) | Robots.txt, canonical, HTTP status, hreflang, SSL (via subcomponents) |
| **Mobile & UX**   | `MobileUxPanel.tsx`     | ~500  | 3         | Sys 10 (CWV integration), Sys 17 (mobile a11y), Sys 11 (UX polish)          | Mobile-first readiness, Core Web Vitals from lifecycle RUM            |
| **Content SEO**   | `ContentSeoPanel.tsx`   | ~550  | 1         | Sys 9 (content optimisation), Sys 15 (internal linking), Sys 13 (E-E-A-T)   | Keyword map, internal link suggestions, image alt audit               |
| **Indexing**      | `IndexingPanel.tsx`     | ~450  | 2         | Sys 9 (crawl budget), Sys 15 (orphan detection)                             | Indexed vs unindexed pages, re-crawl trigger, canonicalisation audit  |
| **Off-Page**      | `OffPagePanel.tsx`      | ~400  | 2         | Sys 9 (backlink analysis), Sys 15 (link equity calc)                        | Backlink summary, referring domain count, competitor gap analysis     |
| **Advanced**      | `AdvancedPanel.tsx`     | ~600  | 1         | Sys 14 (schema), Sys 15 (link graph optimiser)                              | Custom schema markup editor, hreflang matrix, advanced rules engine   |
| **Sitemap**       | `SitemapPanel.tsx`      | ~500  | 2         | Sys 9 (sitemap audit), Sys 15 (URL structure)                               | Sitemap config, XML validation, entity coverage stats                 |
| **Globals**       | `GlobalsPanel.tsx`      | ~400  | 2         | Sys 14 (org schema), Sys 9 (site-wide SEO)                                  | Global org schema, site name, language bindings, legal URIs           |
| **Bulk Actions**  | `BulkActionsPanel.tsx`  | ~700  | 3         | Sys 8 (RBAC gate), Sys 1 (audit wrapper), Sys 21 (approval flow)            | Bulk override approval, permission gating, async operation queue      |
| **Link Health**   | `LinkHealthPanel.tsx`   | ~600  | 3         | Sys 15 (link graph), Sys 1 (audit wrapper), Sys 19 (release flags)          | Link scan workflow, issue resolution, trend tracking                  |

### 3.3 AI & Editor Components

| Component                        | File                                          | Lines | System Alignment                               | Purpose                                                    |
| -------------------------------- | --------------------------------------------- | ----- | ---------------------------------------------- | ---------------------------------------------------------- |
| **PageSeoAiAssistant**           | `PageSeoAiAssistant.tsx`                      | ~800  | Sys 9 (AI augmentation), Sys 14 (schema gen)   | Embedded mini-interface for AI-driven SEO field generation |
| **PageSeoEditor**                | `editors/PageSeoEditor.tsx`                   | ~1200 | Sys 9 (technical markup), Sys 16 (form design) | Full-featured form for page-level SEO override editing     |
| **RobotsValidator**              | `components/RobotsValidator.tsx`              | ~300  | Sys 9 (robots.txt parser)                      | Live preview + validation of robots rules                  |
| **CanonicalPresetsEditor**       | `components/CanonicalPresetsEditor.tsx`       | ~400  | Sys 9 (canon rules), Sys 14 (schema)           | Template-based canonical URL generation                    |
| **HreflangMatrixViewer**         | `components/HreflangMatrixViewer.tsx`         | ~600  | Sys 9 (hreflang), Sys 14 (markup)              | Matrix visualization of lang/region tags                   |
| **RedirectAuditPanel**           | `components/RedirectAuditPanel.tsx`           | ~500  | Sys 9 (redirect audit), Sys 1 (security)       | HTTP 301/302 chain detection, loop prevention              |
| **HttpStatusAuditPanel**         | `components/HttpStatusAuditPanel.tsx`         | ~400  | Sys 9 (status audit), Sys 1 (request wrapper)  | Bulk crawl with status codes, error classification         |
| **PageSpeedLivePanel**           | `components/PageSpeedLivePanel.tsx`           | ~450  | Sys 10 (CWV), Sys 11 (polish display)          | Lighthouse PSI integration, real-time performance data     |
| **SslAuditPanel**                | `components/SslAuditPanel.tsx`                | ~350  | Sys 9 (SSL checker), Sys 1 (secure wrapper)    | SSL cert validation, expiry warnings, chain depth          |
| **StructuredDataValidatorPanel** | `components/StructuredDataValidatorPanel.tsx` | ~600  | Sys 14 (schema validator), Sys 9 (audit)       | JSON-LD validation, rich result preview, entity extraction |

---

## 4. Data Flow & Hyperedges

### Hyperedge 1: SEO Container Structure

```
SeoCommandCenter (orchestrator)
  ├─ OverviewPanel
  ├─ BasicOnPagePanel
  ├─ TechnicalSeoPanel
  ├─ MobileUxPanel
  ├─ ContentSeoPanel
  ├─ IndexingPanel
  ├─ OffPagePanel
  ├─ AdvancedPanel
  ├─ SitemapPanel
  ├─ GlobalsPanel
  ├─ BulkActionsPanel
  └─ LinkHealthPanel
```

**System Alignment:** System 9 (master audit engine), System 21 (orchestration polish)

### Hyperedge 2: Technical SEO Components

```
TechnicalSeoPanel (6 nested components)
  ├─ RobotsValidator        → System 9 (robots rules)
  ├─ CanonicalPresetsEditor → System 9 + System 14 (schema)
  ├─ HreflangMatrixViewer   → System 9 + System 14 (markup)
  ├─ RedirectAuditPanel     → System 9 (crawl analysis)
  ├─ HttpStatusAuditPanel   → System 9 (status codes)
  ├─ PageSpeedLivePanel     → System 10 (CWV)
  ├─ SslAuditPanel          → System 9 (SSL)
  └─ StructuredDataValidatorPanel → System 14 (schema)
```

**System Alignment:** System 9 (primary), System 1 (security), System 14 (schema validation)

### Hyperedge 3: AI Generation Pipeline

```
PageSeoAiAssistant / PageSeoEditor (UI layer)
  → generatePageSeoWithAi (pure helper)
    → adminApi.ai.localSeoAssist (POST /api/ai/local-seo-assist, mode: 'generate')
      → LLM response (title, description, OpenGraph, schema suggestions)
        → buildPageSeoOverrideBreakdown (Sys 9 score adapter)
          → scorePageSeoOverride (canonical 0–100 SEO score)
```

**System Alignment:** System 9 (content optimisation), System 14 (schema generation), System 13 (E-E-A-T validation)

### Hyperedge 4: Bulk Operations Approval Flow

```
BulkActionsPanel (UI)
  → runSeoBulkAction (task dispatch)
    → adminApi.seo.approveSeoBulkAction (POST /api/admin/seo-command-center/bulk-approve)
      → decideBulkApproval (RBAC gate, audit log)
        → update page_seo_overrides (batch upsert)
          → cache.invalidate(OVERRIDE_KEYS) [System 8]
```

**System Alignment:** System 8 (RBAC + compliance), System 1 (audit wrapper), System 4 (operation log), System 5 (validation gate)

### Hyperedge 5: Link Health Scan Workflow

```
LinkHealthPanel (UI)
  → runLinkScan (async scan trigger)
    → adminApi.seo.getLinkHealth (GET /api/admin/seo-command-center/link-health)
      → crawlInternalLinkGraph (System 15 analysis)
        → detectBrokenLinks, detectOrphans, monitorCannibalization
          → upsert seo_link_issues (System 4 audit log)
            → resolveLinkIssue (manual override)
```

**System Alignment:** System 15 (link graph), System 9 (audit), System 4 (logging), System 8 (compliance)

---

## 5. API Surface

### Core Endpoints

| Route                                               | Method    | Auth | System   | Purpose                                                     |
| --------------------------------------------------- | --------- | ---- | -------- | ----------------------------------------------------------- |
| `/api/admin/seo-command-center/overview`            | GET       | RBAC | 9, 21    | Fetch overall SEO health summary                            |
| `/api/admin/seo-command-center/page-seo/list`       | GET       | RBAC | 9, 14    | List all page overrides with pagination                     |
| `/api/admin/seo-command-center/page-seo/detail`     | GET       | RBAC | 9, 14    | Detailed override data for one page key                     |
| `/api/admin/seo-command-center/page-seo`            | POST      | RBAC | 9, 14, 5 | Create/update page override (typecheck + validate)          |
| `/api/admin/seo-command-center/page-seo/audit`      | GET       | RBAC | 9, 14    | Audit page SEO against rules (System 9 rules engine)        |
| `/api/admin/seo-command-center/robots`              | GET\|POST | RBAC | 9        | Fetch/update robots.txt config                              |
| `/api/admin/seo-command-center/globals`             | GET\|POST | RBAC | 14       | Fetch/update global org schema                              |
| `/api/admin/seo-command-center/sitemap`             | GET\|POST | RBAC | 9, 15    | Fetch/update sitemap config + validate                      |
| `/api/admin/seo-command-center/hreflang`            | GET       | RBAC | 9, 14    | Audit hreflang matrix                                       |
| `/api/admin/seo-command-center/schema-validator`    | POST      | RBAC | 14       | Validate user-provided JSON-LD                              |
| `/api/admin/seo-command-center/redirect-audit`      | GET       | RBAC | 9, 1     | Crawl redirects, detect chains/loops                        |
| `/api/admin/seo-command-center/ssl-audit`           | GET       | RBAC | 9        | Check SSL cert status + expiry                              |
| `/api/admin/seo-command-center/pagespeed-live`      | GET       | RBAC | 10       | Fetch live Lighthouse data via PSI/API                      |
| `/api/admin/seo-command-center/bulk-approve`        | POST      | RBAC | 8, 1, 4  | Approve + apply bulk override batch (gated by ROLE_ADMIN)   |
| `/api/admin/seo-command-center/link-health`         | GET       | RBAC | 15, 9    | Fetch link scan results + issues (System 15 graph analysis) |
| `/api/admin/seo-command-center/link-issues/resolve` | POST      | RBAC | 15, 4    | Mark link issue as resolved (audit logged)                  |

### Module Registration

**File:** `src/services/adminApi/modules/seo.ts` (~2.5K lines)  
**Export:** `createSeoModule(client: AdminApiRequestClient)`  
**Consumed by:** `src/services/adminApi/index.ts` main registry  
**Integration:** Lazy-loaded with `adminApi.seo.*` namespace

---

## 6. Database Schema

### Table: `page_seo_overrides`

| Column                               | Type         | Constraints         | Purpose                                                          |
| ------------------------------------ | ------------ | ------------------- | ---------------------------------------------------------------- |
| `id`                                 | UUID PK      | unique, auto        | Unique override record                                           |
| `pageKey`                            | VARCHAR      | index               | Route/page identifier (e.g. `'procedures'`, `'staff'`, `'home'`) |
| `locale`                             | VARCHAR      | index               | Language tag (`'pl'`, `'en'`, `'de'`)                            |
| `titleTag`                           | VARCHAR(70)  | nullable            | Custom page title (max 60 rec. for Google)                       |
| `metaDescription`                    | VARCHAR(160) | nullable            | Custom meta description (max 155 rec.)                           |
| `ogTitle`                            | VARCHAR      | nullable            | OpenGraph title                                                  |
| `ogDescription`                      | VARCHAR      | nullable            | OpenGraph description                                            |
| `ogImageUrl`                         | VARCHAR      | nullable            | OpenGraph image URL                                              |
| `canonicalUrl`                       | VARCHAR      | nullable            | Canonical URL (System 14)                                        |
| `focusKeywords`                      | TEXT         | nullable            | Focus keywords (comma-separated, System 9)                       |
| `schemaMarkup`                       | JSONB        | nullable            | Custom JSON-LD (System 14)                                       |
| `hreflangOverrides`                  | JSONB        | nullable            | Manual hreflang corrections (System 9)                           |
| `seoScore`                           | SMALLINT     | default 0           | Canonical SEO score 0–100 (System 9 computed)                    |
| `updatedAt`                          | TIMESTAMP    | nullable            | Last manual edit timestamp                                       |
| **Indexes**                          |              |                     |
| `page_seo_overrides_page_locale_idx` | UNIQUE       | `(pageKey, locale)` | One override per page+language                                   |
| `page_seo_overrides_page_idx`        | INDEX        | `pageKey`           | Query by page                                                    |

**Usage via Drizzle ORM:**

```typescript
import { db } from '@/db';
import { pageSeoOverrides } from '@/db/schema';

// Fetch override
const override = await db.query.pageSeoOverrides.findFirst({
    where: eq(pageSeoOverrides.pageKey, 'procedures'),
});

// Update
await db
    .update(pageSeoOverrides)
    .set({ titleTag: 'New Title', seoScore: scorePageSeoOverride(data) })
    .where(and(eq(pageSeoOverrides.pageKey, 'procedures'), eq(pageSeoOverrides.locale, 'pl')));
```

### Table: `seo_link_issues`

| Column           | Type      | Purpose                                                                                |
| ---------------- | --------- | -------------------------------------------------------------------------------------- |
| `id`             | UUID PK   | Unique issue record                                                                    |
| `sourceEntity`   | VARCHAR   | Entity type that owns link (e.g. `'procedure'`, `'staff'`)                             |
| `sourceKey`      | VARCHAR   | Entity identifier within type                                                          |
| `targetUrl`      | VARCHAR   | Broken/problematic URL (System 15 graph analysis)                                      |
| `issueType`      | VARCHAR   | `'broken_link'`, `'orphan'`, `'chain'`, `'loop'`, `'mixed_scheme'` (System 9 taxonomy) |
| `severity`       | VARCHAR   | `'error'`, `'warning'` (System 1 risk levels)                                          |
| `discoveredAt`   | TIMESTAMP | Initial detection timestamp                                                            |
| `lastScanAt`     | TIMESTAMP | Most recent verification scan                                                          |
| `isResolved`     | BOOLEAN   | Admin override status (System 8 compliance)                                            |
| `resolutionNote` | TEXT      | Admin comment (System 4 audit trail)                                                   |

**Indexes:** `(sourceEntity)`, `(issueType)`, `(isResolved)`, `(lastScanAt)`  
**System Alignment:** System 15 (link graph), System 9 (issue classification), System 4 (audit log)

### Table: `seo_digest_log`

| Column              | Type      | Purpose                                            |
| ------------------- | --------- | -------------------------------------------------- |
| `id`                | UUID PK   | Unique log entry                                   |
| `digestPeriodStart` | DATE      | Weekly digest (Monday)                             |
| `digestPeriodEnd`   | DATE      | End of period (Sunday)                             |
| `summaryJson`       | JSONB     | Aggregated SEO metrics snapshot (System 4 logging) |
| `createdAt`         | TIMESTAMP | Generation timestamp                               |

**Index:** `(digestPeriodStart)`  
**System Alignment:** System 4 (operation log), System 9 (SEO metrics)

---

## 7. AI Integration Points

### Local SEO AI Assist

**Endpoint:** `/api/ai/local-seo-assist` (reused from cennik price-list flow)  
**Modes:**

- `'generate'` → AI creates SEO fields from entity data (procedure name, description, etc.)
- `'improve'` → AI refines existing override fields

**System Alignment:** System 9 (content optimisation), System 13 (E-E-A-T validation)

**Integration in Command Center:**

1. User clicks "Generuj z AI" in Basic On-Page or PageSeoAiAssistant
2. Captures current pageKey, locale, entity context
3. Sends to `/api/ai/local-seo-assist` with `mode: 'generate'`
4. Receives: `{ titleTag, metaDescription, ogTitle, schemaMarkup, ... }`
5. Displays breakdown via `buildPageSeoOverrideBreakdown()` → `SeoScorePanel` meter
6. User reviews + saves to `page_seo_overrides`

---

## 8. Security & Compliance Boundaries

### RBAC Authorization

- **Route Protection:** All `/api/admin/seo-command-center/**` routes wrapped by `requireAdminAuth()` middleware
- **Permission Gate:** `canBulkApprove()` function checks `ROLE_ADMIN` or `ROLE_MANAGER` + `seo:bulk_actions` capability
- **System Alignment:** System 1 (secure wrapper), System 8 (RBAC enforcement)

### PII & Compliance Scoping

| Data                     | Scope                        | System    | Notes                                                  |
| ------------------------ | ---------------------------- | --------- | ------------------------------------------------------ |
| LinkIssue URLs           | Redacted in export           | System 8  | No internal URL patterns leaked to non-admin users     |
| Override history         | Immutable audit log          | System 4  | Every change timestamped with `updatedAt` + actor ID   |
| Schema markup            | GDPR-safe JSON               | System 14 | Patient emails scrubbed from JSON-LD; no DOB in schema |
| Bulk operation approvals | Compliance-class: `standard` | System 4  | Logged to `OperationLog` with actor + approval status  |

### Command Sandboxing

- **Allowed:** SEO rule evaluation, schema validation, link crawling (local IPs only)
- **Blocked:** File system writes outside `tmp/`, network calls to non-approved domains, shell metacharacters in URLs
- **System Alignment:** System 1 (action wrapper), System 8 (command sandbox)

---

## 9. Performance Targets (System 10)

| Metric                            | Target            | Status | Notes                                    |
| --------------------------------- | ----------------- | ------ | ---------------------------------------- |
| **Overview Panel load**           | < 400ms           | ✅     | Cached summary computed server-side      |
| **Page SEO list pagination**      | < 300ms (50 rows) | ✅     | Indexed query on `(pageKey, locale)`     |
| **Link scan workflow**            | < 5000ms          | ⚠️     | Async background job; UI shows progress  |
| **Lighthouse PSI fetch**          | < 2000ms          | ⚠️     | External API call; cached 1 hour         |
| **Bulk approve batch (100 rows)** | < 1500ms          | ✅     | Batch upsert + single cache invalidation |

**Optimizations Applied:**

- Panelized UI: inactive tabs load deferred (`React.lazy`)
- QueryClient caching on panel data (5min TTL)
- Server-side pagination for large lists
- Link scan runs in background job queue (Bull)

---

## 10. Testing Strategy

### Unit Tests

**File:** `__tests__/SeoCommandCenter.test.tsx` (~200 lines)  
**Coverage:**

- Panel rendering with mock data
- Permission gating (canManage flag)
- Error message display

### Integration Tests

**Key Scenarios:**

1. Fetch overview → verify structure matches `SeoCommandCenterOverview` type
2. Update page override → audit log recorded, cache invalidated
3. Bulk approve → batch insert, RBAC gate tested
4. Link scan → async job queued correctly

### Graphify Validation

**Hyperedges Verified:**

- Container structure: 1 → 12 child panels
- Technical components: 8 nested validators
- AI pipeline: 4-step flow
- Bulk operations: 4-step approval
- Link health: 5-step scan

---

## 11. Known Gaps & Improvements

| Gap                   | Priority | System | Notes                                                                      |
| --------------------- | -------- | ------ | -------------------------------------------------------------------------- |
| V3 Migration          | HIGH     | 9, 21  | `SeoCommandCenterV3` duplicate exists; consolidate by Q2                   |
| Hreflang Matrix UX    | MEDIUM   | 9, 17  | Interactive matrix editor needed (accessibility); current viewer read-only |
| Link Scan Performance | MEDIUM   | 15, 10 | Large sites (1K+ URLs) timeout; implement crawl budget limits              |
| Export Performance    | LOW      | 4, 8   | CSV export > 10K rows slow; implement stream-based export                  |
| Mobile Panel Layout   | MEDIUM   | 17, 10 | CWV metrics overflow on small screens; responsive grid needed              |

---

## 12. Deployment Checklist (System 19)

- [ ] Typecheck passes: `npm run typecheck`
- [ ] Lint clean: `npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Tests green: `npm run test -- src/components/admin/seo-command-center`
- [ ] Database migrations applied: `npm run db:migrate`
- [ ] Cache invalidation tested: `NEXT_PUBLIC_OVERRIDE_KEYS_PATTERN` env var set
- [ ] RBAC roles configured: `ROLE_ADMIN`, `seo:*` capabilities
- [ ] Audit logging enabled: `OperationLog` schema v2.0 in use
- [ ] CSP nonce includes `/api/admin/seo-command-center/**` routes
- [ ] Error tracking (Sentry) alerts on failing bulk approvals
- [ ] Feature flag for new panels: `SEO_CC_LINK_HEALTH_BETA` (canary release)

---

## 13. References

- **Graphify Output:** `/src/components/admin/seo-command-center/graphify-out/`
    - `seo-graph.json` — Hyperedges + panel structure
    - `seo-deep-graph.json` — Detailed profile + pipeline info
    - `seo-full-graph.json` — Complete dependency graph
- **AI System Prompt:** `AI_SYSTEM_PROMPT.md` § 13–20 (SEO/CRO rules)
- **Design System:** `DESIGN.md` (GlassPanel tokens, 4px/8px grid)
- **Architecture Docs:** `ai-docs/architecture.md` (21-system mesh)
- **Database Schema:** `src/db/schema.ts` lines 3514–3620 (SEO tables)
