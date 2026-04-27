# Graph Report - /home/iblu/AMC/src/components/admin  (2026-04-27)

## Corpus Check
- 1 files · ~3,714 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 18 nodes · 27 edges · 4 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]

## God Nodes (most connected - your core abstractions)
1. `generateSlug()` - 6 edges
2. `parseJsonTextarea()` - 3 edges
3. `buildPatientContentSchema()` - 3 edges
4. `buildPatientContentHreflangOverrides()` - 3 edges
5. `handleSave()` - 3 edges
6. `handleInjectHreflangEverywhere()` - 3 edges
7. `formatJsonForTextarea()` - 2 edges
8. `handleTitleChange()` - 2 edges
9. `openEdit()` - 2 edges
10. `handleInjectSchemaMarkup()` - 2 edges

## Surprising Connections (you probably didn't know these)
- `buildPatientContentSchema()` --calls--> `generateSlug()`  [EXTRACTED]
  /home/iblu/AMC/src/components/admin/PatientContentManager.tsx → /home/iblu/AMC/src/components/admin/PatientContentManager.tsx  _Bridges community 1 → community 3_
- `handleSave()` --calls--> `generateSlug()`  [EXTRACTED]
  /home/iblu/AMC/src/components/admin/PatientContentManager.tsx → /home/iblu/AMC/src/components/admin/PatientContentManager.tsx  _Bridges community 1 → community 2_

## Communities

### Community 0 - "Community 0"
Cohesion: 0.25
Nodes (2): formatJsonForTextarea(), openEdit()

### Community 1 - "Community 1"
Cohesion: 0.67
Nodes (4): buildPatientContentHreflangOverrides(), generateSlug(), handleInjectHreflangEverywhere(), handleTitleChange()

### Community 2 - "Community 2"
Cohesion: 0.67
Nodes (3): handleFormatSchemaMarkup(), handleSave(), parseJsonTextarea()

### Community 3 - "Community 3"
Cohesion: 1.0
Nodes (2): buildPatientContentSchema(), handleInjectSchemaMarkup()

## Knowledge Gaps
- **Thin community `Community 0`** (9 nodes): `PatientContentManager.tsx`, `formatJsonForTextarea()`, `getIconComponent()`, `handleAIFill()`, `handleDelete()`, `handleReorder()`, `handleTogglePublish()`, `openCreate()`, `openEdit()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 3`** (2 nodes): `buildPatientContentSchema()`, `handleInjectSchemaMarkup()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `generateSlug()` connect `Community 1` to `Community 0`, `Community 2`, `Community 3`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `parseJsonTextarea()` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `buildPatientContentSchema()` connect `Community 3` to `Community 0`, `Community 1`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._