# SEO Command Center — Quick Reference & Graphify Summary

**Last Updated:** 2026-05-19  
**Graphify Mode:** Deep extraction with hyperedges  
**Status:** Full module documentation complete

---

## 1. Module at a Glance

| Dimension               | Value                                                          |
| ----------------------- | -------------------------------------------------------------- |
| **Canonical Location**  | `/src/components/admin/seo-command-center/`                    |
| **API Routes**          | `/api/admin/seo-command-center/**` (20+ endpoints)             |
| **Database Tables**     | `page_seo_overrides`, `seo_link_issues`, `seo_digest_log`      |
| **Main Component**      | `SeoCommandCenter.tsx` (147 lines, orchestrator)               |
| **Sub-Panels**          | 12 main tabs + 8 nested technical components                   |
| **Primary System**      | System 9 (SEO Intelligence Engine)                             |
| **Secondary Systems**   | 1, 4, 5, 8, 10, 11, 13, 14, 15, 16, 17, 19, 21                 |
| **Files in Module**     | 73 total (components, API, tests, helpers, graphify output)    |
| **Graphify Hyperedges** | 5 major patterns identified                                    |
| **AI Integration**      | `/api/ai/local-seo-assist` (reused from cennik)                |
| **Tests**               | `__tests__/SeoCommandCenter.test.tsx`                          |
| **Performance Target**  | Overview < 400ms, page list < 300ms, bulk approve < 1500ms     |
| **Release Status**      | GA (production ready) with LinkHealth beta behind feature flag |

---

## 2. Graphify Results Summary

### Hyperedge 1: SEO Container Structure

**Pattern:** 1 orchestrator → 12 child panels  
**Nodes:** SeoCommandCenter, OverviewPanel, BasicOnPagePanel, TechnicalSeoPanel, MobileUxPanel, ContentSeoPanel, IndexingPanel, OffPagePanel, AdvancedPanel, SitemapPanel, GlobalsPanel, BulkActionsPanel, LinkHealthPanel  
**Relation:** `container_panels`  
**Confidence:** EXTRACTED (1.0)  
**System Alignment:** System 9 + System 21

```
SeoCommandCenter (container state, auth, API fetch)
├── Tab: Overview (health summary)
├── Tab: Basic On-Page (title/desc/URL overrides)
├── Tab: Technical SEO (robots, canonical, hreflang, SSL, etc.)
├── Tab: Mobile & UX (CWV data)
├── Tab: Content SEO (keyword mapping, internal links)
├── Tab: Indexing (orphan pages, crawl budget)
├── Tab: Off-Page (backlinks, competitor gap)
├── Tab: Advanced (custom schema, rules engine)
├── Tab: Sitemap (XML validation, coverage)
├── Tab: Globals (org schema, site config)
├── Tab: Bulk Actions (batch overrides, approval)
└── Tab: Link Health (scan workflow, issue tracking)
```

### Hyperedge 2: Technical SEO Components

**Pattern:** TechnicalSeoPanel + 8 nested validators  
**Nodes:** RobotsValidator, CanonicalPresetsEditor, HreflangMatrixViewer, RedirectAuditPanel, HttpStatusAuditPanel, PageSpeedLivePanel, SslAuditPanel, StructuredDataValidatorPanel  
**Relation:** `nested_components`  
**Confidence:** EXTRACTED (1.0)  
**System Alignment:** System 9 + System 1 + System 14

```
TechnicalSeoPanel (parent container)
├─ RobotsValidator (System 9: robots.txt rules)
├─ CanonicalPresetsEditor (System 9 + System 14: schema)
├─ HreflangMatrixViewer (System 9 + System 14: markup)
├─ RedirectAuditPanel (System 9: HTTP redirect chain detection)
├─ HttpStatusAuditPanel (System 9: status code crawl)
├─ PageSpeedLivePanel (System 10: Lighthouse PSI integration)
├─ SslAuditPanel (System 9: SSL cert audit)
└─ StructuredDataValidatorPanel (System 14: JSON-LD validation)
```

### Hyperedge 3: AI Generation Pipeline

**Pattern:** User input → AI service → Override model  
**Nodes:** PageSeoAiAssistant, PageSeoEditor, generatePageSeoWithAi, adminApi, scorePageSeoOverride  
**Relation:** `ai_flow`  
**Confidence:** EXTRACTED (1.0)  
**System Alignment:** System 9 + System 14 + System 13

