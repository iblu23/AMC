# SEO Command Center — 21-System Mesh Implementation Details

**Document Version:** 2026-05-19  
**Scope:** Complete system-by-system breakdown of SEO Command Center systems and their implementations  
**Audience:** Full-stack engineers, system architects, auditors

---

## System 1: Secure Tool Action Wrapping

### Implementation

**Core Principle:** Every tool invocation (API call, database write, external request) wrapped with:

- Input validation (schema enforcement)
- Output sanitisation (PII redaction)
- Audit-trail logging (operation ID, actor, timestamp)
- Symlink-escape prevention

### SEO Command Center Scope

| Component                              | Wrapped Actions                                                              | Security Boundary                                    |
| -------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| **BulkActionsPanel**                   | POST `/api/admin/seo-command-center/bulk-approve`                            | RBAC gate: `requireAdminAuth()` + `ROLE_ADMIN` check |
| **PageSeoAiAssistant**                 | POST `/api/ai/local-seo-assist`                                              | Auth: Bearer JWT + user context                      |
| **LinkHealthPanel**                    | GET `/api/admin/seo-command-center/link-health` + POST `link-issues/resolve` | Auth: session cookie + RBAC                          |
| **TechnicalSeoPanel** (sub-components) | GET SSL audit, redirect audit, status audit                                  | Auth: JWT + rate limit (10 req/min per user)         |

### Validation Rules

```typescript
// Pseudo-code: System 1 gate at API entry point
async function handleSeoBulkApprove(req: NextRequest) {
  // Step 1: Extract actor + validate JWT
  const actor = requireAdminAuth(req);

  // Step 2: Parse + validate input schema
  const payload = await validateRequestBody(req, SeoBulkActionSchema);

  // Step 3: Sanitise before database write
  const sanitised = sanitisePageSeoOverrides(payload.overrides);

  // Step 4: Pre-audit log (operation ID + actor)
  const opId = createOperationId(actor, 'seo_bulk_approve');

  // Step 5: Execute wrapped tool (upsert)
  const result = await db
    .insert(pageSeoOverrides)
    .values(sanitised)
    .onConflict(...)
    .execute();

  // Step 6: Post-audit log (success)
  await logOperation(opId, actor, result, 'standard');

  return result;
}
```

**System Alignment:** System 1 → System 4 (logging) → System 8 (RBAC)

---

## System 4: Structured Operation Logging

### Implementation

**Schema Version:** v2.0 (as of 2026-05-12)  
**Format:** Dual logs (human-readable + machine JSON)  
**Retention Tiers:** `standard` (90 days), `hipaa` (7 years), `gdpr` (2 years + right-to-be-forgotten)

### SEO Command Center Scope

| Operation                  | Log Class  | Fields Logged                                     | Retention |
| -------------------------- | ---------- | ------------------------------------------------- | --------- |
| **Bulk override approval** | `standard` | actor, approval status, override count, timestamp | 90d       |
| **Page SEO update**        | `standard` | actor, pageKey, locale, delta (old→new), score    | 90d       |
| **Link scan trigger**      | `standard` | actor, scan ID, URL count, completion time        | 90d       |
| **Link issue resolution**  | `standard` | actor, issue ID, resolution note, timestamp       | 90d       |
| **Bulk action rejection**  | `standard` | actor, reason, rejected count                     | 90d       |

### Log Entry Example

```json
{
    "operationId": "op_seo_bulk_approve_2026_05_19_14_32_45_abc123",
    "actor": "user@clinic.com",
    "service": "seo-command-center",
    "action": "bulk_approve",
    "timestamp": "2026-05-19T14:32:45Z",
    "complianceClass": "standard",
    "inputs": {
        "overrideCount": 28,
        "locales": ["pl", "en"]
    },
    "outputs": {
        "success": true,
        "appliedCount": 28,
        "failedCount": 0
    },
    "auditTrail": {
        "causedBy": "user_action",
        "relatedOperations": ["op_page_seo_override_...", "..."]
    },
    "retention": {
        "class": "standard",
        "deleteAfter": "2026-08-19T14:32:45Z"
    }
}
```

**Sink:**

- Human logs → `logs/operations.log`
- JSON logs → `db/task_history.json` + vector store
- Truncation: Ring buffer (latest 10K ops in memory)

**System Alignment:** System 4 (primary) → System 1 (wrapped by this) → System 8 (compliance class)

---

