# Graph Report - /home/iblu/AMC/src/components/admin  (2026-05-02)

## Corpus Check
- 164 files · ~177,721 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 681 nodes · 718 edges · 41 communities detected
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
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 62|Community 62]]

## God Nodes (most connected - your core abstractions)
1. `parseHtmlToBlocks()` - 18 edges
2. `execInlineCommand()` - 12 edges
3. `generateBlockId()` - 12 edges
4. `round()` - 11 edges
5. `refreshSecurityState()` - 8 edges
6. `createDefaultPricingConfig()` - 6 edges
7. `generateSlug()` - 6 edges
8. `createDoctorPriceFormState()` - 6 edges
9. `createBasePricingComponent()` - 5 edges
10. `normalizeSimplifiedPricingConfig()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `mapAdditionalCosts()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/price-manager/PriceManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `MedicalUploadProgress()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/MedicalUploadProgress.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `handleProcedureChange()` --calls--> `buildDisplayPriceText()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/pricingDisplay.ts
- `handleSaveTotalCount()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/TestimonialsManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `getBatchUploadStats()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/useBatchUpload.ts → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (15): buildForecastComparison(), buildHealthStatuses(), buildKpiCards(), formatDuration(), formatPercent(), alignAttr(), escapeHtml(), serializeBlock() (+7 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (10): addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData(), removeStepImage() (+2 more)

### Community 2 - "Community 2"
Cohesion: 0.13
Nodes (16): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), mapAdditionalCosts(), saveDoctorAssignments() (+8 more)

### Community 3 - "Community 3"
Cohesion: 0.21
Nodes (20): createCode(), createDivider(), createEmbed(), createHeading(), createImage(), createInfoBox(), createList(), createParagraph() (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.19
Nodes (16): clearFormatting(), execInlineCommand(), findAncestor(), getActiveFormats(), getCurrentLink(), insertLink(), removeLink(), setFontSize() (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 6 - "Community 6"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 7 - "Community 7"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 9 - "Community 9"
Cohesion: 0.22
Nodes (7): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading(), nextBlockId()

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (3): handleSelectMessage(), handleUpdateStatus(), syncUpdatedMessage()

### Community 11 - "Community 11"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 13 - "Community 13"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 14 - "Community 14"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 15 - "Community 15"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 16 - "Community 16"
Cohesion: 0.22
Nodes (2): handleSync(), loadTestimonials()

### Community 19 - "Community 19"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (2): metricDirection(), statusFromDelta()

### Community 22 - "Community 22"
Cohesion: 0.32
Nodes (3): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit()

### Community 23 - "Community 23"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 24 - "Community 24"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 25 - "Community 25"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 26 - "Community 26"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 27 - "Community 27"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 30 - "Community 30"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 32 - "Community 32"
Cohesion: 0.33
Nodes (3): useLocalSeoData(), useLocalSeoDerivedMetrics(), useLocalSeoFiltersState()

### Community 33 - "Community 33"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 34 - "Community 34"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 36 - "Community 36"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 37 - "Community 37"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 38 - "Community 38"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 45 - "Community 45"
Cohesion: 0.6
Nodes (3): renderComponent(), setup(), waitForLoaded()

### Community 49 - "Community 49"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 51 - "Community 51"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 52 - "Community 52"
Cohesion: 0.67
Nodes (2): buildLocalSeoHreflangSnippet(), getSchemaTypesForEntity()

### Community 54 - "Community 54"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 59 - "Community 59"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 60 - "Community 60"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 62 - "Community 62"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Community 16`** (10 nodes): `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`, `TestimonialsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (9 nodes): `ObservabilityVitalsDashboard.tsx`, `average()`, `baselineFallback()`, `classifyDevice()`, `histogram()`, `metricDirection()`, `percentile()`, `series()`, `statusFromDelta()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (8 nodes): `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `ProceduresManager.tsx`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 25`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 28`** (7 nodes): `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`, `PriceManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 36`** (6 nodes): `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`, `HeadingPlanner.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 38`** (5 nodes): `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`, `NewsManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 49`** (4 nodes): `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`, `ProcedureMediaManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 52`** (4 nodes): `seoScoringAdapter.ts`, `buildLocalSeoHreflangSnippet()`, `getSchemaTypesForEntity()`, `validateLocalSeoSchema()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 54`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 59`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 60`** (4 nodes): `AnalyticsDashboardView.tsx`, `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (3 nodes): `buildAIPayload()`, `handleFill()`, `AIFormFillButton.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `round()` connect `Community 0` to `Community 2`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `mapAdditionalCosts()` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `parseHtmlToBlocks()` (e.g. with `createParagraph()` and `createInfoBox()`) actually correct?**
  _`parseHtmlToBlocks()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._