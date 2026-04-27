# Graph Report - /home/iblu/AMC/src/components/admin  (2026-04-27)

## Corpus Check
- 5 files · ~7,049 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 42 nodes · 48 edges · 5 communities detected
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]

## God Nodes (most connected - your core abstractions)
1. `loadStaff()` - 3 edges
2. `handleEdit()` - 3 edges
3. `update()` - 3 edges
4. `fetchPhotos()` - 3 edges
5. `handlePhotoUpload()` - 3 edges
6. `buildStaffUpdateFormData()` - 3 edges
7. `toSchemaMarkupString()` - 2 edges
8. `extractStaffSchemaMarkup()` - 2 edges
9. `handleSaveAllChanges()` - 2 edges
10. `handleSubmit()` - 2 edges

## Surprising Connections (you probably didn't know these)
- `handleSaveAllChanges()` --calls--> `buildStaffUpdateFormData()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/StaffManager.tsx → /home/iblu/AMC/src/components/admin/staffFormData.ts

## Communities

### Community 1 - "Community 1"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 3 - "Community 3"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 4 - "Community 4"
Cohesion: 0.67
Nodes (3): appendStaffValue(), buildStaffUpdateFormData(), handleSaveAllChanges()

### Community 5 - "Community 5"
Cohesion: 0.67
Nodes (3): extractStaffSchemaMarkup(), handleEdit(), toSchemaMarkupString()

### Community 6 - "Community 6"
Cohesion: 0.67
Nodes (3): handleDelete(), handleSubmit(), loadStaff()

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `handleSaveAllChanges()` connect `Community 4` to `Community 2`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `loadStaff()` connect `Community 6` to `Community 2`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._