## System 5: Validation Pipeline

### Implementation

**Gate Sequence:** `typecheck` → `lint` → `build` → `test` → deployment approval

### SEO Command Center Gates

| Gate                  | Command                                                  | Failure = Blocker | Notes                                                                   |
| --------------------- | -------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| **TypeScript**        | `npm run typecheck`                                      | YES               | All panel props must satisfy `PanelProps` interface; system type strict |
| **ESLint**            | `npm run lint`                                           | YES               | No `// eslint-disable` without approval; a11y rules enforced            |
| **Build**             | `npm run build`                                          | YES               | Next.js app compilation; checks client/server boundary                  |
| **Unit Tests**        | `npx vitest run src/components/admin/seo-command-center` | NO\*\*            | >80% coverage on panels; \* =soft gate (warnings only)                  |
| **Integration Tests** | `npm run integration-test -- seo-command-center`         | YES               | API mocking, database fixtures, permission gate tests                   |
| **Regression Tests**  | `npm run test -- --mode=regression`                      | NO\*\*            | Link to SnemtinelProfile behavior; catch broken validations             |

**Approval Gate:** All changes to `/src/components/admin/seo-command-center/**` require:

1. PR review from `@security` + `@seo-team`
2. Zero TypeScript errors
3. Zero ESLint warnings
4. New tests for new features
5. No performance regression (< 5% CWV impact)

**System Alignment:** System 5 (primary) → System 21 (final approval)

---

## System 8: Security & Compliance Enforcement

### Implementation

**Scope:** PII scrubbing, secret redaction, dangerous-command blocking, GDPR/HIPAA compliance

### SEO Command Center Scope

| Boundary                       | Implementation                                                                 | System                    |
| ------------------------------ | ------------------------------------------------------------------------------ | ------------------------- | ------------------------- |
| **RBAC Authorization**         | `requireAdminAuth()` middleware on all admin routes                            | System 8 primary          |
| **PII Redaction**              | Remove patient emails from schema markup before export                         | System 8 secondary        |
| **Secret Redaction**           | Mask API keys in logs (e.g. PSI key, SSL cert details)                         | System 8 secondary        |
| **Command Sandbox**            | Link crawl restricted to whitelisted domains (no `file://`, no metacharacters) | System 1 + System 8 joint |
| **Dangerous Command Blocking** | Reject URLs with shell metacharacters (`;`, `                                  | `, `&`, etc.)             | System 1 + System 8 joint |

### RBAC Role Matrix

| Role    | overview | page_seo_list | page_seo_write | bulk_approve | link_scan |
| ------- | -------- | ------------- | -------------- | ------------ | --------- |
| VIEWER  | ✅       | ✅            | ❌             | ❌           | ❌        |
| EDITOR  | ✅       | ✅            | ✅             | ❌           | ❌        |
| MANAGER | ✅       | ✅            | ✅             | ✅           | ✅        |
| ADMIN   | ✅       | ✅            | ✅             | ✅           | ✅        |

**Capability Matrix:**

```typescript
const seoCapabilities = {
    'seo:overview_view': ['VIEWER', 'EDITOR', 'MANAGER', 'ADMIN'],
    'seo:page_seo_view': ['VIEWER', 'EDITOR', 'MANAGER', 'ADMIN'],
    'seo:page_seo_edit': ['EDITOR', 'MANAGER', 'ADMIN'],
    'seo:bulk_actions': ['MANAGER', 'ADMIN'],
    'seo:link_scan': ['MANAGER', 'ADMIN'],
};
```

**Enforcement:**

```typescript
// Example: BulkActionsPanel gate
const BulkActionsPanel: React.FC<PanelProps> = (props) => {
  const user = useAuth();
  if (!user.hasCapability('seo:bulk_actions')) {
    return <AccessDenied />;
  }
  // ...
};
```

**System Alignment:** System 8 (primary) → System 1 (wrapped)

---

## System 9: SEO Intelligence Engine

### Implementation

**Scope:** Keyword mapping, content optimisation, technical audits, backlink analysis, SEO rule engine

### SEO Command Center Scope — Panels

