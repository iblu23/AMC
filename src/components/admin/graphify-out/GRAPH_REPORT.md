# Graph Report - /home/iblu/AMC/src/components/admin  (2026-05-12)

## Corpus Check
- 187 files · ~213,257 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 754 nodes · 793 edges · 46 communities detected
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Analytics & Observability|Analytics & Observability]]
- [[_COMMUNITY_Procedure Editor|Procedure Editor]]
- [[_COMMUNITY_Price Management|Price Management]]
- [[_COMMUNITY_Local SEO & Reviews|Local SEO & Reviews]]
- [[_COMMUNITY_News Editor Blocks|News Editor Blocks]]
- [[_COMMUNITY_News Editor Selection|News Editor Selection]]
- [[_COMMUNITY_Patient Content|Patient Content]]
- [[_COMMUNITY_Staff Management|Staff Management]]
- [[_COMMUNITY_Account Security (MFA)|Account Security (MFA)]]
- [[_COMMUNITY_Gallery Sections|Gallery Sections]]
- [[_COMMUNITY_Client Messages|Client Messages]]
- [[_COMMUNITY_Block List & Sections|Block List & Sections]]
- [[_COMMUNITY_Staff Certifications|Staff Certifications]]
- [[_COMMUNITY_Founder Photos|Founder Photos]]
- [[_COMMUNITY_Subcategory Panel|Subcategory Panel]]
- [[_COMMUNITY_Admin Dashboard|Admin Dashboard]]
- [[_COMMUNITY_Session Management|Session Management]]
- [[_COMMUNITY_News Editor & Agents|News Editor & Agents]]
- [[_COMMUNITY_Image Management|Image Management]]
- [[_COMMUNITY_Testimonials|Testimonials]]
- [[_COMMUNITY_Observability Vitals|Observability Vitals]]
- [[_COMMUNITY_User Management|User Management]]
- [[_COMMUNITY_Admin Login|Admin Login]]
- [[_COMMUNITY_Procedure SEO|Procedure SEO]]
- [[_COMMUNITY_Procedures Manager|Procedures Manager]]
- [[_COMMUNITY_Chatbot Manager|Chatbot Manager]]
- [[_COMMUNITY_Staff SEO|Staff SEO]]
- [[_COMMUNITY_Price Bulk Ops|Price Bulk Ops]]
- [[_COMMUNITY_Media Uploader|Media Uploader]]
- [[_COMMUNITY_Local SEO Hooks|Local SEO Hooks]]
- [[_COMMUNITY_SEO AI Helpers|SEO AI Helpers]]
- [[_COMMUNITY_Content SEO Panel|Content SEO Panel]]
- [[_COMMUNITY_Heading Planner|Heading Planner]]
- [[_COMMUNITY_Navigation Access|Navigation Access]]
- [[_COMMUNITY_URL Translations|URL Translations]]
- [[_COMMUNITY_News Manager|News Manager]]
- [[_COMMUNITY_Translation Tests|Translation Tests]]
- [[_COMMUNITY_Procedure Context|Procedure Context]]
- [[_COMMUNITY_Procedure Media|Procedure Media]]
- [[_COMMUNITY_Trace Viewer|Trace Viewer]]
- [[_COMMUNITY_SEO Scoring Adapter|SEO Scoring Adapter]]
- [[_COMMUNITY_SEO Command Center|SEO Command Center]]
- [[_COMMUNITY_News Translation Utils|News Translation Utils]]
- [[_COMMUNITY_Price List SEO Config|Price List SEO Config]]
- [[_COMMUNITY_Analytics Dashboard View|Analytics Dashboard View]]
- [[_COMMUNITY_AI Form Fill Button|AI Form Fill Button]]

## God Nodes (most connected - your core abstractions)
1. `parseHtmlToBlocks()` - 18 edges
2. `execInlineCommand()` - 12 edges
3. `generateBlockId()` - 12 edges
4. `round()` - 11 edges
5. `refreshSecurityState()` - 8 edges
6. `load()` - 8 edges
7. `createDefaultPricingConfig()` - 6 edges
8. `generateSlug()` - 6 edges
9. `createDoctorPriceFormState()` - 6 edges
10. `createBasePricingComponent()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `formatMetric()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/observability/ObservabilityVitalsDashboard.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `mapAdditionalCosts()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/price-manager/PriceManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `MedicalUploadProgress()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/MedicalUploadProgress.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `handleProcedureChange()` --calls--> `buildDisplayPriceText()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/pricingDisplay.ts
- `handleSaveTotalCount()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/TestimonialsManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx

## Communities

### Community 0 - "Analytics & Observability"
Cohesion: 0.05
Nodes (14): buildForecastComparison(), buildHealthStatuses(), buildKpiCards(), formatDuration(), formatPercent(), alignAttr(), escapeHtml(), serializeBlock() (+6 more)

### Community 1 - "Procedure Editor"
Cohesion: 0.06
Nodes (10): addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData(), removeStepImage() (+2 more)

### Community 2 - "Price Management"
Cohesion: 0.13
Nodes (16): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), mapAdditionalCosts(), saveDoctorAssignments() (+8 more)

