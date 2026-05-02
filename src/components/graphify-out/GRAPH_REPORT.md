# Graph Report - .  (2026-05-02)

## Corpus Check
- Large corpus: 415 files · ~410,689 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder, or use --no-semantic to run AST-only.

## Summary
- 1277 nodes · 1140 edges · 56 communities detected
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 65 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Admin Analytics & Observability|Admin Analytics & Observability]]
- [[_COMMUNITY_Admin Login & Auth|Admin Login & Auth]]
- [[_COMMUNITY_Procedure Editor|Procedure Editor]]
- [[_COMMUNITY_Pricing Manager|Pricing Manager]]
- [[_COMMUNITY_News Block Editor|News Block Editor]]
- [[_COMMUNITY_Concierge Chat & Featured|Concierge Chat & Featured]]
- [[_COMMUNITY_Hero Carousel Tests|Hero Carousel Tests]]
- [[_COMMUNITY_Block Editor Selection|Block Editor Selection]]
- [[_COMMUNITY_Patient Content Manager|Patient Content Manager]]
- [[_COMMUNITY_Unified PriceList|Unified PriceList]]
- [[_COMMUNITY_Staff Manager|Staff Manager]]
- [[_COMMUNITY_Account Settings (MFA)|Account Settings (MFA)]]
- [[_COMMUNITY_PriceList ViewModel|PriceList ViewModel]]
- [[_COMMUNITY_Procedure Structured Sections|Procedure Structured Sections]]
- [[_COMMUNITY_Gallery Sections|Gallery Sections]]
- [[_COMMUNITY_Photo Grid Tests|Photo Grid Tests]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 90|Community 90]]
- [[_COMMUNITY_Community 102|Community 102]]

## God Nodes (most connected - your core abstractions)
1. `parseHtmlToBlocks()` - 18 edges
2. `t()` - 18 edges
3. `round()` - 14 edges
4. `execInlineCommand()` - 12 edges
5. `generateBlockId()` - 12 edges
6. `refreshSecurityState()` - 8 edges
7. `createDefaultPricingConfig()` - 6 edges
8. `generateSlug()` - 6 edges
9. `createDoctorPriceFormState()` - 6 edges
10. `IntersectionObserverMock` - 6 edges

## Surprising Connections (you probably didn't know these)
- `stripFromPrefix()` --calls--> `t()`  [INFERRED]
  UnifiedPriceList.tsx → medical-travel/phases/RecoveryTimelinePhase.tsx
- `handleResize()` --calls--> `measure()`  [INFERRED]
  /home/iblu/AMC/src/components/FeaturedProcedures.tsx → medical-travel/ConciergeChat.tsx
- `onPointerDown()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `onPointerUp()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `stripFromPrefix()` --calls--> `t()`  [INFERRED]
  pricing/PhysicianComparison.tsx → medical-travel/phases/RecoveryTimelinePhase.tsx

## Communities

### Community 0 - "Admin Analytics & Observability"
Cohesion: 0.04
Nodes (17): buildForecastComparison(), buildHealthStatuses(), buildKpiCards(), formatDuration(), formatPercent(), alignAttr(), escapeHtml(), serializeBlock() (+9 more)

### Community 1 - "Admin Login & Auth"
Cohesion: 0.06
Nodes (23): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit(), mapReasonToMessage(), handleDelete(), handleExport(), handleSelectMessage(), handleUpdateStatus() (+15 more)

### Community 2 - "Procedure Editor"
Cohesion: 0.06
Nodes (11): createProcedure(), addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData() (+3 more)

### Community 3 - "Pricing Manager"
Cohesion: 0.13
Nodes (16): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), mapAdditionalCosts(), saveDoctorAssignments() (+8 more)

### Community 4 - "News Block Editor"
Cohesion: 0.21
Nodes (20): createCode(), createDivider(), createEmbed(), createHeading(), createImage(), createInfoBox(), createList(), createParagraph() (+12 more)

### Community 5 - "Concierge Chat & Featured"
Cohesion: 0.12
Nodes (7): measure(), updateDragConstraints(), handleResize(), layerTop(), onPointerDown(), onPointerUp(), spanKind()

### Community 6 - "Hero Carousel Tests"
Cohesion: 0.11
Nodes (4): IntersectionObserverMock, activate(), cleanup(), observeWebVitals()

### Community 7 - "Block Editor Selection"
Cohesion: 0.19
Nodes (16): clearFormatting(), execInlineCommand(), findAncestor(), getActiveFormats(), getCurrentLink(), insertLink(), removeLink(), setFontSize() (+8 more)

### Community 8 - "Patient Content Manager"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 9 - "Unified PriceList"
Cohesion: 0.15
Nodes (7): buildSearchTokens(), loadPriceListTracking(), normalizeSearchText(), stripFromPrefix(), trackPriceListConsultationCtaDeferred(), trackPriceListFilterChangeDeferred(), trackPriceListSearchDeferred()

### Community 10 - "Staff Manager"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 11 - "Account Settings (MFA)"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 12 - "PriceList ViewModel"
Cohesion: 0.21
Nodes (6): computePopularityScore(), buildScopeBadgeMap(), computeSpreadRatio(), deriveScopeBadge(), deriveScopeBadgeForRow(), resolveScopeBadge()