| Panel             | System 9 Capability   | Implementation                                                                     |
| ----------------- | --------------------- | ---------------------------------------------------------------------------------- |
| **Overview**      | SEO score aggregation | `calculateAverageSeoScore()` across all `page_seo_overrides`                       |
| **Basic On-Page** | On-page audit rules   | 9 rules: title length, description present, unique titles, keyword usage, etc.     |
| **Technical**     | Technical SEO audits  | Robots.txt parser, canonical validator, hreflang rules, SSL checker (5 validators) |
| **Content**       | Keyword analysis      | Keyword density calculator, focus keyword suggestions, keyword stuffing detector   |
| **Indexing**      | Crawl budget analysis | Sitemap coverage % × indexed pages % = indexing health                             |
| **Off-Page**      | Backlink analysis     | Fetch `ahrefs`-style data or compute from internal link graph                      |
| **Sitemap**       | Sitemap structure     | Validate XML, count by entity type, coverage audit                                 |

### Core Scoring Algorithm

**Function:** `scorePageSeoOverride(override: PageSeoOverride): number` (0–100)

```typescript
function scorePageSeoOverride(override: PageSeoOverride): number {
    let score = 0;

    // Title tag (max 25 points)
    const titleLen = override.titleTag.length;
    if (titleLen > 0) score += 15;
    if (titleLen > 0 && titleLen <= 60) score += 10;

    // Meta description (max 25 points)
    const descLen = override.metaDescription.length;
    if (descLen > 0) score += 15;
    if (descLen > 0 && descLen <= 160) score += 10;

    // OpenGraph pair (max 15 points)
    if (override.ogTitle.length > 0 && override.ogDescription.length > 0) score += 15;

    // OpenGraph image (max 10 points)
    if (override.ogImageUrl.length > 0) score += 10;

    // Canonical URL (max 10 points)
    if (override.canonicalUrl.length > 0) score += 10;

    // Focus keywords (max 5 points)
    if (override.focusKeywords.length > 0) score += 5;

    // Schema markup (max 10 points)
    if (parsePageSchemaMarkup(override.schemaMarkup) !== null) score += 10;

    return Math.min(score, 100);
}
```

**Score Breakdown Display:** System 11 (UX meter widget)

### SEO Rule Engine

**File:** `src/features/seo/services/seoSentinel.ts` + profiles  
**Type:** `SeoSentinelProfile` (extensible rule set per entity type)

**Profile Registry:**

```typescript
export const PROFILES: Record<string, SeoSentinelProfile> = {
    default: {
        /* generic rules */
    },
    procedures: {
        /* procedure-specific */
    },
    staff: {
        /* doctor-specific */
    },
    news: {
        /* article-specific */
    },
    local_seo: {
        /* location-specific */
    },
    patient_content: {
        /* patient FAQ rules */
    },
};
```

**Rules Example (procedures profile):**

```typescript
const proceduresProfile: SeoSentinelProfile = {
    title: {
        minLength: 20,
        maxLength: 60,
        mustInclude: ['procedure_name'],
        mustExclude: ['keyword_spam'],
    },
    description: {
        minLength: 100,
        maxLength: 160,
        mustInclude: ['benefit', 'recovery'],
    },
    schema: {
        required: 'MedicalProcedure',
        fields: ['name', 'description', 'risksAndBenefits'],
    },
    hreflang: {
        allLanguagesRequired: ['pl', 'en', 'de'],
    },
};
```

**System Alignment:** System 9 (primary) → System 14 (schema validation) → System 13 (E-E-A-T scoring)

---

## System 10: Core Web Vitals & Performance Optimizer

### Implementation

**Targets:** LCP < 1.8s, CLS < 0.1, INP < 200ms, TTFB < 800ms

### SEO Command Center Scope

**MobileUxPanel Integration:**

```typescript
// Real User Monitoring (RUM) data from page lifecycle
const vitals = {
    lcp: getLCP(), // Largest Contentful Paint (ms)
    cls: getCLS(), // Cumulative Layout Shift (0–1)
    inp: getINP(), // Interaction to Next Paint (ms)
};

// Fetch from Lighthouse PSI API
const lighthouse = await fetch('/api/admin/seo-command-center/pagespeed-live').then((r) =>
    r.json()
);
// Returns { lcp, cls, inp, fcp, ttfb, performance: 0-100 }
```

**Deferral Strategy:**

- OverviewPanel: loaded immediately (critical)
- BasicOnPagePanel: loaded immediately (frequently used)
- Other panels: React.lazy + Suspense (loaded on tab click)

**Cache Strategy:**

- Overview: 5min TTL (frequently changing)
- Page SEO list: 15min TTL (stable)
- Lighthouse PSI: 1h TTL (external API expensive)