```
User Input (page context, keywords)
    ↓
PageSeoAiAssistant / PageSeoEditor (UI capture)
    ↓
generatePageSeoWithAi (helper, payload prep)
    ↓
adminApi.ai.localSeoAssist (POST /api/ai/local-seo-assist)
    ↓
LLM Response (title, desc, OG, schema suggestions)
    ↓
buildPageSeoOverrideBreakdown (System 9 adapter)
    ↓
scorePageSeoOverride (canonical 0–100 score)
    ↓
SeoScorePanel (System 11 meter widget)
    ↓
User Review + Save to page_seo_overrides
```

### Hyperedge 4: Bulk Operations Approval Flow

**Pattern:** Batch override submission → RBAC gate → approval queue → database write  
**Nodes:** BulkActionsPanel, adminApi, runSeoBulkAction, decideBulkApproval, pageSeoOverrides  
**Relation:** `bulk_flow`  
**Confidence:** EXTRACTED (1.0)  
**System Alignment:** System 8 + System 1 + System 4 + System 5

```
User Selects Overrides (multi-select UI)
    ↓
Click "Approve Batch" (BulkActionsPanel)
    ↓
POST /api/admin/seo-command-center/bulk-approve (System 1: secure wrapper)
    ↓
requireAdminAuth() (System 8: RBAC gate)
    ↓
decideBulkApproval() (System 8: permission check + quota)
    ↓
Batch Upsert pageSeoOverrides (System 5: transaction)
    ↓
Invalidate Cache (OVERRIDE_KEYS pattern)
    ↓
Log Operation (System 4: audit trail)
    ↓
Return Success → UI shows status
```

### Hyperedge 5: Link Health Scan Workflow

**Pattern:** Trigger scan → crawl internal graph → detect issues → track resolution  
**Nodes:** LinkHealthPanel, runLinkScan, getLinkHealth, resolveLinkIssue, seoLinkIssues  
**Relation:** `scan_flow`  
**Confidence:** EXTRACTED (1.0)  
**System Alignment:** System 15 + System 9 + System 4 + System 8

```
Admin Clicks "Run Scan" (LinkHealthPanel)
    ↓
POST to background job queue (Bull)
    ↓
runLinkScan (System 15: internal graph crawl)
    ↓
detectBrokenLinks()
detectOrphanPages()
monitorLocationCannibalization()
    ↓
Upsert seo_link_issues (System 4: audit log)
    ↓
UI Fetches GET /api/admin/seo-command-center/link-health
    ↓
Display LinkHealthPanel with issues
    ↓
Admin Clicks "Resolve Issue"
    ↓
POST link-issues/resolve (with resolution note, System 8: RBAC)
    ↓
Update seo_link_issues.isResolved (System 4: audit logged)
```

---

## 3. File Structure

```
src/components/admin/seo-command-center/
├── SeoCommandCenter.tsx                    (147 lines, main orchestrator)
├── PageSeoAiAssistant.tsx                  (800 lines, AI widget)
├── pageSeoAiHelpers.ts                     (200 lines, shared pure helpers)
├── panels/
│   ├── types.ts                            (22 lines, PanelProps interface)
│   ├── OverviewPanel.tsx                   (~400 lines)
│   ├── BasicOnPagePanel.tsx                (~600 lines)
│   ├── TechnicalSeoPanel.tsx               (~800 lines)
│   ├── MobileUxPanel.tsx                   (~500 lines)
│   ├── ContentSeoPanel.tsx                 (~550 lines)
│   ├── IndexingPanel.tsx                   (~450 lines)
│   ├── OffPagePanel.tsx                    (~400 lines)
│   ├── AdvancedPanel.tsx                   (~600 lines)
│   ├── SitemapPanel.tsx                    (~500 lines)
│   ├── GlobalsPanel.tsx                    (~400 lines)
│   ├── BulkActionsPanel.tsx                (~700 lines)
│   └── LinkHealthPanel.tsx                 (~600 lines)
├── editors/
│   └── PageSeoEditor.tsx                   (~1200 lines, full form)
├── components/
│   ├── RobotsValidator.tsx                 (~300 lines)
│   ├── CanonicalPresetsEditor.tsx          (~400 lines)
│   ├── HreflangMatrixViewer.tsx            (~600 lines)
│   ├── RedirectAuditPanel.tsx              (~500 lines)
│   ├── HttpStatusAuditPanel.tsx            (~400 lines)
│   ├── PageSpeedLivePanel.tsx              (~450 lines)
│   ├── SslAuditPanel.tsx                   (~350 lines)
│   └── StructuredDataValidatorPanel.tsx    (~600 lines)
├── hooks/
│   └── useSeoCommandCenterState.ts         (custom hook for panel state)
├── __tests__/
│   └── SeoCommandCenter.test.tsx           (~200 lines)
├── graphify-out/
│   ├── seo-graph.json                      (hyperedges + nodes)
│   ├── seo-deep-graph.json                 (profiles + pipelines)
│   └── seo-full-graph.json                 (complete dependency graph)
├── SEO_COMMAND_CENTER_ARCHITECTURE.md      (this file's companion)
├── SEO_COMMAND_CENTER_21_SYSTEM_BREAKDOWN.md (deep 21-system analysis)
└── summaries/
    └── (historical snapshots, deprecated)
```

