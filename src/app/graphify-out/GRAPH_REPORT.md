# Graph Report - .  (2026-05-02)

## Corpus Check
- Large corpus: 465 files · ~152,297 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder, or use --no-semantic to run AST-only.

## Summary
- 892 nodes · 1283 edges · 23 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 165 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Admin API Routes|Admin API Routes]]
- [[_COMMUNITY_Country Markets|Country Markets]]
- [[_COMMUNITY_SEO Command Center|SEO Command Center]]
- [[_COMMUNITY_SEO Config APIs|SEO Config APIs]]
- [[_COMMUNITY_Misc API Routes|Misc API Routes]]
- [[_COMMUNITY_Admin Auth & Data|Admin Auth & Data]]
- [[_COMMUNITY_Admin Auth Helpers|Admin Auth Helpers]]
- [[_COMMUNITY_AI  HuggingFace|AI / HuggingFace]]
- [[_COMMUNITY_Sitemap Generation|Sitemap Generation]]
- [[_COMMUNITY_SEO QA|SEO QA]]
- [[_COMMUNITY_Authorization|Authorization]]
- [[_COMMUNITY_SEO Linking|SEO Linking]]
- [[_COMMUNITY_PriceList Server|PriceList Server]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]

## God Nodes (most connected - your core abstractions)
1. `GETHandler()` - 192 edges
2. `POSTHandler()` - 166 edges
3. `PUTHandler()` - 73 edges
4. `generateMetadata()` - 68 edges
5. `GET()` - 59 edges
6. `DELETEHandler()` - 56 edges
7. `PATCHHandler()` - 27 edges
8. `requireAdminRole()` - 17 edges
9. `requirePermission()` - 14 edges
10. `requireAdmin()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `resolveBaseUrl()` --calls--> `GET()`  [INFERRED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/cennik/page.tsx → app/news-sitemap.xml/route.ts
- `orchestratePriceListDataFetch()` --calls--> `GET()`  [INFERRED]
  /home/iblu/AMC/src/app/[locale]/(marketing)/cennik/_PriceListServer.tsx → app/news-sitemap.xml/route.ts
- `GETHandler()` --calls--> `parseIssues()`  [EXTRACTED]
  app/api/services/[slug]/route.ts → /home/iblu/AMC/src/app/api/translations/[entityType]/[entityId]/route.ts
- `POSTHandler()` --calls--> `getHuggingFaceApiKeys()`  [EXTRACTED]
  app/api/services/route.ts → /home/iblu/AMC/src/app/api/translations/auto-translate/route.ts
- `POSTHandler()` --calls--> `revalidateTranslatedContentLocation()`  [EXTRACTED]
  app/api/services/route.ts → /home/iblu/AMC/src/app/api/translations/auto-translate/route.ts

## Communities

### Community 0 - "Admin API Routes"
Cohesion: 0.02
Nodes (52): toFounderPhotoApiRow(), asRecord(), asString(), buildContextBlock(), buildDigestPayload(), buildPageIndex(), chatbotError(), chatbotSuccess() (+44 more)

### Community 1 - "Country Markets"
Cohesion: 0.02
Nodes (17): applyHreflangOverridesToMetadata(), applyMetaOverrides(), generateMetadata(), getContentLocation(), getLocationBySlug(), getNewsBySlug(), getPatientContentBySlug(), getProcedureBySlug() (+9 more)

### Community 2 - "SEO Command Center"
Cohesion: 0.03
Nodes (32): toPatientContentApiRow(), addDays(), asDateInput(), auditLocale(), buildEmptyAnalyticsPayload(), calculateRetentionByPeriod(), collectEntityHealth(), collectKeywordSources() (+24 more)

### Community 3 - "SEO Config APIs"
Cohesion: 0.04
Nodes (26): requireFounderPhotosManage(), requireImagesManage(), requireNewsManage(), requireProceduresManage(), requireServicesManage(), toApiRow(), DELETEHandler(), extractUserId() (+18 more)

### Community 4 - "Misc API Routes"
Cohesion: 0.05
Nodes (29): updateCurrencyPreferenceAction(), methodNotAllowed(), AdminLoginPage(), ContactPage(), GalleryPage(), ProceduresPage(), buildError(), buildPriceListCacheKey() (+21 more)

### Community 5 - "Admin Auth & Data"
Cohesion: 0.07
Nodes (12): verifyAdminToken(), optionalAuth(), requireAdmin(), requirePriceManage(), toTestimonialApiRow(), hasExplicitPermission(), hasTranslationPermission(), inheritsFromContentPermission() (+4 more)

### Community 6 - "Admin Auth Helpers"
Cohesion: 0.13
Nodes (22): buildAuthorizationResponse(), denyAuthorization(), getAuthToken(), getBearerToken(), getClientIp(), getCookieToken(), getDefaultRoleFailureMessage(), loadActiveAdminUser() (+14 more)

### Community 7 - "AI / HuggingFace"
Cohesion: 0.14
Nodes (25): callHuggingFaceWithRetries(), getConfiguredHfModel(), getHuggingFaceApiKey(), getHuggingFaceApiKeys(), HuggingFaceError, buildAuthorityBlock(), buildPhase3OutputText(), buildPhase4Document() (+17 more)

### Community 8 - "Sitemap Generation"
Cohesion: 0.16
Nodes (19): generateXmlForSegment(), getSegmentCounts(), applySlugTranslations(), buildImageSitemapXml(), buildLocaleSitemapXml(), buildNewsSitemapXml(), buildVideoSitemapXml(), countImageSitemapEntries() (+11 more)

### Community 9 - "SEO QA"
Cohesion: 0.26
Nodes (10): buildLocalizedUrl(), buildSeoQaPayload(), evaluateSsrMetadata(), fetchHtml(), getAiInsights(), isOptionalSchemaError(), normalizePath(), parseBooleanFlag() (+2 more)

### Community 10 - "Authorization"
Cohesion: 0.33
Nodes (6): authorizationError(), authorize(), extractRequestUser(), isRequestUserCandidate(), withAuthorization(), handler()

### Community 11 - "SEO Linking"
Cohesion: 0.39
Nodes (7): buildContentPlanningPayload(), buildSitemapToolingPayload(), deriveClusterArticleUrl(), deriveRelatedProcedureUrl(), normalizeRelativePath(), slugify(), toText()

### Community 12 - "PriceList Server"
Cohesion: 0.57
Nodes (7): hasLikelyDataFetchFailure(), orchestratePriceListDataFetch(), pickFirstPresentSearchParam(), pickFirstSearchParam(), PriceListServer(), runLegacyPath(), runOrchestratorPath()

### Community 14 - "Community 14"
Cohesion: 0.4
Nodes (2): createDefaultBlockContent(), pushTextBlock()

### Community 16 - "Community 16"
Cohesion: 0.6
Nodes (4): pickPreferredGalleryThumbnail(), pickPreferredGalleryUrl(), toGalleryPhotoApiRow(), toGallerySectionApiRow()

### Community 18 - "Community 18"
Cohesion: 0.67
Nodes (2): parseOptionalIntegerField(), resolveUniqueLocationSlug()

### Community 20 - "Community 20"
Cohesion: 0.67
Nodes (2): sanitizeEmailText(), stripControlCharacters()

### Community 21 - "Community 21"
Cohesion: 0.5
Nodes (1): toCsvValue()

### Community 22 - "Community 22"
Cohesion: 0.67
Nodes (2): CountryMarketPage(), getHeading()

### Community 23 - "Community 23"
Cohesion: 1.0
Nodes (2): generateMetadata(), withTimeout()

### Community 26 - "Community 26"
Cohesion: 0.67
Nodes (1): AdminLoading()

### Community 28 - "Community 28"
Cohesion: 1.0
Nodes (2): cleanup(), revealChat()

### Community 29 - "Community 29"
Cohesion: 1.0
Nodes (2): parseList(), StaffModalInterceptPage()

## Knowledge Gaps
- **Thin community `Community 14`** (6 nodes): `page.tsx`, `createDefaultBlockContent()`, `handleFileChange()`, `handleFilesChange()`, `loadExistingArticle()`, `pushTextBlock()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (4 nodes): `route.ts`, `route.ts`, `parseOptionalIntegerField()`, `resolveUniqueLocationSlug()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (4 nodes): `route.ts`, `sanitizeEmailText()`, `stripControlCharacters()`, `writeAuditLog()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (4 nodes): `route.ts`, `route.ts`, `renderPdf()`, `toCsvValue()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (4 nodes): `CountryMarketPage.tsx`, `CountryMarketPage()`, `getHeading()`, `getSummary()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (3 nodes): `generateMetadata()`, `layout.tsx`, `withTimeout()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 26`** (3 nodes): `loading.tsx`, `loading.tsx`, `AdminLoading()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 28`** (3 nodes): `_shell.tsx`, `cleanup()`, `revealChat()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 29`** (3 nodes): `page.tsx`, `parseList()`, `StaffModalInterceptPage()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GETHandler()` connect `SEO Command Center` to `Admin API Routes`, `Country Markets`, `SEO Config APIs`, `Misc API Routes`, `Admin Auth & Data`, `Admin Auth Helpers`, `Sitemap Generation`, `SEO QA`, `Community 16`?**
  _High betweenness centrality (0.276) - this node is a cross-community bridge._
- **Why does `POSTHandler()` connect `Admin API Routes` to `SEO Command Center`, `SEO Config APIs`, `Misc API Routes`, `Admin Auth & Data`, `Admin Auth Helpers`, `AI / HuggingFace`, `Sitemap Generation`, `SEO QA`, `SEO Linking`, `Community 16`?**
  _High betweenness centrality (0.196) - this node is a cross-community bridge._
- **Why does `generateMetadata()` connect `Country Markets` to `Misc API Routes`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Are the 19 inferred relationships involving `GETHandler()` (e.g. with `requirePriceManage()` and `GET()`) actually correct?**
  _`GETHandler()` has 19 INFERRED edges - model-reasoned connections that need verification._
- **Are the 29 inferred relationships involving `POSTHandler()` (e.g. with `requirePriceManage()` and `GET()`) actually correct?**
  _`POSTHandler()` has 29 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `PUTHandler()` (e.g. with `requireImagesManage()` and `isSupportedTranslationEntity()`) actually correct?**
  _`PUTHandler()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `GET()` (e.g. with `buildLocaleSitemapXml()` and `buildVideoSitemapXml()`) actually correct?**
  _`GET()` has 41 INFERRED edges - model-reasoned connections that need verification._