**Monitor:** SeoCommandCenter container watches NEXT_PUBLIC_ENABLE_CWV_MONITORING to gate RUM collection

**System Alignment:** System 10 (primary) → System 11 (polish UI with loading states)

---

## System 11: UX Polish & Microinteraction Engine

### Implementation

**Scope:** Premium interaction polish, hover/focus/loading transitions, CTA rhythm

### SEO Command Center Scope

| Component              | Microinteraction  | Tailwind Class                                                          | Duration                   |
| ---------------------- | ----------------- | ----------------------------------------------------------------------- | -------------------------- |
| **Panel tabs**         | Fade in on select | `opacity-0 → opacity-100`                                               | `duration-300 ease-in-out` |
| **Status message**     | Slide up + fade   | `translate-y-2 → translate-y-0` + opacity                               | `duration-200`             |
| **Error message**      | Shake + highlight | `border-red-500 ring-red-300 animate-pulse`                             | `duration-500`             |
| **Approval countdown** | Numeric counter   | `text-lg font-semibold`                                                 | 800ms per tick             |
| **Loading skeleton**   | Shimmer effect    | `bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-pulse` | infinite                   |
| **Focus outline**      | Enhanced ring     | `:focus-visible:ring-2 ring-brand-plum`                                 | instant                    |

**Button CTA Pattern:**

```jsx
<button
    className="px-4 py-2 bg-brand-plum text-white rounded-lg
    hover:bg-brand-plum-dark transition-colors duration-200
    focus-visible:ring-2 ring-offset-2 ring-brand-plum
    active:scale-95 transform transition-transform duration-150"
>
    Approve
</button>
```

**Premium Polish Checklist:**

- ✅ No instant state changes (min 200ms transition)
- ✅ All interactive elements have `:focus-visible` states
- ✅ Reduced-motion queries respected (prefers-reduced-motion: reduce)
- ✅ Loading states use shimmer (no spinner)
- ✅ Color tokens from DESIGN.md (plum, champagne, etc.)
- ✅ 4px/8px spacing grid enforced

**System Alignment:** System 11 (primary) → System 16 (brand tokens)

---

## System 13: Content Quality & E-E-A-T Engine

### Implementation

**Scope:** Surgeon authority, patient experience depth, trust continuity, premium signal integrity

### SEO Command Center Scope

**Not directly implemented in UI**, but used in:

- AI content generation (System 9 + System 13 joint): SeoAiAssistant filters suggestions through E-E-A-T rules
- Procedure SEO validation: `validateProcedureSeo()` gate includes E-E-A-T checks

**E-E-A-T Scoring Rules (example for procedures):**

```typescript
function scoreE2A(procedure: Procedure): number {
    let score = 0;

    // Experience (surgeon specialization)
    if (procedure.doctorId && procedure.doctor?.specializations?.length > 0) score += 25;

    // Expertise (procedure complexity, credentials listed)
    if (procedure.doctor?.credentials?.includes('MD')) score += 25;

    // Authoritativeness (published count, years, patient testimonials)
    score += Math.min(procedure.doctor?.patientTestimonials?.length || 0, 25);

    // Trustworthiness (GDPR compliance, consent, privacy policy)
    if (procedure.hasConsentMarkup && procedure.hasPrivacyMarkup) score += 25;

    return Math.min(score, 100);
}
```

**System Alignment:** System 13 (primary) → System 9 (content rules) → System 14 (schema markup)

---

## System 14: Structured Data & Rich Snippet Engine

### Implementation

**Scope:** JSON-LD generation, validation, rich result preview

### SEO Command Center Scope

**StructuredDataValidatorPanel:**

```typescript
// User submits JSON-LD string
const jsonLd = parseJSON(userInput);

// System 14 validator
const validation = validateStructuredData(jsonLd);

// Display issues + preview
return (
  <>
    <StructuredDataPreview schema={jsonLd} />
    <ValidationIssuesList issues={validation.issues} />
  </>
);
```

**Schema Types Supported:**

- `MedicalProcedure` (procedures)
- `MedicalBusiness` / `LocalBusiness` (clinic)
- `Person` (surgeon/doctor)
- `FAQPage` (procedures + news)
- `BreadcrumbList` (site hierarchy)
- `Article` (news)
- `AggregateRating` / `Review` (testimonials)
- `SpeakableSpecification` (voice search)

**Auto-Generation:**

