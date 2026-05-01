# Graph Report - /home/iblu/AMC/src/features/procedures  (2026-05-01)

## Corpus Check
- Corpus is ~20,054 words - fits in a single context window. You may not need a graph.

## Summary
- 238 nodes · 359 edges · 24 communities detected
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_FAQ Module|FAQ Module]]
- [[_COMMUNITY_TreatmentProcedureModal|TreatmentProcedureModal]]
- [[_COMMUNITY_Pricing Service|Pricing Service]]
- [[_COMMUNITY_Internal Linking|Internal Linking]]
- [[_COMMUNITY_Modal FAQ Integration|Modal FAQ Integration]]
- [[_COMMUNITY_SEO Validation|SEO Validation]]
- [[_COMMUNITY_Form State Management|Form State Management]]
- [[_COMMUNITY_Procedure Manager Modal|Procedure Manager Modal]]
- [[_COMMUNITY_AI Orchestration Pipeline|AI Orchestration Pipeline]]
- [[_COMMUNITY_Context Fingerprint|Context Fingerprint]]
- [[_COMMUNITY_Structured Sections Utils|Structured Sections Utils]]
- [[_COMMUNITY_Procedure Integration|Procedure Integration]]
- [[_COMMUNITY_Structured Sections Panel|Structured Sections Panel]]
- [[_COMMUNITY_Dependency Graph|Dependency Graph]]
- [[_COMMUNITY_Client Services|Client Services]]
- [[_COMMUNITY_CorrelationUUID|Correlation/UUID]]
- [[_COMMUNITY_Media Section|Media Section]]
- [[_COMMUNITY_Payload Schemas|Payload Schemas]]
- [[_COMMUNITY_Observability|Observability]]
- [[_COMMUNITY_AI Suggestions|AI Suggestions]]
- [[_COMMUNITY_AI Strings|AI Strings]]
- [[_COMMUNITY_AI Audit|AI Audit]]
- [[_COMMUNITY_API Handlers|API Handlers]]
- [[_COMMUNITY_Pricing Tests|Pricing Tests]]

