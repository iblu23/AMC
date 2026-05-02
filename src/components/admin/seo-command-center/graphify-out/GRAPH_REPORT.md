# Graph Report - /home/iblu/AMC/src/components/admin/seo-command-center  (2026-05-02)

## Corpus Check
- Corpus is ~28,760 words - fits in a single context window. You may not need a graph.

## Summary
- 73 nodes · 53 edges · 3 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_AI Page SEO Generation|AI Page SEO Generation]]
- [[_COMMUNITY_Content SEO Panel|Content SEO Panel]]
- [[_COMMUNITY_Technical SEO Panel|Technical SEO Panel]]

## God Nodes (most connected - your core abstractions)
1. `generatePageSeoWithAi()` - 4 edges
2. `rowKey()` - 3 edges
3. `toAiLang()` - 2 edges
4. `computeCanonicalFallback()` - 2 edges
5. `stringifyAiJsonPayload()` - 2 edges
6. `parsePanelFromHash()` - 2 edges
7. `onHashChange()` - 2 edges
8. `save()` - 2 edges
9. `suggest()` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 1 - "AI Page SEO Generation"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 2 - "Content SEO Panel"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 5 - "Technical SEO Panel"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

## Knowledge Gaps
- **Thin community `Technical SEO Panel`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._