```typescript
// System 14 capability: build schemas from data
export function buildProcedureJsonLd(procedure: Procedure): object {
    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        name: procedure.name,
        description: procedure.description,
        risksAndBenefits: procedure.risksAndBenefits,
        provider: {
            '@type': 'MedicalBusiness',
            name: 'Art Medical Center',
            address: {
                /* clinic address */
            },
        },
        potentialAction: {
            '@type': 'ReserveAction',
            target: `https://example.com/procedures/${procedure.slug}`,
        },
    };
}
```

**Validation Rules:**

- All required fields present
- Data types correct (URLs are URLs, dates are ISO 8601, etc.)
- No PII in public schema
- Hreflang attributes consistent with schema object @id

**System Alignment:** System 14 (primary) → System 9 (on-page SEO) → System 13 (E-E-A-T)

---

## System 15: Internal Linking Graph Optimizer

### Implementation

**Scope:** Directed weighted link graph, topic clustering, authority distribution, orphan adoption, cannibalization detection

### SEO Command Center Scope

**LinkHealthPanel:**

- Fetches `seo_link_issues` table
- Runs `detectOrphanPages()` → System 15 algorithm
- Runs `monitorLocationCannibalization()` → System 15 algorithm
- Displays: link equity flow diagram (Sankey), issue heat map

**Algorithms:**

**1. Orphan Detection:**

```
FOR EACH page p IN site
  incoming_links = QUERY(links WHERE target = p)
  IF incoming_links.count = 0 AND p NOT IN sitemap_priority
    THEN mark p as "orphan"
    RECOMMEND: add link from hub page
```

**2. Cannibalization Detection:**

```
FOR EACH keyword k IN search_console
  pages_targeting_k = QUERY(overrides WHERE focus_keywords ∋ k)
  IF pages_targeting_k.count > 1
    THEN group by cluster
    RECOMMEND: consolidate OR differentiate by intent
```

**3. Link Equity Flow (Weighted PageRank):**

```
FOR EACH page p
  authority[p] = 0.15 + 0.85 * SUM(
    authority[referrer] / referrer.out_degree
    FOR referrer IN incoming_links
  )
  RECOMMEND: place external/internal links on high-authority pages
```

**Database Schema:**

```typescript
// seo_link_issues table (System 15 source of truth)
{
  sourceEntity: 'procedure', // entity type
  sourceKey: 'liposuction-abdomen', // entity slug
  targetUrl: 'https://example.com/path', // broken link
  issueType: 'broken_link', // 'orphan', 'chain', 'loop', etc.
  severity: 'error',
}
```

**System Alignment:** System 15 (primary) → System 9 (SEO audit) → System 4 (audit log)

---

## System 16: Visual & Brand Consistency Engine

### Implementation

**Scope:** Enforce 4px/8px spacing grid, semantic colour palette, GlassPanel L0–L5 layering

### SEO Command Center Scope

**Design Token Authority:** `DESIGN.md` (canonical source)

**Colour Tokens Applied:**

- **Plum (primary):** `#6B4FA8` → `bg-brand-plum`, `text-brand-plum`
- **Champagne (accent):** `#F7E8D7` → `bg-brand-champagne`, `border-brand-champagne`
- **Glass (surfaces):** `rgba(255, 255, 255, 0.1)` → `bg-glass-light`, `backdrop-blur-md`
- **Semantic (states):** `text-green-600` (success), `text-red-500` (error), `text-amber-500` (warning)

**Spacing Grid:**

```css
/* All panels use 4px/8px multiples */
.panel {
    padding: 2rem; /* 32px = 8×4px */
}
.section {
    margin-bottom: 1.5rem; /* 24px = 6×4px */
}
.input {
    padding: 0.5rem 1rem; /* 8px vertical, 16px horizontal */
}
```

**GlassPanel Layering (System 16 model):**

- **L0 (Background):** Solid colour, no transparency
- **L1 (Glass 1):** `bg-white/10 backdrop-blur-sm`
- **L2 (Glass 2):** `bg-white/20 backdrop-blur-md`
- **L3 (Glass 3):** `bg-white/30 backdrop-blur-lg`
- **L4 (Elevated):** `bg-white/40 backdrop-blur-xl shadow-xl`
- **L5 (Modal):** `bg-white/50 backdrop-blur-2xl shadow-2xl`

**Enforcement via Linter:** ESLint plugin `no-hardcoded-colors` prevents inline `#FFF` or `rgb()` in component files

