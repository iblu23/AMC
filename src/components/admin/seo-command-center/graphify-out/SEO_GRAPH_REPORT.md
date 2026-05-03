# AMC SEO Knowledge Graph Report

## Overview

**Nodes:** 47 | **Edges:** 46 | **Hyperedges:** 5

---

## God Nodes (Central Concepts)

1. **SeoSentinelInput** - Primary input interface for all SEO validation
2. **SEOConfig** - Central configuration container for site-wide SEO
3. **buildSeoSentinelReport()** - Core validation orchestration function
4. **validateProcedureSeo()** - Procedure-specific SEO validation
5. **generateQAReport()** - Quality assurance report generation

---

## Communities

### Community 0: SEO Profiles & Weights (Pink)
- `SeoSentinelProfile` type definition
- 6 profile instances: default, procedures, staff, news, local-seo, patient-content
- Weights: metaTitle (20), metaDescription (20), schema (30), h1 (15), slug (15)
- Thresholds: green (82), yellow (55), publish (74)

### Community 1: SEO Config Data (Blue)
- `SEOConfig` interface with clinic info, doctors, procedures
- `LOCALE_MAP` - pl, en, de locale definitions
- `LOCALE_SITE_URLS` - per-locale TLD mapping
- `DOCTORS` - 11 doctor profiles
- `PROCEDURES` - 25+ procedure definitions

### Community 2: Sentinel Validation (Green)
- `buildSeoSentinelReport()` - main orchestrator
- `validateSchema()` - JSON-LD schema validation
- `validateHreflang()` - hreflang tag validation
- `validateSchemaIdentityGeo()` - geo-linked identity validation
- Profile-aware scoring with weighted checks

### Community 3: Quality Assurance (Yellow)
- `detectDuplicateContent()` - SimHash-based duplicate detection
- `ensureCanonicalTags()` - canonical URL management
- `scoreContentQuality()` - content scoring with readability
- `generateQAReport()` - comprehensive QA reporting
- `monitorLocationCannibalization()` - cannibalization detection

### Community 4: Procedure Validation (Purple)
- `validateProcedureSeo()` - procedure-specific validation
- `PROCEDURE_SEO_RULES` - slug (3-60 chars), metaTitle (50-60), metaDescription (150-160)
- `ValidationIssue` - categorized issues (critical, warning, info)
- `buildSlugAlternatives()` - slug generation helpers

---

## Surprising Connections

1. **SEO Config → Quality Assurance**: LOCALE_SITE_URLS is referenced by `ensureCanonicalTags()` for canonical URL generation - this connects site structure to duplicate detection.

2. **Procedure Validation → Sentinel**: `validateProcedureSeo()` integrates with `buildSeoSentinelReport()` - procedure-specific rules feed into general validation pipeline.

3. **Schema Validation → Content Quality**: `scoreContentQuality()` uses `validateSchemaIdentityGeo()` for schema validation as part of quality scoring.

4. **Profile Selection**: All 6 profiles can be selected via `SeoSentinelInput.profile` - this allows content-type-specific validation rules.

---

## Key Relationships

| Source | Target | Relationship |
|--------|--------|--------------|
| procedures_profile | metaTitle_weight | has_weight (20) |
| procedures_profile | schema_weight | has_weight (30 - highest) |
| procedures_profile | green_threshold | has_threshold (82) |
| validateProcedureSeo | PROCEDURE_SEO_RULES | uses |
| buildSeoSentinelReport | LOCALE_SITE_URLS | references |
| SEOConfig | DOCTORS | contains (11 doctors) |
| SEOConfig | PROCEDURES | contains (25+ procedures) |

---

## SEO Validation Flow

```
User Input (SeoSentinelInput)
    │
    ▼
Select Profile (procedures/staff/news/local-seo/patient-content)
    │
    ▼
buildSeoSentinelReport()
    │
    ├──► validateSchema() → validateSchemaIdentityGeo()
    ├──► validateHreflang()
    └──► Calculate Weighted Score
    │
    ▼
SeoSentinelReport { score, level, canPublish }
```

---

## Quality Assurance Pipeline

```
detectDuplicateContent() ──► SimHash algorithm
         │
         ▼
ensureCanonicalTags() ──► Canonical URL generation
         │
         ▼
scoreContentQuality() ──► Readability + factors
         │
         ▼
generateQAReport() ──► Complete QA summary
```

---

## Files Analyzed

- `src/config/seoSentinelProfiles.ts` - 6 profiles with weights/thresholds
- `src/features/seo/services/seoConfig.ts` - Site config, doctors, procedures
- `src/features/seo/services/seoSentinel.ts` - Validation logic
- `src/features/seo/services/seoQuality.ts` - Quality assurance
- `src/features/procedures/validation/seoValidation.ts` - Procedure validation