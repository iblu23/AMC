# AMC Deep SEO Knowledge Graph Report

## Overview

**Nodes:** 98 | **Edges:** 74 | **Hyperedges:** 10

---

## God Nodes (Most Connected Concepts)

1. **buildSeoSentinelReport()** - Central orchestrator for all SEO validation (12+ connections)
2. **createSeoModule()** - Admin API entry point for all SEO operations
3. **validateProcedureSeo()** - Procedure-specific validation entry point
4. **calculateSeoScore()** - News content scoring entry point
5. **generateQAReport()** - Quality assurance aggregation point
6. **buildLocalSeoHreflangSnippet()** - Local SEO hreflang generation

---

## Communities

### Community 0: SEO Profiles (Pink)
- 6 profiles: default, procedures, staff, news, local-seo, patient-content
- Profile-specific weights: procedures (schema 30, metaTitle 20), staff (schema 38)
- Thresholds: green 80-82, yellow 50-55, publish 70-80

### Community 1: Config Data (Blue)
- SEOConfig with clinic address, doctors (11), procedures (25+)
- LOCALE_MAP (pl/en/de), LOCALE_SITE_URLS (TLD mapping)
- ROUTE_LABELS for breadcrumbs
- buildCanonicalUrl, getSiteUrlForLocale

### Community 2: Sentinel Validation (Green)
- buildSeoSentinelReport() - main orchestrator
- validateSchema() → validateSchemaIdentityGeo()
- validateHreflang()
- buildGeneratedSchemaSnippet, buildGeneratedHreflangSnippet

### Community 3: Quality Assurance (Yellow)
- detectDuplicateContent() - SimHash algorithm
- ensureCanonicalTags() - canonical URL generation
- scoreContentQuality() - readability + factors
- generateQAReport() - aggregation

### Community 4: Procedure Validation (Purple)
- validateProcedureSeo() with PROCEDURE_SEO_RULES
- ValidationIssue (critical, warning, info)
- analyzeSeo, detectKeywordStuffing

### Community 5: News SEO Tools (Red)
- calculateSeoScore() - comprehensive scoring
- stripHtml, countWords, calculateFleschKincaid
- calculateKeywordDensity, suggestKeywordVariations
- buildKeywordAutofill, improveReadabilityHtml

### Community 6: Admin API (Cyan)
- createSeoModule() - main export
- Bulk operations: SeoBulkAction, BulkApprovalRow
- Link health: LinkIssueRow, LinkScanResult, WeeklyDigestResponse
- Sitemap: SitemapSummaryResponse, SitemapValidateResponse

### Community 7: Database Tables (Orange)
- page_seo_overrides
- seo_link_issues
- seo_digest_log
- procedure_seo_metadata
- content_locations (with SEO columns)
- staff_seo_metadata
- news_seo_columns

### Community 8: Procedure SEO Lib (Magenta)
- generateSeoSlug(), generateCanonicalUrl()
- analyzeSeo() - returns SeoAnalysis
- buildProcedureJsonLd(), buildProcedureBreadcrumbJsonLd()
- autoGenerateSeoFields()

### Community 9: Local SEO Adapter (Lime)
- getSchemaTypesForEntity() - returns schema types for entity
- validateLocalSeoSchema() - wraps validateSchemaIdentityGeo
- buildLocalSeoHreflangSnippet() - uses local-seo profile

---

## Key Cross-Community Connections

| From | To | Type |
|------|-----|------|
| validateProcedureSeo | buildSeoSentinelReport | Integration |
| calculateSeoScore | calculateReadabilityScore | Algorithm similarity |
| buildLocalSeoHreflangSnippet | buildGeneratedHreflangSnippet | Shared logic |
| analyzeSeo | calculateKeywordDensity | Keyword handling |
| buildKeywordAutofill | autoGenerateSeoFields | Auto-generation |

---

## Validation Pipelines

### Sentinel Pipeline (3 checks)
```
SeoSentinelInput → buildSeoSentinelReport
                              ↓
          ┌───────────────────┼───────────────────┐
          ↓                   ↓                   ↓
    validateSchema     validateHreflang    Score Calculation
          ↓                   ↓
    validateSchemaIdentityGeo
          ↓
    SeoSentinelReport { score, level, canPublish }
```

