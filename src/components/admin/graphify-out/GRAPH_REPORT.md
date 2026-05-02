# Graph Report - Procedures Admin Ultra-Deep  (2026-05-02)

## Corpus Check
- 18 files · ~50,000 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 171 nodes · 137 edges · 54 communities detected
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Comm0|Comm0]]
- [[_COMMUNITY_Comm1|Comm1]]
- [[_COMMUNITY_Comm2|Comm2]]
- [[_COMMUNITY_Comm3|Comm3]]
- [[_COMMUNITY_Comm4|Comm4]]
- [[_COMMUNITY_Comm5|Comm5]]
- [[_COMMUNITY_Comm6|Comm6]]
- [[_COMMUNITY_Comm9|Comm9]]
- [[_COMMUNITY_Comm10|Comm10]]
- [[_COMMUNITY_Comm11|Comm11]]
- [[_COMMUNITY_Comm12|Comm12]]
- [[_COMMUNITY_Comm13|Comm13]]
- [[_COMMUNITY_Comm15|Comm15]]
- [[_COMMUNITY_Comm16|Comm16]]
- [[_COMMUNITY_Comm18|Comm18]]
- [[_COMMUNITY_Comm19|Comm19]]
- [[_COMMUNITY_Comm20|Comm20]]
- [[_COMMUNITY_Comm24|Comm24]]
- [[_COMMUNITY_Comm25|Comm25]]
- [[_COMMUNITY_Comm26|Comm26]]
- [[_COMMUNITY_Comm27|Comm27]]
- [[_COMMUNITY_Comm28|Comm28]]
- [[_COMMUNITY_Comm29|Comm29]]
- [[_COMMUNITY_Comm30|Comm30]]
- [[_COMMUNITY_Comm31|Comm31]]
- [[_COMMUNITY_Comm32|Comm32]]
- [[_COMMUNITY_Comm33|Comm33]]
- [[_COMMUNITY_Comm34|Comm34]]
- [[_COMMUNITY_Comm35|Comm35]]
- [[_COMMUNITY_Comm36|Comm36]]
- [[_COMMUNITY_Comm37|Comm37]]
- [[_COMMUNITY_Comm38|Comm38]]
- [[_COMMUNITY_Comm39|Comm39]]
- [[_COMMUNITY_Comm40|Comm40]]
- [[_COMMUNITY_Comm41|Comm41]]
- [[_COMMUNITY_Comm42|Comm42]]
- [[_COMMUNITY_Comm43|Comm43]]
- [[_COMMUNITY_Comm44|Comm44]]
- [[_COMMUNITY_Comm45|Comm45]]
- [[_COMMUNITY_Comm46|Comm46]]
- [[_COMMUNITY_Comm47|Comm47]]
- [[_COMMUNITY_Comm48|Comm48]]
- [[_COMMUNITY_Comm49|Comm49]]
- [[_COMMUNITY_Comm50|Comm50]]
- [[_COMMUNITY_Comm51|Comm51]]
- [[_COMMUNITY_Comm52|Comm52]]
- [[_COMMUNITY_Comm53|Comm53]]
- [[_COMMUNITY_Comm54|Comm54]]
- [[_COMMUNITY_Comm55|Comm55]]
- [[_COMMUNITY_Comm56|Comm56]]
- [[_COMMUNITY_Comm57|Comm57]]
- [[_COMMUNITY_Comm58|Comm58]]
- [[_COMMUNITY_Comm59|Comm59]]
- [[_COMMUNITY_Comm60|Comm60]]

