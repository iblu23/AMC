# Graph Report - .  (2026-05-02)

## Corpus Check
- 1 files · ~500 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 20 nodes · 22 edges · 3 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Schema.org JSON-LD|Schema.org JSON-LD]]
- [[_COMMUNITY_Dynamic Imports|Dynamic Imports]]
- [[_COMMUNITY_SEO Metadata|SEO Metadata]]

## God Nodes (most connected - your core abstractions)
1. `Schema.org JSON-LD Array` - 8 edges
2. `HomePage default export` - 6 edges
3. `generateMetadata() exported` - 4 edges
4. `generateMetadata()` - 3 edges
5. `withTimeout()` - 2 edges
6. `CriticalSection wrapper` - 2 edges
7. `LandingPreloadHints` - 2 edges
8. `Hero dynamic import` - 1 edges
9. `HomeMarketingBelowHero dynamic import` - 1 edges
10. `SEO Override System` - 1 edges

## Surprising Connections (you probably didn't know these)
- `generateMetadata()` --exports--> `generateMetadata() exported`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/page.tsx → page.tsx

## Communities

### Community 0 - "Schema.org JSON-LD"
Cohesion: 0.25
Nodes (2): MedicalBusiness Schema, Schema.org JSON-LD Array

### Community 1 - "Dynamic Imports"
Cohesion: 0.47
Nodes (5): CriticalSection wrapper, Hero dynamic import, HomeMarketingBelowHero dynamic import, HomePage default export, LandingPreloadHints

### Community 2 - "SEO Metadata"
Cohesion: 0.33
Nodes (4): SEO Override System, generateMetadata() exported, generateMetadata(), withTimeout()

## Knowledge Gaps
- **4 isolated node(s):** `Hero dynamic import`, `HomeMarketingBelowHero dynamic import`, `SEO Override System`, `MedicalBusiness Schema`
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Schema.org JSON-LD`** (8 nodes): `buildLocalBusinessSchema()`, `buildMedicalClinicSchema()`, `buildOrganizationSchema()`, `buildPhysicianSchema()`, `buildWebSiteSchema()`, `MedicalBusiness Schema`, `Schema.org JSON-LD Array`, `serializeJsonLd()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `HomePage default export` connect `Dynamic Imports` to `Schema.org JSON-LD`?**
  _High betweenness centrality (0.629) - this node is a cross-community bridge._
- **Why does `Schema.org JSON-LD Array` connect `Schema.org JSON-LD` to `Dynamic Imports`?**
  _High betweenness centrality (0.614) - this node is a cross-community bridge._
- **Why does `generateMetadata()` connect `SEO Metadata` to `Dynamic Imports`?**
  _High betweenness centrality (0.351) - this node is a cross-community bridge._
- **What connects `Hero dynamic import`, `HomeMarketingBelowHero dynamic import`, `SEO Override System` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._