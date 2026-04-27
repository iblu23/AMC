# Graph Report - /home/iblu/AMC/src/components  (2026-04-27)

## Corpus Check
- Large corpus: 403 files · ~335,116 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder, or use --no-semantic to run AST-only.

## Summary
- 1254 nodes · 1118 edges · 55 communities detected
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Observability Dashboard|Observability Dashboard]]
- [[_COMMUNITY_Admin Auth|Admin Auth]]
- [[_COMMUNITY_Procedure Editor|Procedure Editor]]
- [[_COMMUNITY_Pricing Manager|Pricing Manager]]
- [[_COMMUNITY_News Rich Text Editor|News Rich Text Editor]]
- [[_COMMUNITY_Drag & Measure|Drag & Measure]]
- [[_COMMUNITY_Selection & Formatting|Selection & Formatting]]
- [[_COMMUNITY_Patient Content|Patient Content]]
- [[_COMMUNITY_Intersection Observer Mocks|Intersection Observer Mocks]]
- [[_COMMUNITY_Staff Management|Staff Management]]
- [[_COMMUNITY_Price List Search|Price List Search]]
- [[_COMMUNITY_Account Security (2FA)|Account Security (2FA)]]
- [[_COMMUNITY_Price List Sorting|Price List Sorting]]
- [[_COMMUNITY_Gallery Sections|Gallery Sections]]
- [[_COMMUNITY_Structured Sections Editor|Structured Sections Editor]]
- [[_COMMUNITY_Observer Mocks|Observer Mocks]]
- [[_COMMUNITY_Founder Photos|Founder Photos]]
- [[_COMMUNITY_Admin Navigation|Admin Navigation]]
- [[_COMMUNITY_Session Management|Session Management]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 87|Community 87]]
- [[_COMMUNITY_Community 88|Community 88]]
- [[_COMMUNITY_Community 94|Community 94]]
- [[_COMMUNITY_Community 100|Community 100]]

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
  FeaturedProcedures.tsx → medical-travel/ConciergeChat.tsx