## God Nodes (most connected - your core abstractions)
1. `createBasePricingComponent()` - 5 edges
2. `normalizeSimplifiedPricingConfig()` - 5 edges
3. `updateStep()` - 5 edges
4. `createLocalizedText()` - 4 edges
5. `createDefaultPricingConfig()` - 4 edges
6. `update()` - 3 edges
7. `loadData()` - 3 edges
8. `buildSection()` - 3 edges
9. `commit()` - 3 edges
10. `addSectionFromPreset()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `loadData()` --calls--> `buildDefaultProcedureSections()`  [INFERRED]
  ProcedureEditor.tsx → /home/iblu/AMC/src/components/admin/ProcedureStructuredSectionsEditor.tsx

## Hyperedges (group relationships)
- **Data Load Sequence** — loadData, Promise.all, adminApi.getProcedures, adminApi.getProcedureCategories, adminApi.getStaff, withTimeout [EXTRACTED 0.95]
- **Optimistic Reorder Pattern** — handleCategoryDragEnd, setCategoryOrder, adminApi.reorderProcedureCategories [EXTRACTED 0.95]
- **Slug Validation Debounce** — slugCheckDebounce, generateSeoSlug, fetch, setSlugCheck [EXTRACTED 0.95]
- **Retry with Backoff Save** — runSave, onOptimisticChange, adminApi.updateProcedure, setTimeout [EXTRACTED 0.95]
- **Upload Mode Selection** — uploadFiles, inferUploadMode, uploadResumable, uploadDirect [EXTRACTED 0.95]
- **Category Cache TTL** — cachedCategories, cacheTimestamp, CACHE_TTL_MS, invalidateProcedureCategoryCache [EXTRACTED 0.95]
- **Memoization Chain** — orderedManagedSubcategories, filteredProcedures, sectionTranslationFields, integrationSession, primaryAlert [EXTRACTED 0.95]

## Communities

### Community 0 - "Comm0"
Cohesion: 0.06
Nodes (11): ProcedureCategorySelect, ProcedureFieldSuggestions, ProcedureMediaManager, ProcedureSeoFields, addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect() (+3 more)

### Community 1 - "Comm1"
Cohesion: 0.22
Nodes (9): handleSubmit(), loadData(), addCustomSection(), addSectionFromPreset(), buildDefaultProcedureSections(), buildSection(), commit(), handleMediaUpload() (+1 more)

### Community 2 - "Comm2"
Cohesion: 0.54
Nodes (6): buildEditorId(), createBasePricingComponent(), createDefaultPricingConfig(), createLocalizedText(), normalizeSimplifiedPricingConfig(), syncBasePricingConfig()

### Community 3 - "Comm3"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 4 - "Comm4"
Cohesion: 0.29
Nodes (2): _mergeOrderedNames(), normalizeOrderKey()

### Community 5 - "Comm5"
Cohesion: 0.33
Nodes (1): ProcedureStructuredSectionsEditor

### Community 6 - "Comm6"
Cohesion: 0.6
Nodes (3): useProcedureContext(), useProcedureForm(), useProcedureSeo()

### Community 9 - "Comm9"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 10 - "Comm10"
Cohesion: 0.5
Nodes (4): inferUploadMode, uploadDirect, uploadFiles, uploadResumable

### Community 11 - "Comm11"
Cohesion: 0.5
Nodes (1): useFocusTrap

### Community 12 - "Comm12"
Cohesion: 0.5
Nodes (4): ProcedureContext, useProcedureContext, useProcedureForm, useProcedureSeo

### Community 13 - "Comm13"
Cohesion: 0.67
Nodes (1): ProcedureManagerGlassModal

### Community 15 - "Comm15"
Cohesion: 0.67
Nodes (3): latestLoadRequestRef, loadData, withTimeout

### Community 16 - "Comm16"
Cohesion: 0.67
Nodes (3): ProcedureProvider, formData, seoData

### Community 18 - "Comm18"
Cohesion: 1.0
Nodes (1): ProcedureDesignerModal

### Community 19 - "Comm19"
Cohesion: 1.0
Nodes (2): buildDefaultProcedureSections, buildSection

### Community 20 - "Comm20"
Cohesion: 1.0
Nodes (2): cachedCategories, invalidateProcedureCategoryCache

### Community 24 - "Comm24"
Cohesion: 1.0
Nodes (1): ProceduresManager

### Community 25 - "Comm25"
Cohesion: 1.0
Nodes (1): CRITICAL_LOAD_TIMEOUT_MS

### Community 26 - "Comm26"
Cohesion: 1.0
Nodes (1): SECONDARY_LOAD_TIMEOUT_MS

### Community 27 - "Comm27"
Cohesion: 1.0
Nodes (1): handleCategoryDragEnd

### Community 28 - "Comm28"
Cohesion: 1.0
Nodes (1): handleSubcategoryDragEnd

### Community 29 - "Comm29"
Cohesion: 1.0
Nodes (1): handleProcedureDragEnd

### Community 30 - "Comm30"
Cohesion: 1.0
Nodes (1): reorderQueueRef

### Community 31 - "Comm31"
Cohesion: 1.0
Nodes (1): orderedManagedSubcategories

### Community 32 - "Comm32"
Cohesion: 1.0
Nodes (1): filteredProcedures

### Community 33 - "Comm33"
Cohesion: 1.0
Nodes (1): ProcedureEditor

### Community 34 - "Comm34"
Cohesion: 1.0
Nodes (1): slugCheckDebounce

### Community 35 - "Comm35"
Cohesion: 1.0
Nodes (1): integrationReadinessDebounce

### Community 36 - "Comm36"
Cohesion: 1.0
Nodes (1): integrationSession

### Community 37 - "Comm37"
Cohesion: 1.0
Nodes (1): sectionTranslationFields

### Community 38 - "Comm38"
Cohesion: 1.0
Nodes (1): sectionSourceValues

### Community 39 - "Comm39"
Cohesion: 1.0
Nodes (1): runSave

### Community 40 - "Comm40"
Cohesion: 1.0
Nodes (1): retryLogic

### Community 41 - "Comm41"
Cohesion: 1.0
Nodes (1): validationErrors

### Community 42 - "Comm42"
Cohesion: 1.0
Nodes (1): loadAssets

### Community 43 - "Comm43"
Cohesion: 1.0
Nodes (1): CHUNK_SIZE_BYTES

### Community 44 - "Comm44"
Cohesion: 1.0
Nodes (1): filteredAssets

### Community 45 - "Comm45"
Cohesion: 1.0
Nodes (1): analyzeSeo

### Community 46 - "Comm46"
Cohesion: 1.0
Nodes (1): buildSeoSentinelReport

### Community 47 - "Comm47"
Cohesion: 1.0
Nodes (1): handleAutoGenerate

### Community 48 - "Comm48"
Cohesion: 1.0
Nodes (1): handleGenerateSlug

### Community 49 - "Comm49"
Cohesion: 1.0
Nodes (1): schemaMarkupValidation

### Community 50 - "Comm50"
Cohesion: 1.0
Nodes (1): handleMediaUpload

### Community 51 - "Comm51"
Cohesion: 1.0
Nodes (1): CACHE_TTL_MS

### Community 52 - "Comm52"
Cohesion: 1.0
Nodes (1): ProcedureImagePicker

### Community 53 - "Comm53"
Cohesion: 1.0
Nodes (1): loadImages

### Community 54 - "Comm54"
Cohesion: 1.0
Nodes (1): loadCategories

### Community 55 - "Comm55"
Cohesion: 1.0
Nodes (1): filteredImages

### Community 56 - "Comm56"
Cohesion: 1.0
Nodes (1): onSyncDraft

### Community 57 - "Comm57"
Cohesion: 1.0
Nodes (1): primaryAlert

### Community 58 - "Comm58"
Cohesion: 1.0
Nodes (1): isDirty

### Community 59 - "Comm59"
Cohesion: 1.0
Nodes (1): triggerAutoSave

### Community 60 - "Comm60"
Cohesion: 1.0
Nodes (1): blurDebounce

## Knowledge Gaps
- **58 isolated node(s):** `ProceduresManager`, `withTimeout`, `CRITICAL_LOAD_TIMEOUT_MS`, `SECONDARY_LOAD_TIMEOUT_MS`, `handleCategoryDragEnd` (+53 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Comm4`** (8 nodes): `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `_mergeOrderedNames()`, `normalizeOrderKey()`, `ProceduresManager.tsx`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm5`** (6 nodes): `ProcedureStructuredSectionsEditor`, `listValue()`, `normalizeProcedureFaqLocale()`, `parseList()`, `ProcedureFaqModuleEditor.tsx`, `updateFaqModule()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm9`** (4 nodes): `ProcedureMediaManager.tsx`, `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm11`** (4 nodes): `ProcedureManagerGlassModal.tsx`, `handler()`, `ProcedureManagerLoadingSkeleton()`, `useFocusTrap`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm13`** (3 nodes): `ProcedureManagerGlassModal`, `ProcedureDesignerModal()`, `ProcedureDesignerModal.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm18`** (2 nodes): `ProcedureDesignerModal`, `ProcedureDesignerModal.test.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm19`** (2 nodes): `buildDefaultProcedureSections`, `buildSection`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm20`** (2 nodes): `cachedCategories`, `invalidateProcedureCategoryCache`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm24`** (1 nodes): `ProceduresManager`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm25`** (1 nodes): `CRITICAL_LOAD_TIMEOUT_MS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm26`** (1 nodes): `SECONDARY_LOAD_TIMEOUT_MS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm27`** (1 nodes): `handleCategoryDragEnd`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm28`** (1 nodes): `handleSubcategoryDragEnd`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm29`** (1 nodes): `handleProcedureDragEnd`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm30`** (1 nodes): `reorderQueueRef`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm31`** (1 nodes): `orderedManagedSubcategories`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm32`** (1 nodes): `filteredProcedures`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm33`** (1 nodes): `ProcedureEditor`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm34`** (1 nodes): `slugCheckDebounce`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm35`** (1 nodes): `integrationReadinessDebounce`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm36`** (1 nodes): `integrationSession`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm37`** (1 nodes): `sectionTranslationFields`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm38`** (1 nodes): `sectionSourceValues`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm39`** (1 nodes): `runSave`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm40`** (1 nodes): `retryLogic`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm41`** (1 nodes): `validationErrors`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm42`** (1 nodes): `loadAssets`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm43`** (1 nodes): `CHUNK_SIZE_BYTES`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm44`** (1 nodes): `filteredAssets`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm45`** (1 nodes): `analyzeSeo`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm46`** (1 nodes): `buildSeoSentinelReport`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm47`** (1 nodes): `handleAutoGenerate`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm48`** (1 nodes): `handleGenerateSlug`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm49`** (1 nodes): `schemaMarkupValidation`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm50`** (1 nodes): `handleMediaUpload`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm51`** (1 nodes): `CACHE_TTL_MS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm52`** (1 nodes): `ProcedureImagePicker`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm53`** (1 nodes): `loadImages`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm54`** (1 nodes): `loadCategories`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm55`** (1 nodes): `filteredImages`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm56`** (1 nodes): `onSyncDraft`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm57`** (1 nodes): `primaryAlert`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm58`** (1 nodes): `isDirty`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm59`** (1 nodes): `triggerAutoSave`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Comm60`** (1 nodes): `blurDebounce`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `loadData()` connect `Comm1` to `Comm0`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Why does `ProcedureStructuredSectionsEditor` connect `Comm5` to `Comm0`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **What connects `ProceduresManager`, `withTimeout`, `CRITICAL_LOAD_TIMEOUT_MS` to the rest of the system?**
  _58 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Comm0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._