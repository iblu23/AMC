# Graph Report - /home/iblu/AMC/src/components  (2026-04-27)

## Corpus Check
- 224 files · ~149,118 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 541 nodes · 368 edges · 16 communities detected
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 47|Community 47]]

## God Nodes (most connected - your core abstractions)
1. `t()` - 11 edges
2. `WebGLErrorBoundary` - 5 edges
3. `measure()` - 5 edges
4. `deriveScopeBadge()` - 5 edges
5. `loadPriceListTracking()` - 4 edges
6. `resolveBaseUrl()` - 3 edges
7. `getInitialNews()` - 3 edges
8. `getInitialTestimonials()` - 3 edges
9. `handleKeyDown()` - 3 edges
10. `readMappedField()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `stripFromPrefix()` --calls--> `t()`  [INFERRED]
  UnifiedPriceList.tsx → medical-travel/phases/RecoveryTimelinePhase.tsx
- `handleResize()` --calls--> `measure()`  [INFERRED]
  FeaturedProcedures.tsx → medical-travel/ConciergeChat.tsx
- `onPointerDown()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `onPointerUp()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `stripFromPrefix()` --calls--> `t()`  [INFERRED]
  pricing/PhysicianComparison.tsx → medical-travel/phases/RecoveryTimelinePhase.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (14): LandingHeaderServer(), run(), stripFromPrefix(), buildPriceListFilterChips(), PriceTagImpl(), priceLockupFontSize(), ' '(), onSubmit() (+6 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (7): measure(), updateDragConstraints(), handleResize(), layerTop(), onPointerDown(), onPointerUp(), spanKind()

### Community 2 - "Community 2"
Cohesion: 0.16
Nodes (6): buildSearchTokens(), loadPriceListTracking(), normalizeSearchText(), trackPriceListConsultationCtaDeferred(), trackPriceListFilterChangeDeferred(), trackPriceListSearchDeferred()

### Community 3 - "Community 3"
Cohesion: 0.21
Nodes (6): computePopularityScore(), buildScopeBadgeMap(), computeSpreadRatio(), deriveScopeBadge(), deriveScopeBadgeForRow(), resolveScopeBadge()

### Community 6 - "Community 6"
Cohesion: 0.31
Nodes (5): closePhotoViewer(), fetchCertifications(), handleKeyDown(), navigatePhoto(), normalizeCertifications()

### Community 7 - "Community 7"
Cohesion: 0.39
Nodes (5): getInitialNews(), getInitialTestimonials(), NewsSection(), resolveBaseUrl(), TestimonialsSection()

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (3): isProcedureMatchForProblem(), isProcedureMatchForDecisionProblem(), normaliseForMatch()

### Community 12 - "Community 12"
Cohesion: 0.43
Nodes (4): getCategoryMetadataEntry(), normalizeSubtitleFreeText(), resolveCategorySubtitle(), shouldPreferFlatHierarchy()

### Community 13 - "Community 13"
Cohesion: 0.47
Nodes (4): handleKeyDown(), measure(), sendMessage(), updateDragConstraints()

### Community 14 - "Community 14"
Cohesion: 0.33
Nodes (1): WebGLErrorBoundary

### Community 21 - "Community 21"
Cohesion: 0.53
Nodes (4): dedupeDoctorsForDisplay(), doctorIdentityKey(), isPriorityDoctor(), normalizeDoctorName()

### Community 22 - "Community 22"
Cohesion: 0.5
Nodes (2): mapProcedureToTreatment(), textToList()

### Community 27 - "Community 27"
Cohesion: 0.67
Nodes (2): resolveLocalePrefix(), withLocalePrefix()

### Community 31 - "Community 31"
Cohesion: 0.83
Nodes (3): extractProcedureSupplementaryFields(), normalizeFieldKey(), readMappedField()

### Community 39 - "Community 39"
Cohesion: 1.0
Nodes (2): SectionIntroBackground(), useDeferredCennikScene()

### Community 47 - "Community 47"
Cohesion: 1.0
Nodes (2): activate(), cleanup()

## Knowledge Gaps
- **Thin community `Community 14`** (6 nodes): `WebGLErrorBoundary.tsx`, `WebGLErrorBoundary`, `.componentDidCatch()`, `.constructor()`, `.getDerivedStateFromError()`, `.render()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (5 nodes): `mapProcedureToTreatment()`, `ProcedureModal()`, `resolveLocaleFromPathname()`, `textToList()`, `ProcedureModalBridge.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 27`** (4 nodes): `ProtectedRoute()`, `resolveLocalePrefix()`, `ProtectedRoute.tsx`, `withLocalePrefix()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 39`** (3 nodes): `SectionIntroBackground()`, `SectionIntroBackground.tsx`, `useDeferredCennikScene()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 47`** (3 nodes): `HomeMarketingBelowHero.tsx`, `activate()`, `cleanup()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `stripFromPrefix()` connect `Community 0` to `Community 2`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `t()` (e.g. with `stripFromPrefix()` and `stripFromPrefix()`) actually correct?**
  _`t()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `measure()` (e.g. with `handleResize()` and `onPointerDown()`) actually correct?**
  _`measure()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._