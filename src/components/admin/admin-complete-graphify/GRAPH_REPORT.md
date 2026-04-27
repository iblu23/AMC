# Graph Report - /home/iblu/AMC/src/components/admin  (2026-04-27)

## Corpus Check
- 121 files · ~148,718 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 566 nodes · 580 edges · 36 communities detected
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 19 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 55|Community 55]]

## God Nodes (most connected - your core abstractions)
1. `refreshSecurityState()` - 8 edges
2. `round()` - 8 edges
3. `createDefaultPricingConfig()` - 6 edges
4. `generateSlug()` - 6 edges
5. `createDoctorPriceFormState()` - 6 edges
6. `createBasePricingComponent()` - 5 edges
7. `normalizeSimplifiedPricingConfig()` - 5 edges
8. `syncBasePricingConfig()` - 5 edges
9. `updateStep()` - 5 edges
10. `regenerateRecoveryCodes()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `MedicalUploadProgress()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/MedicalUploadProgress.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `handleSaveTotalCount()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/TestimonialsManager.tsx → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx
- `handleProcedureChange()` --calls--> `buildDisplayPriceText()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/pricingDisplay.ts
- `NewsArticleEditor()` --calls--> `handleSubmit()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/news-editor/NewsArticleEditor.tsx → /home/iblu/AMC/src/components/admin/AgentPlatformManager.tsx
- `getBatchUploadStats()` --calls--> `round()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/useBatchUpload.ts → /home/iblu/AMC/src/components/admin/observability/ObservabilityReactDashboard.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (10): addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData(), removeStepImage() (+2 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (8): MedicalUploadProgress(), ObservabilityGpuDashboard(), round(), formatMetric(), formatMs(), mapAdditionalCosts(), handleSaveTotalCount(), getBatchUploadStats()

### Community 2 - "Community 2"
Cohesion: 0.18
Nodes (15): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), saveDoctorAssignments(), buildDisplayPriceText() (+7 more)

### Community 3 - "Community 3"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 5 - "Community 5"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 6 - "Community 6"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 7 - "Community 7"
Cohesion: 0.18
Nodes (3): handleSelectMessage(), handleUpdateStatus(), syncUpdatedMessage()

### Community 8 - "Community 8"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 9 - "Community 9"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 11 - "Community 11"
Cohesion: 0.25
Nodes (5): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage(), NewsArticleEditor()

### Community 12 - "Community 12"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 13 - "Community 13"
Cohesion: 0.22
Nodes (2): handleSync(), loadTestimonials()

### Community 15 - "Community 15"
Cohesion: 0.31
Nodes (6): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading()

### Community 17 - "Community 17"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (2): metricDirection(), statusFromDelta()

### Community 20 - "Community 20"
Cohesion: 0.32
Nodes (3): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit()

### Community 21 - "Community 21"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 22 - "Community 22"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 23 - "Community 23"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 24 - "Community 24"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 25 - "Community 25"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 26 - "Community 26"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 28 - "Community 28"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 30 - "Community 30"
Cohesion: 0.53
Nodes (4): computeCanonicalFallback(), generatePageSeoWithAi(), stringifyAiJsonPayload(), toAiLang()

### Community 31 - "Community 31"
Cohesion: 0.47
Nodes (3): rowKey(), save(), suggest()

### Community 33 - "Community 33"
Cohesion: 0.4
Nodes (2): addHeading(), generateId()

### Community 34 - "Community 34"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 38 - "Community 38"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 45 - "Community 45"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 47 - "Community 47"
Cohesion: 0.67
Nodes (2): prettyJson(), stringifyAiJsonPayload()

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (2): onHashChange(), parsePanelFromHash()

### Community 52 - "Community 52"
Cohesion: 0.83
Nodes (3): detectApiCalls(), detectDbQueries(), summarize()

### Community 53 - "Community 53"
Cohesion: 0.67
Nodes (2): onKeyDown(), shouldIgnoreShortcut()

### Community 55 - "Community 55"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Community 13`** (10 nodes): `TestimonialsManager.tsx`, `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (9 nodes): `ObservabilityVitalsDashboard.tsx`, `average()`, `baselineFallback()`, `classifyDevice()`, `histogram()`, `metricDirection()`, `percentile()`, `series()`, `statusFromDelta()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (8 nodes): `ProceduresManager.tsx`, `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 26`** (7 nodes): `PriceManager.tsx`, `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 33`** (6 nodes): `addHeading()`, `generateId()`, `hasKeyword()`, `removeHeading()`, `updateHeading()`, `HeadingPlanner.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 34`** (5 nodes): `NewsManager.tsx`, `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 45`** (4 nodes): `ProcedureMediaManager.tsx`, `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 47`** (4 nodes): `PriceListSeoConfig.tsx`, `extractLocale()`, `prettyJson()`, `stringifyAiJsonPayload()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 48`** (4 nodes): `SeoCommandCenter.tsx`, `onHashChange()`, `parsePanelFromHash()`, `setPanelHash()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 53`** (4 nodes): `onKeyDown()`, `shouldIgnoreShortcut()`, `toggleSection()`, `AnalyticsDashboardView.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 55`** (3 nodes): `buildAIPayload()`, `handleFill()`, `AIFormFillButton.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `saveDoctorAssignments()` connect `Community 2` to `Community 1`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `round()` (e.g. with `MedicalUploadProgress()` and `handleSaveTotalCount()`) actually correct?**
  _`round()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `createDefaultPricingConfig()` (e.g. with `getProcedureDefaultConfig()` and `saveDoctorAssignments()`) actually correct?**
  _`createDefaultPricingConfig()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `createDoctorPriceFormState()` (e.g. with `buildDisplayPriceText()` and `syncBasePricingConfig()`) actually correct?**
  _`createDoctorPriceFormState()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._