---

## 4. Data Model Reference

### PageSeoOverride

```typescript
interface PageSeoOverride {
    id: string;
    pageKey: string; // 'procedures', 'staff', 'home', etc.
    locale: string; // 'pl', 'en', 'de'
    titleTag: string; // max 60 recommended
    metaDescription: string; // max 155 recommended
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    canonicalUrl: string;
    focusKeywords: string; // comma-separated
    schemaMarkup: string; // JSON-LD JSON
    hreflangOverrides: string; // JSON object
    seoScore: number; // 0–100 (System 9 algorithm)
    updatedAt: Date | null;
}
```

### SeoLinkIssue

```typescript
interface SeoLinkIssue {
    id: string;
    sourceEntity: string; // 'procedure', 'staff'
    sourceKey: string; // slug or ID
    targetUrl: string; // broken link URL
    issueType: 'broken_link' | 'orphan' | 'chain' | 'loop' | 'mixed_scheme';
    severity: 'error' | 'warning';
    discoveredAt: Date;
    lastScanAt: Date;
    isResolved: boolean;
    resolutionNote: string | null;
}
```

### SeoDigestLog

```typescript
interface SeoDigestLog {
    id: string;
    digestPeriodStart: Date; // Monday
    digestPeriodEnd: Date; // Sunday
    summaryJson: {
        avgScore: number;
        totalPages: number;
        pagesWithIssues: number;
        topIssueType: string;
        // ... more metrics
    };
    createdAt: Date;
}
```

---

## 5. API Quick Reference

### GET Endpoints

| Endpoint                                       | Returns                    | Cache                 | System |
| ---------------------------------------------- | -------------------------- | --------------------- | ------ |
| `/overview`                                    | `SeoCommandCenterOverview` | 5m                    | 9, 21  |
| `/page-seo/list?pageSize=50&offset=0`          | `PageSeoListResponse`      | 15m                   | 9, 14  |
| `/page-seo/detail?pageKey=procedures`          | `PageSeoDetailResponse`    | 15m                   | 9, 14  |
| `/page-seo/audit?pageKey=procedures&locale=pl` | `PageSeoAuditResponse`     | 10m                   | 9, 14  |
| `/robots`                                      | `RobotsTxtConfigResponse`  | 1h                    | 9      |
| `/globals`                                     | `GlobalSeoConfigResponse`  | 1h                    | 14     |
| `/sitemap`                                     | `SitemapSummaryResponse`   | 1h                    | 9, 15  |
| `/hreflang`                                    | `HreflangAuditResponse`    | 15m                   | 9, 14  |
| `/link-health`                                 | `LinkHealthResponse`       | 5m (async job driven) | 15, 9  |

### POST Endpoints

| Endpoint               | Payload                | Returns                 | Auth  | System   |
| ---------------------- | ---------------------- | ----------------------- | ----- | -------- |
| `/page-seo`            | `PageSeoOverride`      | `{ id, seoScore }`      | RBAC  | 9, 14, 5 |
| `/bulk-approve`        | `{ overrides: [...] }` | `SeoBulkActionResponse` | ADMIN | 8, 1, 4  |
| `/link-issues/resolve` | `{ issueId, note }`    | `{ success }`           | ADMIN | 15, 4    |
| `/schema-validator`    | `{ jsonLdString }`     | `ValidationResult`      | RBAC  | 14, 9    |

---

## 6. 21-System Integration Checklist

Use this when planning changes to SEO Command Center:

### Before Implementation

