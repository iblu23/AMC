# Graph Report - /home/iblu/AMC/src/server  (2026-04-27)

## Corpus Check
- 175 files · ~130,262 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1371 nodes · 3097 edges · 33 communities detected
- Extraction: 70% EXTRACTED · 30% INFERRED · 0% AMBIGUOUS · INFERRED: 927 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Auth Security|Auth Security]]
- [[_COMMUNITY_Procedure Pricing|Procedure Pricing]]
- [[_COMMUNITY_Price Catalog|Price Catalog]]
- [[_COMMUNITY_Audit Sanitization|Audit Sanitization]]
- [[_COMMUNITY_Staff Procedures|Staff Procedures]]
- [[_COMMUNITY_Startup Integration|Startup Integration]]
- [[_COMMUNITY_Image Upload|Image Upload]]
- [[_COMMUNITY_Patient Booking|Patient Booking]]
- [[_COMMUNITY_Doctor Prices|Doctor Prices]]
- [[_COMMUNITY_WebAuthn Password|WebAuthn Password]]
- [[_COMMUNITY_Exchange Rates|Exchange Rates]]
- [[_COMMUNITY_News CMS|News CMS]]
- [[_COMMUNITY_Services CRUD|Services CRUD]]
- [[_COMMUNITY_RBAC Modules|RBAC Modules]]
- [[_COMMUNITY_Currency Preferences|Currency Preferences]]
- [[_COMMUNITY_Contact Messages|Contact Messages]]
- [[_COMMUNITY_Location AI|Location AI]]
- [[_COMMUNITY_Content Generation|Content Generation]]
- [[_COMMUNITY_Rate Limiting|Rate Limiting]]
- [[_COMMUNITY_Booking Engine|Booking Engine]]
- [[_COMMUNITY_Google Maps|Google Maps]]
- [[_COMMUNITY_Circuit Breaker|Circuit Breaker]]
- [[_COMMUNITY_Adaptive SLA|Adaptive SLA]]
- [[_COMMUNITY_Cennik Rollout Config|Cennik Rollout Config]]
- [[_COMMUNITY_Latency Profiler|Latency Profiler]]
- [[_COMMUNITY_News Utils|News Utils]]
- [[_COMMUNITY_Startup Validators|Startup Validators]]
- [[_COMMUNITY_Sanitization Utils|Sanitization Utils]]
- [[_COMMUNITY_Env Validation|Env Validation]]
- [[_COMMUNITY_Adaptive Retry|Adaptive Retry]]
- [[_COMMUNITY_Price List Fetch|Price List Fetch]]
- [[_COMMUNITY_S3 Upload|S3 Upload]]
- [[_COMMUNITY_Auth Env Parsing|Auth Env Parsing]]

