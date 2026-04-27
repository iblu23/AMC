# Graph Report - /home/iblu/AMC/src/components/admin/price-manager  (2026-04-27)

## Corpus Check
- Corpus is ~16,252 words - fits in a single context window. You may not need a graph.

## Summary
- 33 nodes · 27 edges · 1 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_PriceListSeo|PriceListSeo]]

## God Nodes (most connected - your core abstractions)
1. `prettyJson()` - 2 edges
2. `stringifyAiJsonPayload()` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 3 - "PriceListSeo"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

## Knowledge Gaps
- **Thin community `PriceListSeo`** (4 nodes): `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`, `PriceListSeoConfig.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._