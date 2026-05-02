# Graph Report - .  (2026-05-02)

## Corpus Check
- 177 files · ~237,158 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1389 nodes · 3154 edges · 32 communities detected
- Extraction: 70% EXTRACTED · 30% INFERRED · 0% AMBIGUOUS · INFERRED: 934 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Procedures & Services|Procedures & Services]]
- [[_COMMUNITY_Auth & Security Repository|Auth & Security Repository]]
- [[_COMMUNITY_Price Catalog Repository|Price Catalog Repository]]
- [[_COMMUNITY_Circuit Breaker|Circuit Breaker]]
- [[_COMMUNITY_Staff Service|Staff Service]]
- [[_COMMUNITY_MediaImage Upload|Media/Image Upload]]
- [[_COMMUNITY_Booking Client|Booking Client]]
- [[_COMMUNITY_Patient Management|Patient Management]]
- [[_COMMUNITY_Audit & Environment|Audit & Environment]]
- [[_COMMUNITY_Chatbot Service|Chatbot Service]]
- [[_COMMUNITY_WebAuthn & Auth|WebAuthn & Auth]]
- [[_COMMUNITY_Exchange Rates|Exchange Rates]]
- [[_COMMUNITY_Price Audit|Price Audit]]
- [[_COMMUNITY_Services Management|Services Management]]
- [[_COMMUNITY_News Management|News Management]]
- [[_COMMUNITY_Module Registry|Module Registry]]
- [[_COMMUNITY_WAF & Security|WAF & Security]]
- [[_COMMUNITY_PriceList Observability|PriceList Observability]]
- [[_COMMUNITY_Location AI Content|Location AI Content]]
- [[_COMMUNITY_Currency Preference|Currency Preference]]
- [[_COMMUNITY_Booking Repository|Booking Repository]]
- [[_COMMUNITY_Rate Limiting|Rate Limiting]]
- [[_COMMUNITY_Google Maps Client|Google Maps Client]]
- [[_COMMUNITY_Adaptive SLA|Adaptive SLA]]
- [[_COMMUNITY_Cennik Orchestrator Rollout|Cennik Orchestrator Rollout]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]

