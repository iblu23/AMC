# Graph Report - /home/iblu/AMC/src/components/admin/graphify-out  (2026-05-02)

## Corpus Check
- 155 files · ~171,040 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 695 nodes · 731 edges · 41 communities detected
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 61|Community 61]]

## God Nodes (most connected - your core abstractions)
1. `parseHtmlToBlocks()` - 18 edges
2. `execInlineCommand()` - 12 edges
3. `generateBlockId()` - 12 edges
4. `round()` - 11 edges
5. `ProcedureManagerGlassModal` - 11 edges
6. `Accessibility & QA` - 9 edges
7. `refreshSecurityState()` - 8 edges
8. `createDefaultPricingConfig()` - 6 edges
9. `generateSlug()` - 6 edges
10. `createDoctorPriceFormState()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `MedicalUploadProgress()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/MedicalUploadProgress.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `handleProcedureChange()` --calls--> `buildDisplayPriceText()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/pricingDisplay.ts
- `handleSaveTotalCount()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/TestimonialsManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `getBatchUploadStats()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/useBatchUpload.ts → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `NewsArticleEditor()` --calls--> `handleSubmit()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/news-editor/NewsArticleEditor.tsx → /home/iblu/AMC/src/components/admin/AgentPlatformManager.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.04
Nodes (16): buildForecastComparison(), buildHealthStatuses(), buildKpiCards(), formatDuration(), formatPercent(), alignAttr(), escapeHtml(), serializeBlock() (+8 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (10): addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData(), removeStepImage() (+2 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (20): Accessibility & QA, Brand Alignment, Breakpoints, Color Palette, Cross-browser Testing, Dark Mode, Data Integrity, Elevation & Glass (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.21
Nodes (20): createCode(), createDivider(), createEmbed(), createHeading(), createImage(), createInfoBox(), createList(), createParagraph() (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.18
Nodes (15): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), saveDoctorAssignments(), buildDisplayPriceText() (+7 more)

### Community 5 - "Community 5"
Cohesion: 0.19
Nodes (16): clearFormatting(), execInlineCommand(), findAncestor(), getActiveFormats(), getCurrentLink(), insertLink(), removeLink(), setFontSize() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 7 - "Community 7"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 8 - "Community 8"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 10 - "Community 10"
Cohesion: 0.22
Nodes (7): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading(), nextBlockId()

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (3): handleSelectMessage(), handleUpdateStatus(), syncUpdatedMessage()

### Community 12 - "Community 12"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 13 - "Community 13"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 14 - "Community 14"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 15 - "Community 15"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 16 - "Community 16"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (2): handleSync(), loadTestimonials()

### Community 20 - "Community 20"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (2): metricDirection(), statusFromDelta()

### Community 23 - "Community 23"
Cohesion: 0.32
Nodes (3): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit()

### Community 24 - "Community 24"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 25 - "Community 25"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 26 - "Community 26"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 27 - "Community 27"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 28 - "Community 28"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 29 - "Community 29"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 31 - "Community 31"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 33 - "Community 33"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 34 - "Community 34"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 35 - "Community 35"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 37 - "Community 37"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 38 - "Community 38"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 39 - "Community 39"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 50 - "Community 50"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 51 - "Community 51"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

### Community 53 - "Community 53"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 58 - "Community 58"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 59 - "Community 59"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 61 - "Community 61"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **17 isolated node(s):** `Color Palette`, `Typography`, `Spacing`, `Radii`, `Elevation & Glass` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 17`** (10 nodes): `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`, `TestimonialsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (9 nodes): `ObservabilityVitalsDashboard.tsx`, `average()`, `baselineFallback()`, `classifyDevice()`, `histogram()`, `metricDirection()`, `percentile()`, `series()`, `statusFromDelta()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 25`** (8 nodes): `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `ProceduresManager.tsx`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 26`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 29`** (7 nodes): `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`, `PriceManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 37`** (6 nodes): `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`, `HeadingPlanner.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 39`** (5 nodes): `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`, `NewsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 48`** (4 nodes): `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`, `ProcedureMediaManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 51`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 53`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 58`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 59`** (4 nodes): `AnalyticsDashboardView.tsx`, `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 61`** (3 nodes): `buildAIPayload()`, `handleFill()`, `AIFormFillButton.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `saveDoctorAssignments()` connect `Community 4` to `Community 0`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `parseHtmlToBlocks()` (e.g. with `createParagraph()` and `createInfoBox()`) actually correct?**
  _`parseHtmlToBlocks()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Color Palette`, `Typography`, `Spacing` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._