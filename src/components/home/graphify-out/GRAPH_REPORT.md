# Graph Report - /home/iblu/AMC/src/components/home  (2026-05-02)

## Corpus Check
- Corpus is ~5,692 words - fits in a single context window. You may not need a graph.

## Summary
- 15 nodes · 11 edges · 1 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Hero Marketing|Hero Marketing]]

## God Nodes (most connected - your core abstractions)
1. `activate()` - 2 edges
2. `cleanup()` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 0 - "Hero Marketing"
Cohesion: 0.5
Nodes (2): activate(), cleanup()

## Knowledge Gaps
- **Thin community `Hero Marketing`** (5 nodes): `activate()`, `cleanup()`, `GalleryAboutPlaceholder()`, `PartnersPlaceholder()`, `HomeMarketingBelowHero.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._