### Community 3 - "Local SEO & Reviews"
Cohesion: 0.09
Nodes (10): handleSave(), handleDisconnect(), handleSaveSchedule(), setDate(), handleAdd(), handleDelete(), handleSaveEdit(), load() (+2 more)

### Community 4 - "News Editor Blocks"
Cohesion: 0.21
Nodes (20): createCode(), createDivider(), createEmbed(), createHeading(), createImage(), createInfoBox(), createList(), createParagraph() (+12 more)

### Community 5 - "News Editor Selection"
Cohesion: 0.19
Nodes (16): clearFormatting(), execInlineCommand(), findAncestor(), getActiveFormats(), getCurrentLink(), insertLink(), removeLink(), setFontSize() (+8 more)

### Community 6 - "Patient Content"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 7 - "Staff Management"
Cohesion: 0.15
Nodes (10): appendStaffValue(), buildStaffUpdateFormData(), renumberStaffOrder(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit() (+2 more)

### Community 8 - "Account Security (MFA)"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 9 - "Gallery Sections"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 10 - "Client Messages"
Cohesion: 0.18
Nodes (3): handleSelectMessage(), handleUpdateStatus(), syncUpdatedMessage()

### Community 11 - "Block List & Sections"
Cohesion: 0.22
Nodes (7): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading(), nextBlockId()

### Community 12 - "Staff Certifications"
Cohesion: 0.24
Nodes (6): deletePhotoRequest(), fetchPhotos(), handleBatchDelete(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 13 - "Founder Photos"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 14 - "Subcategory Panel"
Cohesion: 0.23
Nodes (4): areLabelsEqual(), handleCreate(), normalizeDraftLabels(), toDraftLabels()

### Community 15 - "Admin Dashboard"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 16 - "Session Management"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 18 - "News Editor & Agents"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 19 - "Image Management"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 20 - "Testimonials"
Cohesion: 0.22
Nodes (2): handleSync(), loadTestimonials()

### Community 22 - "Observability Vitals"
Cohesion: 0.22
Nodes (3): formatMetric(), metricDirection(), statusFromDelta()

### Community 23 - "User Management"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 25 - "Admin Login"
Cohesion: 0.32
Nodes (3): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit()

### Community 26 - "Procedure SEO"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 28 - "Procedures Manager"
Cohesion: 0.29
Nodes (2): _mergeOrderedNames(), normalizeOrderKey()

### Community 29 - "Chatbot Manager"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 30 - "Staff SEO"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 31 - "Price Bulk Ops"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 34 - "Media Uploader"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 36 - "Local SEO Hooks"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 37 - "SEO AI Helpers"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 38 - "Content SEO Panel"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 40 - "Heading Planner"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 41 - "Navigation Access"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 42 - "URL Translations"
Cohesion: 0.5
Nodes (2): rowKey(), saveRow()

### Community 43 - "News Manager"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 48 - "Translation Tests"
Cohesion: 0.6
Nodes (3): renderComponent(), setup(), waitForLoaded()

### Community 49 - "Procedure Context"
Cohesion: 0.6
Nodes (3): useProcedureContext(), useProcedureForm(), useProcedureSeo()

### Community 52 - "Procedure Media"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 54 - "Trace Viewer"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 55 - "SEO Scoring Adapter"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

### Community 57 - "SEO Command Center"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 60 - "News Translation Utils"
Cohesion: 0.83
Nodes (3): buildNewsTranslationStatus(), emptyProgress(), getNewsTranslationTargetLanguages()

### Community 63 - "Price List SEO Config"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 64 - "Analytics Dashboard View"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 65 - "AI Form Fill Button"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Testimonials`** (10 nodes): `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`, `TestimonialsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Procedures Manager`** (8 nodes): `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `_mergeOrderedNames()`, `normalizeOrderKey()`, `ProceduresManager.tsx`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Chatbot Manager`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Price Bulk Ops`** (7 nodes): `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`, `PriceManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Heading Planner`** (6 nodes): `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`, `HeadingPlanner.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `URL Translations`** (5 nodes): `normalizeSlug()`, `rowKey()`, `saveAllChanged()`, `saveRow()`, `UrlTranslationsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `News Manager`** (5 nodes): `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`, `NewsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Procedure Media`** (4 nodes): `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`, `ProcedureMediaManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `SEO Scoring Adapter`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `SEO Command Center`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Price List SEO Config`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Analytics Dashboard View`** (4 nodes): `AnalyticsDashboardView.tsx`, `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AI Form Fill Button`** (3 nodes): `buildAIPayload()`, `handleFill()`, `AIFormFillButton.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `round()` connect `Analytics & Observability` to `Price Management`, `Observability Vitals`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Why does `mapAdditionalCosts()` connect `Price Management` to `Analytics & Observability`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `parseHtmlToBlocks()` (e.g. with `createParagraph()` and `createInfoBox()`) actually correct?**
  _`parseHtmlToBlocks()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `Analytics & Observability` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Procedure Editor` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Price Management` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._