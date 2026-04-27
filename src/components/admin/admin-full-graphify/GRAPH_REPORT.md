# Graph Report - /home/iblu/AMC/src/components/admin  (2026-04-27)

## Corpus Check
- 59 files · ~77,956 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 373 nodes · 427 edges · 27 communities detected
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 37|Community 37]]

## God Nodes (most connected - your core abstractions)
1. `refreshSecurityState()` - 8 edges
2. `generateSlug()` - 6 edges
3. `createDoctorPriceFormState()` - 6 edges
4. `createBasePricingComponent()` - 5 edges
5. `normalizeSimplifiedPricingConfig()` - 5 edges
6. `createDefaultPricingConfig()` - 5 edges
7. `updateStep()` - 5 edges
8. `regenerateRecoveryCodes()` - 5 edges
9. `disableTwoFactor()` - 5 edges
10. `getProcedureDefaultConfig()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `handleProcedureChange()` --calls--> `buildDisplayPriceText()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/pricingDisplay.ts
- `getProcedureDefaultConfig()` --calls--> `createDefaultPricingConfig()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/ProcedurePricingConfigEditor.tsx
- `getProcedureDefaultConfig()` --calls--> `syncBasePricingConfig()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/ProcedurePricingConfigEditor.tsx
- `createDoctorPriceFormState()` --calls--> `syncBasePricingConfig()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/DoctorPriceOverridesManager.tsx → /home/iblu/AMC/src/components/admin/ProcedurePricingConfigEditor.tsx
- `handlePageChange()` --calls--> `loadImages()`  [INFERRED]
  /home/iblu/AMC/src/components/admin/ProcedureImagePicker.tsx → /home/iblu/AMC/src/components/admin/ImageManager.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (10): addStep(), executeDeleteStep(), generateTempId(), handleImagePickerSelect(), handleStepImageChange(), handleSubmit(), loadData(), removeStepImage() (+2 more)

### Community 1 - "Community 1"
Cohesion: 0.19
Nodes (14): createDoctorPriceFormState(), getProcedureDefaultConfig(), handleProcedureChange(), handleSubmit(), openCreateForm(), openEditForm(), buildDisplayPriceText(), convertFromPlnForDisplay() (+6 more)

### Community 2 - "Community 2"
Cohesion: 0.18
Nodes (11): buildPatientContentHreflangOverrides(), buildPatientContentSchema(), formatJsonForTextarea(), generateSlug(), handleFormatSchemaMarkup(), handleInjectHreflangEverywhere(), handleInjectSchemaMarkup(), handleSave() (+3 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (9): appendStaffValue(), buildStaffUpdateFormData(), extractStaffSchemaMarkup(), handleDelete(), handleEdit(), handleSaveAllChanges(), handleSubmit(), loadStaff() (+1 more)

### Community 4 - "Community 4"
Cohesion: 0.28
Nodes (13): disableTwoFactor(), getMfaActionPayload(), getPrivilegedMfaToken(), handleSubmit(), refreshSecurityState(), refreshTwoFactorStatus(), refreshWebauthnCredentials(), regenerateRecoveryCodes() (+5 more)

### Community 5 - "Community 5"
Cohesion: 0.21
Nodes (6): getErrorMessage(), handleCreateSection(), handleDelete(), handleDragEnd(), handleUpload(), loadSections()

### Community 6 - "Community 6"
Cohesion: 0.18
Nodes (3): handleSelectMessage(), handleUpdateStatus(), syncUpdatedMessage()

### Community 7 - "Community 7"
Cohesion: 0.21
Nodes (4): getErrorMessage(), handleDelete(), handleDragEnd(), handleUpload()

### Community 8 - "Community 8"
Cohesion: 0.25
Nodes (6): buildLocalizedPath(), handleHashChange(), handleLanguageSwitch(), loadClientMessagesUnreadCount(), loadDashboard(), parseTabFromHash()

### Community 9 - "Community 9"
Cohesion: 0.2
Nodes (2): handleSync(), loadTestimonials()

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (5): clearSessionClientData(), handleChannelMessage(), handleStorageMessage(), isAuthorizationError(), verifySession()

### Community 12 - "Community 12"
Cohesion: 0.27
Nodes (5): getErrorMessage(), handleDelete(), loadCategories(), loadImages(), handlePageChange()

### Community 13 - "Community 13"
Cohesion: 0.31
Nodes (6): addCustomSection(), addSectionFromPreset(), buildSection(), commit(), handleMediaUpload(), setSectionUploading()

### Community 14 - "Community 14"
Cohesion: 0.42
Nodes (8): getStepUpToken(), handleCreateUser(), handleDeleteUser(), handleResendVerification(), handleTerminateUserSessions(), handleToggleDetails(), loadUsers(), loadUserSessionOverview()

### Community 15 - "Community 15"
Cohesion: 0.32
Nodes (3): formatLoginInfrastructureError(), getDeviceFingerprint(), handleSubmit()

### Community 16 - "Community 16"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 17 - "Community 17"
Cohesion: 0.29
Nodes (2): mergeOrderedNames(), normalizeOrderKey()

### Community 18 - "Community 18"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 19 - "Community 19"
Cohesion: 0.32
Nodes (3): handleFormatSchemaMarkup(), handleInjectSchemaMarkup(), update()

### Community 20 - "Community 20"
Cohesion: 0.43
Nodes (4): fetchPhotos(), handleDrop(), handlePhotoDelete(), handlePhotoUpload()

### Community 21 - "Community 21"
Cohesion: 0.33
Nodes (2): handleBulkUpdate(), loadData()

### Community 23 - "Community 23"
Cohesion: 0.47
Nodes (3): handleDescUpload(), handleDrop(), handleProfileUpload()

### Community 25 - "Community 25"
Cohesion: 0.6
Nodes (4): handleSubmit(), loadSnapshot(), parseJsonValue(), toErrorMessage()

### Community 27 - "Community 27"
Cohesion: 0.5
Nodes (2): handleVisibilityChange(), refreshNewsList()

### Community 31 - "Community 31"
Cohesion: 0.6
Nodes (4): canViewAdminNavItem(), filterAdminNavItems(), getAllowedRolesForNavItem(), groupAdminNavItems()

### Community 35 - "Community 35"
Cohesion: 0.67
Nodes (2): formatBytes(), ProcedureMediaManager()

### Community 37 - "Community 37"
Cohesion: 1.0
Nodes (2): buildAIPayload(), handleFill()

## Knowledge Gaps
- **Thin community `Community 9`** (11 nodes): `TestimonialsManager.tsx`, `handleDelete()`, `handleEdit()`, `handleNew()`, `handleSaveTotalCount()`, `handleSubmit()`, `handleSync()`, `handleToggleVisibility()`, `handleTranslate()`, `loadSettings()`, `loadTestimonials()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (8 nodes): `ProceduresManager.tsx`, `ensureArray()`, `getProcedureSaveErrorMessage()`, `getReorderErrorMessage()`, `if()`, `mergeOrderedNames()`, `normalizeOrderKey()`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (7 nodes): `PriceManager.tsx`, `handleBulkPriceChange()`, `handleBulkUpdate()`, `handleOpenBulkUpdate()`, `handleSaveExchangeRates()`, `handleSaveRateSettings()`, `loadData()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 27`** (5 nodes): `NewsManager.tsx`, `handleVisibilityChange()`, `hasSeo()`, `refreshNewsList()`, `resolvePreviewImage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (4 nodes): `ProcedureMediaManager.tsx`, `formatBytes()`, `inferUploadMode()`, `ProcedureMediaManager()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 37`** (3 nodes): `buildAIPayload()`, `handleFill()`, `AIFormFillButton.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `buildDefaultProcedureSections()` connect `Community 0` to `Community 13`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createDoctorPriceFormState()` (e.g. with `buildDisplayPriceText()` and `syncBasePricingConfig()`) actually correct?**
  _`createDoctorPriceFormState()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._