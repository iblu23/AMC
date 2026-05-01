# Graph Report - /home/iblu/AMC  (2026-05-02)

## Corpus Check
- 18 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 55 nodes · 48 edges · 4 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Page SEO Overrides|Page SEO Overrides]]
- [[_COMMUNITY_Deferred Home Sections|Deferred Home Sections]]
- [[_COMMUNITY_Home Marketing Below Hero|Home Marketing Below Hero]]
- [[_COMMUNITY_JSON-LD|JSON-LD]]

## God Nodes (most connected - your core abstractions)
1. `normalizePageSeoOverride()` - 5 edges
2. `resolveBaseUrl()` - 3 edges
3. `getInitialNews()` - 3 edges
4. `getInitialTestimonials()` - 3 edges
5. `activate()` - 2 edges
6. `cleanup()` - 2 edges
7. `NewsSection()` - 2 edges
8. `TestimonialsSection()` - 2 edges
9. `serializeJsonLd()` - 2 edges
10. `buildJsonLdScriptTag()` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 0 - "Page SEO Overrides"
Cohesion: 0.24
Nodes (7): coerceBoolean(), coerceRawJsonString(), coerceString(), createEmptyPageSeoOverride(), normalizePageSeoOverride(), parsePageSchemaMarkup(), scorePageSeoOverride()

### Community 1 - "Deferred Home Sections"
Cohesion: 0.39
Nodes (5): getInitialNews(), getInitialTestimonials(), NewsSection(), resolveBaseUrl(), TestimonialsSection()

### Community 4 - "Home Marketing Below Hero"
Cohesion: 1.0
Nodes (2): activate(), cleanup()

### Community 5 - "JSON-LD"
Cohesion: 1.0
Nodes (2): buildJsonLdScriptTag(), serializeJsonLd()

## Knowledge Gaps
- **Thin community `Home Marketing Below Hero`** (3 nodes): `activate()`, `cleanup()`, `HomeMarketingBelowHero.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `JSON-LD`** (3 nodes): `jsonLd.ts`, `buildJsonLdScriptTag()`, `serializeJsonLd()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._