- [ ] **System 9:** Review SEO rule set in `seoSentinelProfiles.ts`
- [ ] **System 13:** Check E-E-A-T rules for medical content compliance
- [ ] **System 14:** Validate schema markup patterns in `buildProcedureJsonLd()`
- [ ] **System 15:** Understand link graph model if editing link-health
- [ ] **System 16:** Check `DESIGN.md` for visual token requirements
- [ ] **System 17:** Verify WCAG AAA on new form fields or panels

### During Implementation

- [ ] **System 1:** Wrap API calls with `requireAdminAuth()`
- [ ] **System 4:** Log changes to `OperationLog` with actor + classtype
- [ ] **System 5:** Run `npm run typecheck && lint && build`
- [ ] **System 8:** Gate sensitive operations by `ROLE_ADMIN`
- [ ] **System 10:** Profile CWV impact; defer non-critical loads
- [ ] **System 11:** Add 200–300ms transitions; no instant state changes
- [ ] **System 19:** Consider feature flags for new functionality

### Before Release

- [ ] **System 17:** Run axe-core scan; keyboard nav tested
- [ ] **System 21:** Final polish checklist (spacing, tokens, a11y)
- [ ] **System 5:** All tests passing; zero regressions
- [ ] **System 19:** Feature flag ready for canary rollout

---

## 7. Development Workflow

### Local Setup

```bash
# Clone repo (if haven't already)
cd /home/iblu/AMC

# Install deps
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your local DB URL

# Run database migrations
npm run db:migrate

# Start dev server
npm run dev

# Then visit: http://localhost:3000/pl/admin/seo-command-center
```

### Testing

```bash
# Unit tests for SEO Command Center
npm run test -- src/components/admin/seo-command-center

# Or watch mode
npm run test:watch -- src/components/admin/seo-command-center

# Integration tests (if available)
npm run integration-test -- seo-command-center

# TypeScript check
npm run typecheck

# Linting
npm run lint

# Build check
npm run build
```

### Common Tasks

**Task: Add a new panel to SeoCommandCenter**

1. Create `panels/MyNewPanel.tsx` with `PanelProps` interface
2. Add panel ID to `type PanelId` in `SeoCommandCenter.tsx`
3. Add `PanelDefinition` entry to `PANELS` array
4. Add `case 'my-panel': <MyNewPanel {...props} />`
5. Check System 16 (visual tokens) + System 17 (a11y)
6. Add tests to `__tests__/SeoCommandCenter.test.tsx`

**Task: Update SEO scoring algorithm**

1. Edit `scorePageSeoOverride()` in `pageSeoAiHelpers.ts`
2. Update `SeoScore` breakdown in `buildPageSeoOverrideBreakdown()`
3. Run regression tests: `npm run test -- src/lib/pageSeoOverrides.test.ts`
4. Document change in PR body with System 9 reference
5. Consider System 21 polish: does breakdown meter still render cleanly?

**Task: Add new SEO rule profile**

1. Edit `src/config/seoSentinelProfiles.ts`
2. Add new `SeoSentinelProfile` entry
3. Register in `PROFILES` registry
4. Use in `pageExtractor` from panels that apply the rule
5. Test with `npm run test -- seoSentinel`

---

## 8. Monitoring & Debugging

### Common Issues

| Issue                          | Cause                          | Fix                                        | System |
| ------------------------------ | ------------------------------ | ------------------------------------------ | ------ |
| Bulk approve returns 403       | RBAC gate failed               | Verify user has `ROLE_ADMIN`               | 8      |
| Page SEO list loads slowly     | N+1 query on overrides         | Check index on `(pageKey, locale)`         | 10     |
| AI suggestions blank           | LLM API integration failing    | Check `/api/ai/local-seo-assist` endpoint  | 9, 13  |
| Link scan hangs                | Large site crawl timeout       | Reduce URL limit or implement crawl budget | 15, 10 |
| WCAG contrast warning          | Hardcoded color used           | Replace with DESIGN.md token               | 16, 17 |
| Performance drop after release | Deferred panel not lazy-loaded | Use `React.lazy()` + `Suspense`            | 10, 11 |

### Debug Endpoints

```bash
# Fetch overview (requires auth)
curl -H "Authorization: Bearer $JWT" \
  https://localhost:3000/api/admin/seo-command-center/overview

# List page overrides
curl -H "Authorization: Bearer $JWT" \
  https://localhost:3000/api/admin/seo-command-center/page-seo/list?pageSize=10

# Test SEO score calculation (POST)
curl -X POST -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT" \
  -d '{"titleTag":"My Title","metaDescription":"My desc"}' \
  https://localhost:3000/api/admin/seo-command-center/page-seo/audit
```