### Procedure Validation Pipeline
```
Procedure Input → validateProcedureSeo
                              ↓
    ┌──────────┬──────────┬───┴────┬──────────┐
    ↓          ↓          ↓        ↓         ↓
  Slug    MetaTitle    Content   FAQ    Readability
  Rules   Rules       Length   Module   Score
              ↓
        analyzeSeo()
              ↓
        detectKeywordStuffing()
              ↓
    ProcedureSeoValidationReport
```

### News SEO Scoring Pipeline
```
NewsPostFormValues → calculateSeoScore
                              ↓
    ┌────┬────┬─────┬─────┬────┬────┬─────┬────┐
    ↓    ↓    ↓     ↓     ↓    ↓    ↓     ↓
  Title Desc Keyword Content Slug Image OG Readability
              ↓     ↓
        calculateKeywordDensity
              ↓
        calculateFleschKincaid
              ↓
    SeoScore { overall, breakdown }
```

---

## Database Schema Flow

```
page_seo_overrides ──► SeoCommandCenterOverview
seo_link_issues ──► LinkHealthResponse ──► LinkScanResult
seo_digest_log ──► WeeklyDigestResponse
procedure_seo_metadata ──► buildProcedureJsonLd
content_locations ──► detectDuplicateContent, scoreContentQuality
staff_seo_metadata ──► getSchemaTypesForEntity (Person)
news_seo_columns ──► calculateSeoScore
```

---

## 10 Logical Hyperedges

1. **SEO Sentinel Profiles** - 8 nodes (all profile types + resolver)
2. **SEO Configuration Data** - 10 nodes (site config, doctors, procedures, locales)
3. **Sentinel Validation Pipeline** - 8 nodes (main validation flow)
4. **Quality Assurance Pipeline** - 9 nodes (duplicate detection, canonical, QA)
5. **Procedure SEO Validation** - 8 nodes (procedure-specific validation)
6. **News SEO Utilities** - 12 nodes (complete news SEO toolkit)
7. **Admin SEO API Module** - 16 nodes (full admin API)
8. **Database SEO Tables** - 7 nodes (all DB tables with SEO)
9. **Procedure SEO Library** - 9 nodes (procedureSeo.ts exports)
10. **Local SEO Scoring Adapter** - 5 nodes (local-seo integration)

---

## Files Analyzed (25 files)

| File | Purpose |
|------|---------|
| src/config/seoSentinelProfiles.ts | Profile definitions, weights, thresholds |
| src/features/seo/services/seoConfig.ts | Site config, doctors, procedures |
| src/features/seo/services/seoSentinel.ts | Validation logic, schema/hreflang |
| src/features/seo/services/seoQuality.ts | QA, duplicate detection |
| src/features/procedures/validation/seoValidation.ts | Procedure-specific validation |
| src/features/news/seo-utils.ts | News content scoring |
| src/components/admin/local-seo/seoScoringAdapter.ts | Local SEO adapter |
| src/services/adminApi/modules/seo.ts | Admin API module (1337 lines) |
| src/lib/procedureSeo.ts | Procedure SEO library exports |
| src/db/schema.ts | Database schema (multiple SEO tables) |

---

## Surprising Discoveries

1. **Algorithm Reuse**: `calculateFleschKincaid` (news) and `calculateReadabilityScore` (QA) use identical Flesch-Kincaid formula - potential for shared utility

2. **Auto-Generation Symmetry**: `buildKeywordAutofill` (news) and `autoGenerateSeoFields` (procedures) both generate SEO metadata from keywords - could be consolidated

3. **Local SEO Profile Usage**: `buildLocalSeoHreflangSnippet` explicitly selects `local_seo_profile` and calls `buildSeoSentinelReport` - profile selection is explicit in adapter

4. **DB Table Integration**: QA services (`detectDuplicateContent`, `scoreContentQuality`) directly query `content_locations` table - tight DB coupling

5. **Schema Type Mapping**: `getSchemaTypesForEntity` maps "procedure"→"MedicalProcedure", "staff"→"Person", "news"→"NewsArticle" - entity-type to schema-type mapping is centralized