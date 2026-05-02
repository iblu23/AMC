# Graph Report - /home/iblu/AMC/src/components/admin/local-seo  (2026-05-02)

## Corpus Check
- 10 files · ~10,346 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 20 nodes · 13 edges · 2 communities detected
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]

## God Nodes (most connected - your core abstractions)
1. `useLocalSeoData()` - 3 edges
2. `getSchemaTypesForEntity()` - 2 edges
3. `buildLocalSeoHreflangSnippet()` - 2 edges
4. `useLocalSeoDerivedMetrics()` - 2 edges
5. `useLocalSeoFiltersState()` - 2 edges

## Surprising Connections (you probably didn't know these)
- `useLocalSeoData()` --calls--> `useLocalSeoDerivedMetrics()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/local-seo/hooks/useLocalSeoData.ts → /home/iblu/AMC/src/components/admin/local-seo/hooks/useLocalSeoDerivedMetrics.ts
- `useLocalSeoData()` --calls--> `useLocalSeoFiltersState()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/local-seo/hooks/useLocalSeoData.ts → /home/iblu/AMC/src/components/admin/local-seo/hooks/useLocalSeoFiltersState.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 1 - "Community 1"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

## Knowledge Gaps
- **Thin community `Community 1`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Are the 2 inferred relationships involving `useLocalSeoData()` (e.g. with `useLocalSeoFiltersState()` and `useLocalSeoDerivedMetrics()`) actually correct?**
  _`useLocalSeoData()` has 2 INFERRED edges - model-reasoned connections that need verification._