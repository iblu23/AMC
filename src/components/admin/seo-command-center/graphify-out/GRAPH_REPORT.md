# Graph Report - /home/iblu/AMC/src/components/admin/seo-command-center  (2026-05-02)

## Corpus Check
- 26 files · ~28,275 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 76 nodes · 56 edges · 3 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 6|Community 6]]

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

### Community 1 - "Community 1"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 2 - "Community 2"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 6 - "Community 6"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

## Knowledge Gaps
- **Thin community `Community 6`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._