- `onPointerDown()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `onPointerUp()` --calls--> `measure()`  [INFERRED]
  observability/Timeline.tsx → medical-travel/ConciergeChat.tsx
- `stripFromPrefix()` --calls--> `t()`  [INFERRED]
  pricing/PhysicianComparison.tsx → medical-travel/phases/RecoveryTimelinePhase.tsx

## Communities

### Community 0 - "Observability Dashboard"
Cohesion: 0.03
Nodes (19): buildForecastComparison(), buildHealthStatuses(), buildKpiCards(), formatDuration(), formatPercent(), alignAttr(), escapeHtml(), serializeBlock() (+11 more)

### Community 1 - "Admin Auth"
Cohesion: 0.05
Nodes (24): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit(), mapReasonToMessage(), handleDelete(), handleExport(), handleSelectMessage(), handleUpdateStatus() (+16 more)

### Community 2 - "Procedure Editor"
Cohesion: 0.06
Nodes (11): createProcedure(), addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData() (+3 more)

### Community 3 - "Pricing Manager"
Cohesion: 0.13
Nodes (16): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), mapAdditionalCosts(), saveDoctorAssignments() (+8 more)

### Community 4 - "News Rich Text Editor"
Cohesion: 0.21
Nodes (20): createCode(), createDivider(), createEmbed(), createHeading(), createImage(), createInfoBox(), createList(), createParagraph() (+12 more)

### Community 5 - "Drag & Measure"
Cohesion: 0.12
Nodes (7): measure(), updateDragConstraints(), handleResize(), layerTop(), onPointerDown(), onPointerUp(), spanKind()

### Community 6 - "Selection & Formatting"
Cohesion: 0.19
Nodes (16): clearFormatting(), execInlineCommand(), findAncestor(), getActiveFormats(), getCurrentLink(), insertLink(), removeLink(), setFontSize() (+8 more)

### Community 7 - "Patient Content"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 8 - "Intersection Observer Mocks"
Cohesion: 0.12
Nodes (4): IntersectionObserverMock, activate(), cleanup(), observeWebVitals()

### Community 9 - "Staff Management"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 10 - "Price List Search"
Cohesion: 0.16
Nodes (6): buildSearchTokens(), loadPriceListTracking(), normalizeSearchText(), trackPriceListConsultationCtaDeferred(), trackPriceListFilterChangeDeferred(), trackPriceListSearchDeferred()

### Community 11 - "Account Security (2FA)"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 12 - "Price List Sorting"
Cohesion: 0.21
Nodes (6): computePopularityScore(), buildScopeBadgeMap(), computeSpreadRatio(), deriveScopeBadge(), deriveScopeBadgeForRow(), resolveScopeBadge()

### Community 13 - "Gallery Sections"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 14 - "Structured Sections Editor"
Cohesion: 0.22
Nodes (7): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading(), nextBlockId()

### Community 15 - "Observer Mocks"
Cohesion: 0.15
Nodes (3): IntersectionObserverMock, ResizeObserverMock, WorkerMock

### Community 16 - "Founder Photos"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 18 - "Admin Navigation"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 19 - "Session Management"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 22 - "Community 22"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (3): formatMetric(), metricDirection(), statusFromDelta()

### Community 26 - "Community 26"
Cohesion: 0.31
Nodes (5): closePhotoViewer(), fetchCertifications(), handleKeyDown(), navigatePhoto(), normalizeCertifications()

### Community 27 - "Community 27"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 29 - "Community 29"
Cohesion: 0.39
Nodes (5): getInitialNews(), getInitialTestimonials(), NewsSection(), resolveBaseUrl(), TestimonialsSection()

### Community 31 - "Community 31"
Cohesion: 0.29
Nodes (3): isProcedureMatchForProblem(), isProcedureMatchForDecisionProblem(), normaliseForMatch()

### Community 32 - "Community 32"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 33 - "Community 33"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 34 - "Community 34"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 35 - "Community 35"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 38 - "Community 38"
Cohesion: 0.43
Nodes (4): getCategoryMetadataEntry(), normalizeSubtitleFreeText(), resolveCategorySubtitle(), shouldPreferFlatHierarchy()

### Community 39 - "Community 39"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 40 - "Community 40"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 41 - "Community 41"
Cohesion: 0.29
Nodes (1): formatDate()

### Community 42 - "Community 42"
Cohesion: 0.47
Nodes (4): handleKeyDown(), measure(), sendMessage(), updateDragConstraints()

### Community 43 - "Community 43"
Cohesion: 0.33
Nodes (1): WebGLErrorBoundary

### Community 44 - "Community 44"
Cohesion: 0.53
Nodes (4): dedupeDoctorsForDisplay(), doctorIdentityKey(), isPriorityDoctor(), normalizeDoctorName()

### Community 46 - "Community 46"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 48 - "Community 48"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 49 - "Community 49"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 50 - "Community 50"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 52 - "Community 52"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 56 - "Community 56"
Cohesion: 0.5
Nodes (2): mapProcedureToTreatment(), textToList()

### Community 59 - "Community 59"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 60 - "Community 60"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 69 - "Community 69"
Cohesion: 0.67
Nodes (2): resolveLocalePrefix(), withLocalePrefix()

### Community 73 - "Community 73"
Cohesion: 0.83
Nodes (3): extractProcedureSupplementaryFields(), normalizeFieldKey(), readMappedField()

### Community 78 - "Community 78"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 80 - "Community 80"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 81 - "Community 81"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

### Community 82 - "Community 82"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 87 - "Community 87"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 88 - "Community 88"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 94 - "Community 94"
Cohesion: 1.0
Nodes (2): SectionIntroBackground(), useDeferredCennikScene()

### Community 100 - "Community 100"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Community 33`** (8 nodes): `ProceduresManager.tsx`, `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 34`** (8 nodes): `ChatbotManager.tsx`, `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 40`** (7 nodes): `PriceManager.tsx`, `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 41`** (7 nodes): `types.ts`, `types.ts`, `formatDate()`, `formatEntityTypeLabel()`, `getDaysInMonth()`, `isDateDisabled()`, `statusColor()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 43`** (6 nodes): `WebGLErrorBoundary.tsx`, `WebGLErrorBoundary`, `.componentDidCatch()`, `.constructor()`, `.getDerivedStateFromError()`, `.render()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 52`** (6 nodes): `HeadingPlanner.tsx`, `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 56`** (5 nodes): `mapProcedureToTreatment()`, `ProcedureModal()`, `resolveLocaleFromPathname()`, `textToList()`, `ProcedureModalBridge.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 60`** (5 nodes): `NewsManager.tsx`, `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 69`** (4 nodes): `ProtectedRoute()`, `resolveLocalePrefix()`, `ProtectedRoute.tsx`, `withLocalePrefix()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 78`** (4 nodes): `ProcedureMediaManager.tsx`, `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 81`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 82`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 87`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 88`** (4 nodes): `AnalyticsDashboardView.tsx`, `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 94`** (3 nodes): `SectionIntroBackground()`, `SectionIntroBackground.tsx`, `useDeferredCennikScene()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 100`** (3 nodes): `AIFormFillButton.tsx`, `buildAIPayload()`, `handleFill()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `round()` connect `Observability Dashboard` to `Pricing Manager`, `Community 23`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Why does `t()` connect `Admin Auth` to `Admin Navigation`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `mapAdditionalCosts()` connect `Pricing Manager` to `Observability Dashboard`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `parseHtmlToBlocks()` (e.g. with `createParagraph()` and `createInfoBox()`) actually correct?**
  _`parseHtmlToBlocks()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 17 inferred relationships involving `t()` (e.g. with `stripFromPrefix()` and `stripFromPrefix()`) actually correct?**
  _`t()` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 13 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Observability Dashboard` be split into smaller, more focused modules?**
  _Cohesion score 0.03 - nodes in this community are weakly interconnected._