# Graph Report - /home/iblu/AMC/src/app/api  (2026-05-02)

## Corpus Check
- 307 files · ~110,296 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 563 nodes · 953 edges · 15 communities detected
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 139 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]

## God Nodes (most connected - your core abstractions)
1. `GETHandler()` - 191 edges
2. `POSTHandler()` - 161 edges
3. `PUTHandler()` - 73 edges
4. `DELETEHandler()` - 55 edges
5. `GET()` - 34 edges
6. `PATCHHandler()` - 27 edges
7. `requireAdminRole()` - 17 edges
8. `requirePermission()` - 14 edges
9. `requireAdmin()` - 11 edges
10. `callHuggingFaceWithRetries()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `GETHandler()` --calls--> `parseIssues()`  [EXTRACTED]
  /home/iblu/AMC/src/app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/translations/[entityType]/[entityId]/route.ts
- `GETHandler()` --calls--> `fetchLegacySectionPhotos()`  [EXTRACTED]
  /home/iblu/AMC/src/app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/gallery-sections/[sectionKey]/photos/route.ts
- `GETHandler()` --calls--> `requirePriceManage()`  [INFERRED]
  /home/iblu/AMC/src/app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/price-management/auth.ts
- `GETHandler()` --calls--> `GET()`  [INFERRED]
  /home/iblu/AMC/src/app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/performance-metrics/route.ts
- `GETHandler()` --calls--> `requireTranslationPermission()`  [INFERRED]
  /home/iblu/AMC/src/app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/translations/rbac.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.03
Nodes (39): addDays(), asDateInput(), auditLocale(), buildEmptyAnalyticsPayload(), buildError(), calculateRetentionByPeriod(), collectEntityHealth(), collectKeywordSources() (+31 more)

### Community 1 - "Community 1"
Cohesion: 0.03
Nodes (35): buildDigestPayload(), buildPageIndex(), chatbotError(), chatbotSuccess(), createPendingApproval(), escapeSqlLike(), escapeSqlStr(), fetchLegacySectionPhotos() (+27 more)

### Community 2 - "Community 2"
Cohesion: 0.04
Nodes (32): pickPreferredGalleryThumbnail(), pickPreferredGalleryUrl(), toApiRow(), toFounderPhotoApiRow(), toGalleryPhotoApiRow(), toGallerySectionApiRow(), toPatientContentApiRow(), DELETEHandler() (+24 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (11): requireAdmin(), requireFounderPhotosManage(), requirePriceManage(), toTestimonialApiRow(), hasExplicitPermission(), hasTranslationPermission(), inheritsFromContentPermission(), isSupportedTranslationEntity() (+3 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (18): verifyAdminToken(), optionalAuth(), methodNotAllowed(), buildPriceListCacheKey(), calculateRelevance(), checkSessionRateLimit(), enrichServerContext(), extractAuditLimit() (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.14
Nodes (25): callHuggingFaceWithRetries(), getConfiguredHfModel(), getHuggingFaceApiKey(), getHuggingFaceApiKeys(), HuggingFaceError, buildAuthorityBlock(), buildPhase3OutputText(), buildPhase4Document() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.16
Nodes (19): buildAuthorizationResponse(), denyAuthorization(), getAuthToken(), getBearerToken(), getClientIp(), getCookieToken(), getDefaultRoleFailureMessage(), loadActiveAdminUser() (+11 more)

### Community 7 - "Community 7"
Cohesion: 0.2
Nodes (7): hasPermission(), requireNewsManage(), requirePermission(), requireProceduresManage(), requireServicesManage(), requireSettingsAdmin(), verifyToken()

### Community 8 - "Community 8"
Cohesion: 0.26
Nodes (11): asRecord(), asString(), buildContextBlock(), generateContentOnlyPrompt(), generatePrompt(), generateStructuredOnlyPrompt(), insightsPrompt(), parseSchemaLike() (+3 more)

### Community 9 - "Community 9"
Cohesion: 0.26
Nodes (10): buildLocalizedUrl(), buildSeoQaPayload(), evaluateSsrMetadata(), fetchHtml(), getAiInsights(), isOptionalSchemaError(), normalizePath(), parseBooleanFlag() (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.33
Nodes (6): authorizationError(), authorize(), extractRequestUser(), isRequestUserCandidate(), withAuthorization(), handler()

### Community 11 - "Community 11"
Cohesion: 0.39
Nodes (7): buildContentPlanningPayload(), buildSitemapToolingPayload(), deriveClusterArticleUrl(), deriveRelatedProcedureUrl(), normalizeRelativePath(), slugify(), toText()

### Community 13 - "Community 13"
Cohesion: 0.67
Nodes (2): parseOptionalIntegerField(), resolveUniqueLocationSlug()

### Community 15 - "Community 15"
Cohesion: 0.67
Nodes (2): sanitizeEmailText(), stripControlCharacters()

### Community 16 - "Community 16"
Cohesion: 0.5
Nodes (1): toCsvValue()

## Knowledge Gaps
- **Thin community `Community 13`** (4 nodes): `route.ts`, `route.ts`, `parseOptionalIntegerField()`, `resolveUniqueLocationSlug()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 15`** (4 nodes): `route.ts`, `sanitizeEmailText()`, `stripControlCharacters()`, `writeAuditLog()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (4 nodes): `route.ts`, `route.ts`, `renderPdf()`, `toCsvValue()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `POSTHandler()` connect `Community 1` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 11`?**
  _High betweenness centrality (0.338) - this node is a cross-community bridge._
- **Why does `GETHandler()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 9`?**
  _High betweenness centrality (0.338) - this node is a cross-community bridge._
- **Why does `GET()` connect `Community 4` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 6`, `Community 7`, `Community 9`, `Community 10`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `GETHandler()` (e.g. with `requirePriceManage()` and `GET()`) actually correct?**
  _`GETHandler()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Are the 24 inferred relationships involving `POSTHandler()` (e.g. with `requirePriceManage()` and `GET()`) actually correct?**
  _`POSTHandler()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `PUTHandler()` (e.g. with `requireImagesManage()` and `isSupportedTranslationEntity()`) actually correct?**
  _`PUTHandler()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `DELETEHandler()` (e.g. with `requirePriceManage()` and `GET()`) actually correct?**
  _`DELETEHandler()` has 16 INFERRED edges - model-reasoned connections that need verification._