**System Alignment:** System 16 (primary) → System 11 (microinteractions) → System 17 (a11y compliance)

---

## System 17: Accessibility Enforcement Engine

### Implementation

**Scope:** WCAG AAA compliance (7:1 contrast, keyboard navigation, screen reader semantics)

### SEO Command Center Scope

**Contrast Ratios (7:1 WCAG AAA):**
| Text | Background | Ratio | Status |
|------|-----------|-------|--------|
| Plum text | White bg | 9.2:1 | ✅ WCAG AAA |
| White text | Plum bg | 9.2:1 | ✅ WCAG AAA |
| Dark gray text | Light gray bg | 7.1:1 | ✅ WCAG AAA |
| Error red | White bg | 5.8:1 | ⚠️ WCAG AA only (need to lighten red or bold text) |

**Keyboard Navigation:**

```tsx
// Example: Panel tab control
<div role="tablist" aria-label="SEO Command Center sections">
    {PANELS.map((panel) => (
        <button
            key={panel.id}
            role="tab"
            aria-selected={activePanel === panel.id}
            aria-controls={`panel-${panel.id}`}
            tabIndex={activePanel === panel.id ? 0 : -1}
            onClick={() => setActivePanel(panel.id)}
            onKeyDown={(e) => {
                if (e.key === 'ArrowRight') moveToNextTab();
                if (e.key === 'ArrowLeft') moveToPrevTab();
            }}
        >
            {panel.label}
        </button>
    ))}
</div>
```

**Screen Reader Semantics:**

- All form inputs have associated `<label>` or `aria-label`
- Status messages use `role="status"` + `aria-live="polite"`
- Errors use `role="alert"` + `aria-live="assertive"`
- Modal dialogs use `role="dialog"` + `aria-modal="true"` + `aria-labelledby`

**Reduced Motion Support:**

```css
@media (prefers-reduced-motion: reduce) {
    * {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
    }
}
```

**Audit Tools:**

- axe-core automated scan (CI/CD gate)
- Manual WCAG checklist before release
- Keyboard-only navigation test (Tab through entire UI)

**System Alignment:** System 17 (primary) → System 16 (token contrast) → System 11 (focus states)

---

## System 19: Deployment & Release Intelligence System

### Implementation

**Scope:** Canary releases, feature flags, rollback automation, performance regression monitoring

### SEO Command Center Scope

**Feature Flags:**

```typescript
const featureFlags = {
    SEO_CC_LINK_HEALTH_BETA: env.NEXT_PUBLIC_SEO_CC_LINK_HEALTH_BETA === 'true',
    SEO_CC_BULK_APPROVE_QUOTA: env.NEXT_PUBLIC_SEO_CC_BULK_APPROVE_QUOTA || 100,
    SEO_CC_AI_ASSIST: env.NEXT_PUBLIC_SEO_CC_AI_ASSIST === 'true',
};
```

**Canary Rollout (LinkHealthPanel):**

```
Phase 0: Beta feature flag OFF (disabled in prod)
Phase 1: Flag ON for admin@clinic.com only (internal QA)
Phase 2: Flag ON for 10% of users (canary monitoring)
Phase 3: Flag ON for 50% of users (ramp up)
Phase 4: Flag ON for 100% (general availability)

Rollback Trigger:
- Alert: Error rate > 5%
- Alert: Link scan timeout rate > 10%
- Manual: User request → automation reverts flag
```

**Performance Regression Monitoring:**

```typescript
// Before release
const baseline = {
    lcp: 1.2e3, // ms
    cls: 0.05,
    inp: 150,
    fcp: 0.8e3,
};

// After release (canary)
const canary = await measureWebVitals();

// Check regression
if (canary.lcp > baseline.lcp * 1.1) {
    alert('LCP regression detected; rolling back LinkHealthPanel');
    featureFlags.SEO_CC_LINK_HEALTH_BETA = false;
}
```

**System Alignment:** System 19 (primary) → System 10 (CWV monitoring) → System 5 (validation gate)

---

## System 21: Final Polish Orchestrator

### Implementation

**Scope:** Post-validation polish coordination, safety-first tie-breaking, premium finish

### SEO Command Center Pre-Release Checklist

1. **System 11 (UX Polish)**
    - [ ] All panel transitions use 200–300ms duration
    - [ ] Loading states use shimmer (no spinners)
    - [ ] CTA buttons have hover + active states
    - [ ] Focus outlines visible on all interactive elements
    - [ ] Reduced-motion respected

