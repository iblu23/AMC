# Graph Report - .  (2026-05-02)

## Corpus Check
- Corpus is ~14,850 words - fits in a single context window. You may not need a graph.

## Summary
- 124 nodes · 120 edges · 8 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Procedures & Locations|Procedures & Locations]]
- [[_COMMUNITY_International Patients|International Patients]]
- [[_COMMUNITY_PriceList Server|PriceList Server]]
- [[_COMMUNITY_News & Patient Content|News & Patient Content]]
- [[_COMMUNITY_Price List Page|Price List Page]]
- [[_COMMUNITY_Location Hub|Location Hub]]
- [[_COMMUNITY_Marketing Shell|Marketing Shell]]
- [[_COMMUNITY_Staff Modal|Staff Modal]]

## God Nodes (most connected - your core abstractions)
1. `generateMetadata()` - 36 edges
2. `orchestratePriceListDataFetch()` - 5 edges
3. `getProcedureBySlug()` - 4 edges
4. `pickFirstSearchParam()` - 4 edges
5. `pickFirstPresentSearchParam()` - 4 edges
6. `runOrchestratorPath()` - 4 edges
7. `runLegacyPath()` - 4 edges
8. `mapLocationData()` - 3 edges
9. `toSeoMetadata()` - 3 edges
10. `getNewsBySlug()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `generateMetadata()` --calls--> `getLocationBySlug()`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx → /home/iblu/AMC/src/app/[locale]/(marketing)/zabiegi/[slug]/[location]/page.tsx
- `generateMetadata()` --calls--> `getContentLocation()`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx → /home/iblu/AMC/src/app/[locale]/(marketing)/zabiegi/[slug]/[location]/page.tsx
- `generateMetadata()` --calls--> `applyHreflangOverridesToMetadata()`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx → /home/iblu/AMC/src/app/[locale]/(marketing)/cennik/page.tsx
- `generateMetadata()` --calls--> `withTimeout()`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx → /home/iblu/AMC/src/app/[locale]/(marketing)/page.tsx
- `generateMetadata()` --calls--> `getNewsBySlug()`  [EXTRACTED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx → /home/iblu/AMC/src/app/[locale]/(marketing)/aktualnosci/[slug]/page.tsx

## Communities

### Community 0 - "Procedures & Locations"
Cohesion: 0.2
Nodes (4): getContentLocation(), getLocationBySlug(), getProcedureBySlug(), hasProcedureEatColumns()

### Community 1 - "International Patients"
Cohesion: 0.22
Nodes (2): generateMetadata(), withTimeout()

### Community 2 - "PriceList Server"
Cohesion: 0.57
Nodes (7): hasLikelyDataFetchFailure(), orchestratePriceListDataFetch(), pickFirstPresentSearchParam(), pickFirstSearchParam(), PriceListServer(), runLegacyPath(), runOrchestratorPath()

### Community 3 - "News & Patient Content"
Cohesion: 0.38
Nodes (5): getNewsBySlug(), getPatientContentBySlug(), NewsDetailPage(), PatientContentDetailPage(), toSeoMetadata()

### Community 4 - "Price List Page"
Cohesion: 0.5
Nodes (3): applyHreflangOverridesToMetadata(), applyMetaOverrides(), parseKeywordOverride()

### Community 5 - "Location Hub"
Cohesion: 0.67
Nodes (2): LocationHubPage(), mapLocationData()

### Community 6 - "Marketing Shell"
Cohesion: 1.0
Nodes (2): cleanup(), revealChat()

### Community 7 - "Staff Modal"
Cohesion: 1.0
Nodes (2): parseList(), StaffModalInterceptPage()

## Knowledge Gaps
- **Thin community `International Patients`** (10 nodes): `page.tsx`, `page.tsx`, `generateMetadata()`, `page.tsx`, `withTimeout()`, `page.tsx`, `page.tsx`, `page.tsx`, `page.tsx`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Location Hub`** (4 nodes): `page.tsx`, `page.tsx`, `LocationHubPage()`, `mapLocationData()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Marketing Shell`** (3 nodes): `cleanup()`, `revealChat()`, `_shell.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Staff Modal`** (3 nodes): `page.tsx`, `parseList()`, `StaffModalInterceptPage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `generateMetadata()` connect `International Patients` to `Procedures & Locations`, `News & Patient Content`, `Price List Page`, `Location Hub`, `Community 35`, `Community 37`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 15`, `Community 16`, `Community 17`, `Community 18`, `Community 19`, `Community 27`?**
  _High betweenness centrality (0.224) - this node is a cross-community bridge._
- **Why does `getProcedureBySlug()` connect `Procedures & Locations` to `International Patients`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `getNewsBySlug()` connect `News & Patient Content` to `International Patients`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._