## God Nodes (most connected - your core abstractions)
1. `now()` - 63 edges
2. `assertSchemaReady()` - 34 edges
3. `handleError()` - 31 edges
4. `getJwtSecret()` - 27 edges
5. `handleControllerError()` - 26 edges
6. `toIsoString()` - 25 edges
7. `getAuthToken()` - 25 edges
8. `loginInService()` - 25 edges
9. `verifyAuthToken()` - 23 edges
10. `updateProcedureInService()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `getCurrentUserInService()` --calls--> `getPermissionsForRole()`  [INFERRED]
  server/services/auth/core/legacy.ts → server/security/rbac.ts
- `isFreshSource()` --calls--> `now()`  [INFERRED]
  server/services/agent-platform/orchestrator.ts → server/security/waf.ts
- `login()` --calls--> `clearFailedAttemptsByIp()`  [INFERRED]
  server/controllers/auth.ts → server/utils/rateLimit.ts
- `createBookingInService()` --calls--> `findActiveServiceById()`  [INFERRED]
  server/services/bookingService.ts → server/repositories/booking.repository.ts
- `createBookingInService()` --calls--> `hasBookingConflict()`  [INFERRED]
  server/services/bookingService.ts → server/repositories/booking.repository.ts

## Communities

### Community 0 - "Auth Security"
Cohesion: 0.04
Nodes (140): clearFailedLoginAttemptsForUser(), countSuperadminUsers(), createAuthSession(), disableTwoFactorForUser(), getAdminSecurityStateById(), getAuthSessionByRefreshHash(), getAuthSessionOverviewForUser(), getAuthSessionTerminationAuditForUser() (+132 more)

### Community 1 - "Procedure Pricing"
Cohesion: 0.03
Nodes (134): verifyTokenFromRequest(), assignProcedureStaff(), buildProcedurePricingResponse(), buildRequestAuditContext(), bulkUpdateProcedurePrices(), calculateProcedurePricingController(), convertAdditionalFields(), convertAdditionalFieldValue() (+126 more)

### Community 2 - "Price Catalog"
Cohesion: 0.04
Nodes (103): recordPriceAuditEntry(), assertSchemaReady(), createPriceManagerAdditionalCostLabel(), createPriceManagerCategory(), createPriceManagerProcedureName(), createPriceManagerSubcategory(), deletePriceManagerCategory(), deletePriceManagerProcedureName() (+95 more)

### Community 3 - "Audit Sanitization"
Cohesion: 0.04
Nodes (70): sanitizeAuditDetail(), sanitizeObject(), scrubStringValue(), futureDate(), buildServiceAccountJwt(), cacheCrux(), cacheToken(), dataCache() (+62 more)

### Community 4 - "Staff Procedures"
Cohesion: 0.04
Nodes (89): findMissingColumns(), listProcedurePriceList(), addBlockedTime(), createStaff(), getStaffById(), getStaffCalendar(), handleStaffError(), listAvailableDates() (+81 more)

### Community 5 - "Startup Integration"
Cohesion: 0.04
Nodes (70): buildStartupChecklist(), getAgentPlatformEnvironment(), getIntegrationStatusByName(), getIntegrationStatuses(), encodeReply(), extractLocaleFromPath(), localeToLanguageName(), normalizeLocale() (+62 more)

### Community 6 - "Image Upload"
Cohesion: 0.07
Nodes (67): abortManagedMultipartUpload(), completeManagedMultipartUpload(), createGalleryCarouselThumbnailBuffer(), createUniqueImageBaseName(), extFromFileName(), extFromMimeType(), getMaxUploadBytes(), getR2Client() (+59 more)

### Community 7 - "Patient Booking"
Cohesion: 0.08
Nodes (52): addPatientBooking(), addPatientCommunication(), createPatient(), getPatient(), handlePatientError(), listPatientBookings(), listPatientCommunications(), listPatients() (+44 more)

### Community 8 - "Doctor Prices"
Cohesion: 0.11
Nodes (39): createProcedureDoctorPrice(), deleteProcedureDoctorPrice(), handleProcedureDoctorPriceError(), listPricingDoctors(), listProcedureDoctorPrices(), assertProcedureDoctorPricingSchemaReady(), buildDoctorOverrideBaseQuery(), createProcedureDoctorPrice() (+31 more)

### Community 9 - "WebAuthn Password"
Cohesion: 0.17
Nodes (40): beginWebauthnAuthentication(), beginWebauthnRegistration(), changePassword(), classifyLoginInternalError(), clearAuthCookies(), deleteAdminUser(), disableTwoFactor(), finishWebauthnAuthentication() (+32 more)

### Community 10 - "Exchange Rates"
Cohesion: 0.1
Nodes (35): getExchangeRates(), handleError(), listExchangeRates(), upsertExchangeRate(), updateExchangeRates(), getExchangeRateSettingsController(), handleError(), insertExchangeRateAuditLog() (+27 more)

### Community 11 - "News CMS"
Cohesion: 0.11
Nodes (30): buildRequestAuditContext(), createNews(), getNewsBySlug(), handleError(), listNews(), parseCreatePayload(), parseFormValue(), parseJsonField() (+22 more)

### Community 12 - "Services CRUD"
Cohesion: 0.11
Nodes (28): createService(), getService(), handleError(), listServiceCategories(), listServices(), parseCreatePayload(), parseFormValue(), parseUpdatePayload() (+20 more)

### Community 13 - "RBAC Modules"
Cohesion: 0.11
Nodes (22): getAccessRow(), getAccessRowsForRole(), getAllModules(), checkModuleAccess(), getModuleRegistryForRole(), assertAtLeast(), assertPermission(), assertSuperAdmin() (+14 more)

### Community 14 - "Currency Preferences"
Cohesion: 0.2
Nodes (17): deriveDefaultCurrency(), getAdminUserId(), getCurrencyPreferenceController(), getRequestId(), recordFallbackAndMaybeEscalate(), setPreferenceCookie(), updateCurrencyPreferenceController(), getCurrencyPreferenceByAdminUserId() (+9 more)

### Community 15 - "Contact Messages"
Cohesion: 0.16
Nodes (18): buildWhereConditions(), countContactMessages(), countUnreadContactMessages(), deleteContactMessage(), findDuplicateContactMessage(), insertContactMessage(), listContactMessages(), updateContactMessageStatus() (+10 more)

### Community 16 - "Location AI"
Cohesion: 0.24
Nodes (16): enqueueLocationAiGeneration(), generateNewsLocationFallback(), generateStaffLocationFallback(), getBlogLocationIntersection(), getIntersectionContent(), getLocationBySlug(), getLocationFaqs(), getLocationHubData() (+8 more)

### Community 17 - "Content Generation"
Cohesion: 0.23
Nodes (18): buildCanonicalUrl(), buildContentVariant(), buildDescriptionVariant(), buildEmptyGenerationReport(), buildRowsForEntityType(), deleteAllGeneratedLocalSeoPages(), emptyByEntityTypeReport(), ensureTargetLocations() (+10 more)

### Community 18 - "Rate Limiting"
Cohesion: 0.3
Nodes (15): checkFixedWindowRateLimit(), checkProgressiveRateLimit(), checkRateLimit(), checkSlidingWindowRateLimit(), checkTokenBucketRateLimit(), clearFailedAttemptsByIp(), isIpLockedOut(), normalizeBurstAllowance() (+7 more)

### Community 19 - "Booking Engine"
Cohesion: 0.17
Nodes (10): createBooking(), findActiveServiceById(), findBookingWithServiceById(), hasBookingConflict(), insertBooking(), BookingDomainError, createBookingInService(), generateBookingReference() (+2 more)

### Community 20 - "Google Maps"
Cohesion: 0.26
Nodes (10): buildMapsDirectionsUrl(), detectImageContentTypeFromBytes(), fetchGoogleMapsDirections(), fetchGoogleMapsRouteEstimate(), fetchGoogleMapsStaticRouteImage(), fetchGoogleMapsStreetViewImage(), formatDurationText(), getSafetyBufferMinutes() (+2 more)

### Community 21 - "Circuit Breaker"
Cohesion: 0.2
Nodes (3): CircuitBreaker, CircuitOpenError, task()

### Community 22 - "Adaptive SLA"
Cohesion: 0.28
Nodes (3): AdaptiveSLA, percentile(), record()

### Community 23 - "Cennik Rollout Config"
Cohesion: 0.54
Nodes (7): bucketOf(), canHonourQueryOverride(), getCennikRolloutConfigSnapshot(), parsePercent(), readEnv(), resolveCennikOrchestratorRollout(), resolveQueryParam()

### Community 24 - "Latency Profiler"
Cohesion: 0.29
Nodes (1): LatencyProfiler

### Community 25 - "News Utils"
Cohesion: 0.5
Nodes (2): stripHtml(), wordCount()

### Community 27 - "Startup Validators"
Cohesion: 0.83
Nodes (3): validateCronSecretConfiguration(), validateRateLimitingConfiguration(), validateSecurityStartupConfiguration()

### Community 28 - "Sanitization Utils"
Cohesion: 0.83
Nodes (3): sanitizeMultilineText(), sanitizeSingleLine(), stripControlCharacters()

### Community 29 - "Env Validation"
Cohesion: 0.67
Nodes (2): runProductionAssertions(), validateEnv()

### Community 30 - "Adaptive Retry"
Cohesion: 0.83
Nodes (3): computeBackoffMs(), executeWithAdaptiveRetry(), sleep()

### Community 31 - "Price List Fetch"
Cohesion: 0.83
Nodes (3): buildPriceListUrl(), fetchCennikDataLegacy(), fetchJson()

### Community 32 - "S3 Upload"
Cohesion: 0.5
Nodes (2): PutObjectCommand, S3Client

### Community 33 - "Auth Env Parsing"
Cohesion: 1.0
Nodes (2): handleInvalidAuthEnv(), parseAuthPositiveIntEnv()

## Knowledge Gaps
- **1 isolated node(s):** `S3Client`
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Latency Profiler`** (8 nodes): `LatencyProfiler`, `.clear()`, `.detectOutliers()`, `.phaseBreakdown()`, `.record()`, `.snapshot()`, `.time()`, `latency-profiler.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `News Utils`** (5 nodes): `stripHtml()`, `toBool()`, `toSlugToken()`, `wordCount()`, `news.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Env Validation`** (4 nodes): `getEnv()`, `runProductionAssertions()`, `validateEnv()`, `env.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `S3 Upload`** (4 nodes): `PutObjectCommand`, `.constructor()`, `S3Client`, `imageUploadProcessing.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Auth Env Parsing`** (3 nodes): `handleInvalidAuthEnv()`, `parseAuthPositiveIntEnv()`, `authEnv.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `now()` connect `Audit Sanitization` to `Auth Security`, `Price Catalog`, `Staff Procedures`, `Startup Integration`, `Image Upload`, `Exchange Rates`, `News CMS`, `Services CRUD`, `Currency Preferences`, `Contact Messages`, `Rate Limiting`, `Booking Engine`, `Circuit Breaker`, `Latency Profiler`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **Why does `orchestrateAgentTask()` connect `Startup Integration` to `Audit Sanitization`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `verifyTokenFromRequest()` connect `Procedure Pricing` to `Auth Security`, `Staff Procedures`, `Image Upload`, `Doctor Prices`, `WebAuthn Password`, `News CMS`, `RBAC Modules`, `Currency Preferences`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 60 inferred relationships involving `now()` (e.g. with `.time()` and `getCennikCacheStatsSnapshot()`) actually correct?**
  _`now()` has 60 INFERRED edges - model-reasoned connections that need verification._
- **Are the 11 inferred relationships involving `assertSchemaReady()` (e.g. with `listPriceEntries()` and `managedReorderCategoryEntries()`) actually correct?**
  _`assertSchemaReady()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 25 inferred relationships involving `getJwtSecret()` (e.g. with `checkJwtSecretAvailability()` and `login()`) actually correct?**
  _`getJwtSecret()` has 25 INFERRED edges - model-reasoned connections that need verification._
- **What connects `S3Client` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._