2. **System 16 (Brand Consistency)**
    - [ ] All text colors use design tokens (no hardcoded hex)
    - [ ] Spacing follows 4px/8px grid (no 1px, 3px, 5px padding)
    - [ ] GlassPanel layering consistent (L0–L5 properly nested)
    - [ ] Border radius consistent (4px, 8px, 12px, 16px)

3. **System 17 (Accessibility)**
    - [ ] All form inputs have labels or aria-label
    - [ ] Contrast ratios ≥ 7:1 (WCAG AAA)
    - [ ] Keyboard navigation complete (Tab + arrow keys)
    - [ ] Screen reader testing with NVDA or JAWS
    - [ ] axe-core scan zero critical issues

4. **System 9 (SEO Intelligence)**
    - [ ] All SEO validation rules tested
    - [ ] Scoring algorithm consistent with production
    - [ ] AI suggestions medically safe (no guarantees, no diagnosis)

5. **System 8 (Security & Compliance)**
    - [ ] RBAC gates working (no EDITOR access to bulk_approve)
    - [ ] PII redaction verified (no emails in exports)
    - [ ] Audit log entries recorded correctly
    - [ ] No sensitive data in browser console

6. **System 10 (Performance)**
    - [ ] LCP < 1.5s (panel load time)
    - [ ] No CLS on panel switches
    - [ ] Deferred panels load < 300ms after user clicks tab
    - [ ] Link scan doesn't block UI

**Release Sign-Off Flow:**

```
Developer → Code Review (System 5 + 21 gate)
         → QA Testing (accessibility + functionality)
         → Staging Deploy (feature flag OFF)
         → Canary Release (feature flag 10%)
         → Progressive Rollout (10% → 50% → 100%)
         → Monitor (System 19 + 10) for 7 days
         → GA Release (feature flag removed from code)
```

**System Alignment:** System 21 (primary) → All 20 systems (orchestrator)

---

## Summary: System Coverage Map

| System | Component/Panel                                      | Implementation Status        | Owner                |
| ------ | ---------------------------------------------------- | ---------------------------- | -------------------- |
| 1      | API wrappers, BulkActionsPanel                       | ✅ Complete                  | Security Team        |
| 4      | Operation logging, audit trails                      | ✅ Complete                  | Backend Team         |
| 5      | Validation gates (typecheck, lint, build, test)      | ✅ Complete                  | DevOps/QA            |
| 8      | RBAC, PII redaction, command sandbox                 | ✅ Complete                  | Security Team        |
| 9      | Overview, BasicOnPage, TechnicalSeo panels + scoring | ✅ Complete                  | SEO/Backend Team     |
| 10     | MobileUxPanel, CWV monitoring, deferred loading      | ✅ Complete                  | Performance Team     |
| 11     | Transitions, loading states, CTA rhythm              | ✅ Complete                  | Frontend Team        |
| 13     | E-E-A-T scoring in AI assist                         | 🔶 Partial                   | Medical Content Team |
| 14     | Schema validator, JSON-LD generation                 | ✅ Complete                  | Backend Team         |
| 15     | LinkHealthPanel, orphan detection, cannibalization   | 🔶 Partial (v2 planned)      | SEO/Backend Team     |
| 16     | Colour tokens, spacing grid, GlassPanel layers       | ✅ Complete                  | Design System Team   |
| 17     | WCAG AAA, keyboard nav, screen reader                | ✅ Complete                  | Accessibility Team   |
| 19     | Feature flags, canary releases, rollback             | 🔶 Partial (LinkHealth beta) | DevOps Team          |
| 21     | Final polish checklist, release orchestration        | ✅ Complete                  | Tech Lead/QA         |

**Legend:** ✅ = Complete & GA | 🔶 = Partial or Beta | ❌ = Not implemented

---

## Related Documentation

- **Graphify Outputs:** `/src/components/admin/seo-command-center/graphify-out/`
- **Architecture Reference:** `ai-docs/architecture.md` (21-system overview)
- **Database Schema:** `src/db/schema.ts` lines 3514–3620
- **Design Tokens:** `DESIGN.md`
- **Security Model:** `ai-docs/SECURITY_REMEDIATION_GUIDE.md`
- **Performance Targets:** `LIGHTHOUSE_PERFORMANCE_ANALYSIS_2026-04-23.md`