### Community 13 - "Procedure Structured Sections"
Cohesion: 0.22
Nodes (7): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading(), nextBlockId()

### Community 14 - "Gallery Sections"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 15 - "Photo Grid Tests"
Cohesion: 0.15
Nodes (3): IntersectionObserverMock, ResizeObserverMock, WorkerMock

### Community 16 - "Community 16"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (4): renderComponent(), setup(), waitForLoaded(), WebGLErrorBoundary

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 20 - "Community 20"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 22 - "Community 22"
Cohesion: 0.22
Nodes (2): handleSync(), loadTestimonials()

### Community 24 - "Community 24"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 25 - "Community 25"
Cohesion: 0.22
Nodes (3): formatMetric(), metricDirection(), statusFromDelta()

### Community 27 - "Community 27"
Cohesion: 0.31
Nodes (5): closePhotoViewer(), fetchCertifications(), handleKeyDown(), navigatePhoto(), normalizeCertifications()

### Community 28 - "Community 28"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 31 - "Community 31"
Cohesion: 0.39
Nodes (5): getInitialNews(), getInitialTestimonials(), NewsSection(), resolveBaseUrl(), TestimonialsSection()

### Community 33 - "Community 33"
Cohesion: 0.29
Nodes (3): isProcedureMatchForProblem(), isProcedureMatchForDecisionProblem(), normaliseForMatch()

### Community 34 - "Community 34"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 36 - "Community 36"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 37 - "Community 37"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 40 - "Community 40"
Cohesion: 0.43
Nodes (4): getCategoryMetadataEntry(), normalizeSubtitleFreeText(), resolveCategorySubtitle(), shouldPreferFlatHierarchy()

### Community 41 - "Community 41"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 42 - "Community 42"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 44 - "Community 44"
Cohesion: 0.29
Nodes (1): formatDate()

### Community 45 - "Community 45"
Cohesion: 0.47
Nodes (4): handleKeyDown(), measure(), sendMessage(), updateDragConstraints()

### Community 46 - "Community 46"
Cohesion: 0.53
Nodes (4): dedupeDoctorsForDisplay(), doctorIdentityKey(), isPriorityDoctor(), normalizeDoctorName()

### Community 48 - "Community 48"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 50 - "Community 50"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 51 - "Community 51"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 52 - "Community 52"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 54 - "Community 54"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 58 - "Community 58"
Cohesion: 0.5
Nodes (2): mapProcedureToTreatment(), textToList()

### Community 61 - "Community 61"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 62 - "Community 62"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 69 - "Community 69"
Cohesion: 0.6
Nodes (3): useProcedureContext(), useProcedureForm(), useProcedureSeo()

### Community 72 - "Community 72"
Cohesion: 0.67
Nodes (2): resolveLocalePrefix(), withLocalePrefix()

### Community 76 - "Community 76"
Cohesion: 0.83
Nodes (3): extractProcedureSupplementaryFields(), normalizeFieldKey(), readMappedField()

### Community 80 - "Community 80"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 82 - "Community 82"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 83 - "Community 83"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

### Community 84 - "Community 84"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 89 - "Community 89"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 90 - "Community 90"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 102 - "Community 102"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Community 22`** (10 nodes): `TestimonialsManager.tsx`, `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (8 nodes): `ProceduresManager.tsx`, `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 36`** (8 nodes): `ChatbotManager.tsx`, `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 42`** (7 nodes): `PriceManager.tsx`, `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 44`** (7 nodes): `types.ts`, `types.ts`, `formatDate()`, `formatEntityTypeLabel()`, `getDaysInMonth()`, `isDateDisabled()`, `statusColor()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 54`** (6 nodes): `HeadingPlanner.tsx`, `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 58`** (5 nodes): `mapProcedureToTreatment()`, `ProcedureModal()`, `resolveLocaleFromPathname()`, `textToList()`, `ProcedureModalBridge.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (5 nodes): `NewsManager.tsx`, `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 72`** (4 nodes): `ProtectedRoute()`, `resolveLocalePrefix()`, `ProtectedRoute.tsx`, `withLocalePrefix()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 80`** (4 nodes): `ProcedureMediaManager.tsx`, `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 83`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 84`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 89`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 90`** (4 nodes): `AnalyticsDashboardView.tsx`, `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 102`** (3 nodes): `AIFormFillButton.tsx`, `buildAIPayload()`, `handleFill()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `round()` connect `Admin Analytics & Observability` to `Community 25`, `Pricing Manager`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Why does `mapAdditionalCosts()` connect `Pricing Manager` to `Admin Analytics & Observability`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `t()` connect `Admin Login & Auth` to `Unified PriceList`, `Community 19`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `parseHtmlToBlocks()` (e.g. with `createParagraph()` and `createInfoBox()`) actually correct?**
  _`parseHtmlToBlocks()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 17 inferred relationships involving `t()` (e.g. with `stripFromPrefix()` and `stripFromPrefix()`) actually correct?**
  _`t()` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 13 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Admin Analytics & Observability` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._