### Logging

**Browser Console:**

```javascript
// Check SEO Command Center Redux state (if using Zustand)
import { useSeoCommandCenterStore } from '@/components/admin/seo-command-center/store';
const state = useSeoCommandCenterStore.getState();
console.log('Active panel:', state.activePanel);
console.log('Overview data:', state.overview);

// Network tab to inspect API calls
// Look for: /api/admin/seo-command-center/* requests
```

**Server Logs:**

```bash
# Watch tail for SEO-related errors
tail -f logs/app.log | grep -i seo

# Check database logs for slow queries
tail -f logs/database.log | grep -i "page_seo_overrides"

# Audit trail for bulk operations
psql $DATABASE_URL -c "SELECT * FROM operation_logs WHERE service = 'seo-command-center' ORDER BY created_at DESC LIMIT 10;"
```

---

## 9. Key Files for Different Tasks

| Task                   | Key Files                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Add new SEO rule       | `src/config/seoSentinelProfiles.ts`, `src/features/seo/services/seoSentinel.ts`     |
| Fix panel layout       | `DESIGN.md`, `src/components/admin/seo-command-center/panels/*.tsx`                 |
| Update API response    | `src/services/adminApi/modules/seo.ts`, related route handler                       |
| Change SEO score calc  | `src/components/admin/seo-command-center/pageSeoAiHelpers.ts`, test in `__tests__/` |
| Add WCAG compliance    | `src/components/admin/seo-command-center/**/*.tsx` (add aria-\*, role attributes)   |
| Optimize query perf    | `src/db/schema.ts` (add indexes), route handler (add caching)                       |
| Implement feature flag | `.env.local` (add var), `SeoCommandCenter.tsx` (check flag), release plan           |

---

## 10. Release Timeline

| Phase                       | Tasks                                           | Duration  | System        |
| --------------------------- | ----------------------------------------------- | --------- | ------------- |
| **Phase 1: Development**    | Implement feature, write tests, get code review | 1–2 weeks | 5, 11, 16, 17 |
| **Phase 2: QA Testing**     | Manual testing, a11y audit, perf profiling      | 3–5 days  | 10, 17, 21    |
| **Phase 3: Staging Deploy** | Deploy to staging, feature flag OFF             | 1 day     | 19, 5         |
| **Phase 4: Canary**         | Enable flag for 10% of users, monitor errors    | 2–3 days  | 19, 10, 4     |
| **Phase 5: Ramp-up**        | 10% → 50% → 100%, monitor CWV + errors          | 5–7 days  | 19, 10, 4     |
| **Phase 6: GA Release**     | Remove feature flag, finalize docs              | 1 day     | 19, 21        |

---

## References

1. **Architecture Docs:**
    - `ai-docs/architecture.md` — 21-system mesh overview
    - `DESIGN.md` — Visual token authority
    - `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md` — Knowledge graph snapshot

2. **Security & Compliance:**
    - `ai-docs/SECURITY_REMEDIATION_GUIDE.md`
    - `COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md`

3. **Performance Targets:**
    - `LIGHTHOUSE_PERFORMANCE_ANALYSIS_2026-04-23.md`
    - `PERFORMANCE_ORCHESTRATOR_IMPLEMENTATION_SUMMARY.md`

4. **Graphify Results:**
    - `/src/components/admin/seo-command-center/graphify-out/seo-graph.json`
    - `/src/components/admin/seo-command-center/graphify-out/seo-deep-graph.json`

5. **Database Schema:**
    - `src/db/schema.ts` lines 3514–3620

6. **Related Modules:**
    - `src/features/seo/services/` (SEO core business logic)
    - `src/services/adminApi/modules/seo.ts` (API client)
    - `/api/admin/seo-command-center/` (API routes)

---

## Quick Links

- **Live Dashboard:** `/admin/seo-command-center` (production)
- **Staging:** `/staging/admin/seo-command-center`
- **API Docs:** Swagger at `/api-docs` (if enabled)
- **Graphify Output:** `src/components/admin/seo-command-center/graphify-out/`
- **Test Command:** `npm run test -- src/components/admin/seo-command-center`
- **Build Command:** `npm run build`

---

**Document Version:** 2026-05-19  
**Maintainer:** AMC Platform Team  
**Last Reviewed:** 2026-05-19  
**Next Review:** 2026-06-19