## God Nodes (most connected - your core abstractions)
1. `TreatmentProcedureModal` - 17 edges
2. `normalizeProcedureFaqItems()` - 14 edges
3. `validateProcedureSeo()` - 12 edges
4. `normalizeProcedureInternalLinkingPlan()` - 11 edges
5. `buildFallbackItems()` - 9 edges
6. `normalizeProcedureFaqLocale()` - 6 edges
7. `ensureMinimumAnswerLength()` - 6 edges
8. `toText()` - 6 edges
9. `uniqueStrings()` - 6 edges
10. `buildDefaultPrimaryHubPath()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `runOrchestrationPipeline()` --calls--> `normalizeProcedureFaqItems()`  [INFERRED]
  /home/iblu/AMC/src/features/procedures/aiOrchestration/orchestrationPipeline.ts → /home/iblu/AMC/src/features/procedures/faqModule.ts
- `buildProcedureFaqHtmlSnippet()` --calls--> `buildProcedureFaqJsonLd()`  [INFERRED]
  /home/iblu/AMC/src/features/procedures/faqSnippets.ts → /home/iblu/AMC/src/features/procedures/faqModule.ts
- `runOrchestrationPipeline()` --calls--> `createDefaultProcedureFaqModule()`  [INFERRED]
  /home/iblu/AMC/src/features/procedures/aiOrchestration/orchestrationPipeline.ts → /home/iblu/AMC/src/features/procedures/faqModule.ts
- `validateProcedureSeo()` --calls--> `validateProcedureFaqModule()`  [INFERRED]
  /home/iblu/AMC/src/features/procedures/validation/seoValidation.ts → /home/iblu/AMC/src/features/procedures/faqModule.ts
- `evaluateProcedureIntegration()` --calls--> `validateProcedureSeo()`  [INFERRED]
  /home/iblu/AMC/src/features/procedures/integration/procedureIntegrationPipeline.ts → /home/iblu/AMC/src/features/procedures/validation/seoValidation.ts

## Communities

### Community 0 - "FAQ Module"
Cohesion: 0.33
Nodes (18): buildFallbackItems(), buildProcedureFaqJsonLd(), buildSafeFallbackAnswer(), countWords(), createDefaultProcedureFaqModule(), ensureMinimumAnswerLength(), ensureQuestion(), inferIntent() (+10 more)

### Community 1 - "TreatmentProcedureModal"
Cohesion: 0.12
Nodes (15): Additional Section, Details Section, Dialog ARIA Attributes, ModalState, Overview Section, Safety Section, TreatmentProcedureModal, Keyboard Accessibility (+7 more)

### Community 2 - "Pricing Service"
Cohesion: 0.27
Nodes (16): buildLegacyProcedurePricingConfig(), buildLineItem(), calculateProcedurePricing(), computeCostTotal(), getLocalizedPricingText(), isActiveForDate(), isDynamicRuleApplicable(), isPromotionApplicable() (+8 more)

### Community 3 - "Internal Linking"
Cohesion: 0.39
Nodes (14): buildDefaultPrimaryHubPath(), buildExactAnchor(), buildFallbackClusterArticles(), buildFallbackHubPages(), buildFallbackRelatedProcedures(), buildSemanticAnchor(), normalizeLinkReference(), normalizeProcedureInternalLinkingPlan() (+6 more)

### Community 4 - "Modal FAQ Integration"
Cohesion: 0.26
Nodes (11): buildProcedureFaqHtmlSnippet(), buildProcedureFaqReactExample(), buildProcedureFaqVanillaJsExample(), escapeHtml(), mapModalFaqsToProcedureFaqItems(), mapTreatmentToModalState(), normalizeProcedureFaqLocale(), resolveLocalizedList() (+3 more)

### Community 5 - "SEO Validation"
Cohesion: 0.47
Nodes (11): buildSlugAlternatives(), countWords(), detectKeywordStuffing(), getFaqSection(), getH1(), getRuntimeFieldValues(), getStructuredSections(), hasFaq() (+3 more)

### Community 6 - "Form State Management"
Cohesion: 0.56
Nodes (7): asBoolean(), asFiniteInt(), asStaffIds(), asString(), mergeProcedureMirrorFromTreatment(), normalizeProcedureEditorFormData(), parseDurationMinutesFromTreatmentText()

### Community 7 - "Procedure Manager Modal"
Cohesion: 0.39
Nodes (5): createTempId(), emptyInput(), emptyStep(), asEditorialStatus(), mapProcedureToViewModel()

### Community 8 - "AI Orchestration Pipeline"
Cohesion: 0.52
Nodes (5): assertNotAborted(), buildFaqSectionBody(), buildSectionsPayload(), buildStructuredDataInput(), runOrchestrationPipeline()

### Community 9 - "Context Fingerprint"
Cohesion: 0.62
Nodes (5): computeProcedureContextFingerprint(), computeProcedureTopicFingerprint(), fingerprintPrefix(), fnv1aHex(), hashPromptsBundle()

### Community 10 - "Structured Sections Utils"
Cohesion: 0.6
Nodes (4): hasRenderableContent(), mergeProcedureStructuredSectionsFromTreatment(), normalizeStructuredSectionsForModal(), stripLegacyProcedureFieldsOverlappingStructuredSections()

### Community 11 - "Procedure Integration"
Cohesion: 0.8
Nodes (3): buildReadinessFingerprint(), evaluateProcedureIntegration(), fnv1aHex()

### Community 12 - "Structured Sections Panel"
Cohesion: 0.6
Nodes (3): resolveSectionTitle(), SectionDivider(), toggle()

### Community 13 - "Dependency Graph"
Cohesion: 0.7
Nodes (3): describeDependencyGraph(), getDependentsOf(), getTransitiveDependents()

### Community 14 - "Client Services"
Cohesion: 0.6
Nodes (3): getFeaturedProcedures(), getPriceList(), getProcedures()

### Community 15 - "Correlation/UUID"
Cohesion: 0.83
Nodes (2): createIntegrationCorrelationId(), randomUuidV4()

### Community 16 - "Media Section"
Cohesion: 0.67
Nodes (2): inferVideoMime(), normalizeMediaUrlForKey()

### Community 17 - "Payload Schemas"
Cohesion: 0.67
Nodes (1): toProcedureSeoValidationInput()

### Community 18 - "Observability"
Cohesion: 0.67
Nodes (1): integrationLogFields()

### Community 19 - "AI Suggestions"
Cohesion: 0.67
Nodes (1): getProcedureTypingSuggestions()

### Community 20 - "AI Strings"
Cohesion: 0.67
Nodes (1): phase10Strings()

### Community 21 - "AI Audit"
Cohesion: 0.67
Nodes (1): createProcedureAiAuditBuffer()

### Community 22 - "API Handlers"
Cohesion: 0.67
Nodes (1): getProceduresHandler()

### Community 23 - "Pricing Tests"
Cohesion: 0.67
Nodes (1): buildConfig()

## Knowledge Gaps
- **9 isolated node(s):** `ModalState`, `Overview Section`, `Details Section`, `Safety Section`, `Additional Section` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Correlation/UUID`** (4 nodes): `createIntegrationCorrelationId()`, `randomUuidV4()`, `correlation.ts`, `correlation.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Media Section`** (4 nodes): `TreatmentMediaSection.tsx`, `TreatmentMediaSection.tsx`, `inferVideoMime()`, `normalizeMediaUrlForKey()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Payload Schemas`** (3 nodes): `payloadSchemas.ts`, `payloadSchemas.ts`, `toProcedureSeoValidationInput()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Observability`** (3 nodes): `observability.ts`, `observability.ts`, `integrationLogFields()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AI Suggestions`** (3 nodes): `suggestions.ts`, `suggestions.ts`, `getProcedureTypingSuggestions()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AI Strings`** (3 nodes): `strings.ts`, `strings.ts`, `phase10Strings()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AI Audit`** (3 nodes): `audit.ts`, `createProcedureAiAuditBuffer()`, `audit.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `API Handlers`** (3 nodes): `handlers.ts`, `getProceduresHandler()`, `handlers.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Pricing Tests`** (3 nodes): `pricing.test.ts`, `buildConfig()`, `pricing.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `validateProcedureSeo()` connect `SEO Validation` to `FAQ Module`, `Procedure Integration`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `validateProcedureFaqModule()` connect `FAQ Module` to `SEO Validation`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Why does `buildProcedureFaqJsonLd()` connect `FAQ Module` to `Modal FAQ Integration`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `validateProcedureSeo()` (e.g. with `evaluateProcedureIntegration()` and `validateProcedureFaqModule()`) actually correct?**
  _`validateProcedureSeo()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ModalState`, `Overview Section`, `Details Section` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `TreatmentProcedureModal` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._