## God Nodes (most connected - your core abstractions)
1. `now()` - 63 edges
2. `assertSchemaReady()` - 34 edges
3. `handleError()` - 32 edges
4. `getJwtSecret()` - 27 edges
5. `toIsoString()` - 26 edges
6. `handleControllerError()` - 26 edges
7. `getAuthToken()` - 25 edges
8. `loginInService()` - 25 edges
9. `verifyAuthToken()` - 23 edges
10. `evaluateWafRequest()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `isFreshSource()` --calls--> `now()`  [INFERRED]
  server/services/agent-platform/orchestrator.ts → /home/iblu/AMC/src/server/security/waf.ts
- `getCennikCacheStatsSnapshot()` --calls--> `now()`  [INFERRED]
  server/observability/priceListObservability.ts → /home/iblu/AMC/src/server/security/waf.ts
- `listPriceListInService()` --calls--> `listPriceCatalogEntryTranslations()`  [INFERRED]
  /home/iblu/AMC/src/server/services/proceduresService.ts → server/repositories/procedures.repository.ts
- `getProcedureInService()` --calls--> `listAssignedStaffForProcedure()`  [INFERRED]
  /home/iblu/AMC/src/server/services/proceduresService.ts → server/repositories/procedures.repository.ts
- `getProcedureInService()` --calls--> `listStepTranslations()`  [INFERRED]
  /home/iblu/AMC/src/server/services/proceduresService.ts → server/repositories/procedures.repository.ts

## Communities

### Community 0 - "Procedures & Services"
Cohesion: 0.03
Nodes (151): verifyTokenFromRequest(), generateSlug(), createProcedureDoctorPrice(), deleteProcedureDoctorPrice(), handleProcedureDoctorPriceError(), listPricingDoctors(), listProcedureDoctorPrices(), updateProcedureDoctorPrice() (+143 more)

### Community 1 - "Auth & Security Repository"
Cohesion: 0.04
Nodes (140): clearFailedLoginAttemptsForUser(), countSuperadminUsers(), createAuthSession(), disableTwoFactorForUser(), getAdminSecurityStateById(), getAuthSessionByRefreshHash(), getAuthSessionOverviewForUser(), getAuthSessionTerminationAuditForUser() (+132 more)

### Community 2 - "Price Catalog Repository"
Cohesion: 0.04
Nodes (104): assertSchemaReady(), createPriceManagerAdditionalCostLabel(), createPriceManagerCategory(), createPriceManagerProcedureName(), createPriceManagerSubcategory(), deletePriceManagerCategory(), deletePriceManagerProcedureName(), deletePriceManagerSubcategory() (+96 more)

### Community 3 - "Circuit Breaker"
Cohesion: 0.04
Nodes (41): CircuitBreaker, CircuitOpenError, cacheCrux(), extractMetrics(), fetchCruxRecord(), getCachedCrux(), isCruxConfigured(), parseMetric() (+33 more)

### Community 4 - "Staff Service"
Cohesion: 0.05
Nodes (66): addBlockedTime(), createStaff(), getStaffById(), getStaffCalendar(), handleStaffError(), listAvailableDates(), listAvailableSlots(), listAvailableStaff() (+58 more)

### Community 5 - "Media/Image Upload"
Cohesion: 0.07
Nodes (67): abortManagedMultipartUpload(), completeManagedMultipartUpload(), createGalleryCarouselThumbnailBuffer(), createUniqueImageBaseName(), extFromFileName(), extFromMimeType(), getMaxUploadBytes(), getR2Client() (+59 more)

### Community 6 - "Booking Client"
Cohesion: 0.07
Nodes (55): futureDate(), buildServiceAccountJwt(), cacheToken(), dataCache(), getAccessToken(), getCachedToken(), getFromCache(), inspectUrlIndexStatus() (+47 more)

### Community 7 - "Patient Management"
Cohesion: 0.08
Nodes (52): addPatientBooking(), addPatientCommunication(), createPatient(), getPatient(), handlePatientError(), listPatientBookings(), listPatientCommunications(), listPatients() (+44 more)

### Community 8 - "Audit & Environment"
Cohesion: 0.08
Nodes (41): sanitizeAuditDetail(), sanitizeObject(), scrubStringValue(), buildStartupChecklist(), getAgentPlatformEnvironment(), getIntegrationStatusByName(), getIntegrationStatuses(), callAnthropic() (+33 more)

### Community 9 - "Chatbot Service"
Cohesion: 0.07
Nodes (41): encodeReply(), extractLocaleFromPath(), localeToLanguageName(), normalizeLocale(), persistConversation(), processMessage(), processNewsDraft(), resolveAdminLocale() (+33 more)

### Community 10 - "WebAuthn & Auth"
Cohesion: 0.17
Nodes (40): beginWebauthnAuthentication(), beginWebauthnRegistration(), changePassword(), classifyLoginInternalError(), clearAuthCookies(), deleteAdminUser(), disableTwoFactor(), finishWebauthnAuthentication() (+32 more)

### Community 11 - "Exchange Rates"
Cohesion: 0.1
Nodes (35): getExchangeRates(), handleError(), listExchangeRates(), upsertExchangeRate(), updateExchangeRates(), getExchangeRateSettingsController(), handleError(), insertExchangeRateAuditLog() (+27 more)

### Community 12 - "Price Audit"
Cohesion: 0.13
Nodes (33): recordPriceAuditEntry(), assertProcedureDoctorPricingSchemaReady(), buildDoctorOverrideBaseQuery(), createProcedureDoctorPrice(), deleteProcedureDoctorPrice(), findMissingColumns(), findProcedureDoctorPriceById(), findProcedureDoctorPriceForStaffAndProcedure() (+25 more)

### Community 13 - "Services Management"
Cohesion: 0.11
Nodes (28): createService(), getService(), handleError(), listServiceCategories(), listServices(), parseCreatePayload(), parseFormValue(), parseUpdatePayload() (+20 more)

### Community 14 - "News Management"
Cohesion: 0.11
Nodes (29): buildRequestAuditContext(), createNews(), getNewsBySlug(), handleError(), listNews(), parseCreatePayload(), parseFormValue(), parseJsonField() (+21 more)

### Community 15 - "Module Registry"
Cohesion: 0.11
Nodes (22): getAccessRow(), getAccessRowsForRole(), getAllModules(), checkModuleAccess(), getModuleRegistryForRole(), assertAtLeast(), assertPermission(), assertSuperAdmin() (+14 more)

### Community 16 - "WAF & Security"
Cohesion: 0.16
Nodes (24): checkSlidingWindow(), evaluateBlockedIps(), evaluateBotSignals(), evaluateCloudflareApiRateLimit(), evaluateCsrfBypass(), evaluateEndpointRateLimit(), evaluateGeoBlocking(), evaluateHighRiskCountries() (+16 more)

### Community 17 - "PriceList Observability"
Cohesion: 0.14
Nodes (11): addObservabilityLog(), createTierCounters(), getCennikCacheStatsSnapshot(), recordCacheOutcome(), recordOrchestrationOutcome(), recordRolloutDecision(), recordTierOutcome(), __resetCennikObservabilityCountersForTests() (+3 more)

### Community 18 - "Location AI Content"
Cohesion: 0.24
Nodes (16): enqueueLocationAiGeneration(), generateNewsLocationFallback(), generateStaffLocationFallback(), getBlogLocationIntersection(), getIntersectionContent(), getLocationBySlug(), getLocationFaqs(), getLocationHubData() (+8 more)

### Community 19 - "Currency Preference"
Cohesion: 0.25
Nodes (14): deriveDefaultCurrency(), getAdminUserId(), getCurrencyPreferenceController(), getRequestId(), recordFallbackAndMaybeEscalate(), setPreferenceCookie(), updateCurrencyPreferenceController(), getCurrencyPreferenceByAdminUserId() (+6 more)

### Community 20 - "Booking Repository"
Cohesion: 0.17
Nodes (10): createBooking(), findActiveServiceById(), findBookingWithServiceById(), hasBookingConflict(), insertBooking(), BookingDomainError, createBookingInService(), generateBookingReference() (+2 more)

### Community 21 - "Rate Limiting"
Cohesion: 0.3
Nodes (15): checkFixedWindowRateLimit(), checkProgressiveRateLimit(), checkRateLimit(), checkSlidingWindowRateLimit(), checkTokenBucketRateLimit(), clearFailedAttemptsByIp(), isIpLockedOut(), normalizeBurstAllowance() (+7 more)

### Community 22 - "Google Maps Client"
Cohesion: 0.26
Nodes (10): buildMapsDirectionsUrl(), detectImageContentTypeFromBytes(), fetchGoogleMapsDirections(), fetchGoogleMapsRouteEstimate(), fetchGoogleMapsStaticRouteImage(), fetchGoogleMapsStreetViewImage(), formatDurationText(), getSafetyBufferMinutes() (+2 more)

### Community 23 - "Adaptive SLA"
Cohesion: 0.28
Nodes (3): AdaptiveSLA, percentile(), record()

### Community 24 - "Cennik Orchestrator Rollout"
Cohesion: 0.54
Nodes (7): bucketOf(), canHonourQueryOverride(), getCennikRolloutConfigSnapshot(), parsePercent(), readEnv(), resolveCennikOrchestratorRollout(), resolveQueryParam()

### Community 25 - "Community 25"
Cohesion: 0.5
Nodes (2): stripHtml(), wordCount()

### Community 27 - "Community 27"
Cohesion: 0.83
Nodes (3): validateCronSecretConfiguration(), validateRateLimitingConfiguration(), validateSecurityStartupConfiguration()

### Community 28 - "Community 28"
Cohesion: 0.83
Nodes (3): sanitizeMultilineText(), sanitizeSingleLine(), stripControlCharacters()

### Community 29 - "Community 29"
Cohesion: 0.67
Nodes (2): runProductionAssertions(), validateEnv()

### Community 30 - "Community 30"
Cohesion: 0.83
Nodes (3): computeBackoffMs(), executeWithAdaptiveRetry(), sleep()

### Community 31 - "Community 31"
Cohesion: 0.5
Nodes (2): PutObjectCommand, S3Client

### Community 32 - "Community 32"
Cohesion: 1.0
Nodes (2): handleInvalidAuthEnv(), parseAuthPositiveIntEnv()

## Knowledge Gaps
- **1 isolated node(s):** `S3Client`
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 25`** (5 nodes): `stripHtml()`, `toBool()`, `toSlugToken()`, `wordCount()`, `news.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 29`** (4 nodes): `getEnv()`, `runProductionAssertions()`, `validateEnv()`, `env.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 31`** (4 nodes): `PutObjectCommand`, `.constructor()`, `S3Client`, `imageUploadProcessing.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 32`** (3 nodes): `handleInvalidAuthEnv()`, `parseAuthPositiveIntEnv()`, `authEnv.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `now()` connect `Circuit Breaker` to `Procedures & Services`, `Auth & Security Repository`, `Price Catalog Repository`, `Media/Image Upload`, `Booking Client`, `Audit & Environment`, `Exchange Rates`, `Services Management`, `News Management`, `WAF & Security`, `PriceList Observability`, `Currency Preference`, `Booking Repository`, `Rate Limiting`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **Why does `verifyTokenFromRequest()` connect `Procedures & Services` to `Auth & Security Repository`, `Media/Image Upload`, `WebAuthn & Auth`, `News Management`, `Module Registry`, `Currency Preference`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Why does `toIsoString()` connect `Booking Client` to `Auth & Security Repository`, `Circuit Breaker`, `Staff Service`, `Audit & Environment`, `Exchange Rates`, `News Management`, `PriceList Observability`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Are the 60 inferred relationships involving `now()` (e.g. with `.time()` and `getCennikCacheStatsSnapshot()`) actually correct?**
  _`now()` has 60 INFERRED edges - model-reasoned connections that need verification._
- **Are the 11 inferred relationships involving `assertSchemaReady()` (e.g. with `listPriceEntries()` and `managedReorderCategoryEntries()`) actually correct?**
  _`assertSchemaReady()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 25 inferred relationships involving `getJwtSecret()` (e.g. with `checkJwtSecretAvailability()` and `login()`) actually correct?**
  _`getJwtSecret()` has 25 INFERRED edges - model-reasoned connections that need verification._
- **Are the 25 inferred relationships involving `toIsoString()` (e.g. with `getCennikCacheStatsSnapshot()` and `futureDate()`) actually correct?**
  _`toIsoString()` has 25 INFERRED edges - model-reasoned connections that need verification._