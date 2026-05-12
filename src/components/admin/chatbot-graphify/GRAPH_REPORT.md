# Graph Report - /tmp/chatbot-graphify-input  (2026-05-12)

## Corpus Check
- Corpus is ~14,096 words - fits in a single context window. You may not need a graph.

## Summary
- 81 nodes · 123 edges · 8 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Context Provider|Context Provider]]
- [[_COMMUNITY_Chatbot Service|Chatbot Service]]
- [[_COMMUNITY_API Routes|API Routes]]
- [[_COMMUNITY_Admin Manager|Admin Manager]]
- [[_COMMUNITY_Chat Widget|Chat Widget]]
- [[_COMMUNITY_News Draft Parser|News Draft Parser]]
- [[_COMMUNITY_Provider Client|Provider Client]]
- [[_COMMUNITY_Message Routes|Message Routes]]

## God Nodes (most connected - your core abstractions)
1. `getClinicContext()` - 12 edges
2. `processMessage()` - 10 edges
3. `POSTHandler()` - 8 edges
4. `PUTHandler()` - 7 edges
5. `GETHandler()` - 6 edges
6. `resolveParams()` - 5 edges
7. `processNewsDraft()` - 5 edges
8. `verifyAdmin()` - 5 edges
9. `createFallbackNewsDraft()` - 4 edges
10. `repairNewsDraftWithModel()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `PUTHandler()` --calls--> `update()`  [INFERRED]
  /tmp/chatbot-graphify-input/chatbot/config/route.ts → /tmp/chatbot-graphify-input/ChatWidget.tsx
- `resolveParams()` --calls--> `resolveModelForProvider()`  [INFERRED]
  /tmp/chatbot-graphify-input/chatbot/chatbotService.ts → /tmp/chatbot-graphify-input/chatbot/providerClient.ts
- `processMessage()` --calls--> `callProviderWithKeyRotation()`  [INFERRED]
  /tmp/chatbot-graphify-input/chatbot/chatbotService.ts → /tmp/chatbot-graphify-input/chatbot/providerClient.ts
- `processMessage()` --calls--> `getClinicContext()`  [INFERRED]
  /tmp/chatbot-graphify-input/chatbot/chatbotService.ts → /tmp/chatbot-graphify-input/chatbot/contextProvider.ts
- `processNewsDraft()` --calls--> `repairNewsDraftWithModel()`  [INFERRED]
  /tmp/chatbot-graphify-input/chatbot/chatbotService.ts → /tmp/chatbot-graphify-input/chatbot/newsDraftParser.ts

## Communities

### Community 0 - "Context Provider"
Cohesion: 0.27
Nodes (13): fetchClinicInfo(), fetchDetailedProcedureContext(), fetchDoctorPricingContext(), fetchDoctorProcedureAssignments(), fetchPriceCatalogContext(), fetchProcedureContext(), fetchProcedureTreatmentsContext(), fetchServiceContext() (+5 more)

### Community 1 - "Chatbot Service"
Cohesion: 0.3
Nodes (10): encodeReply(), extractLocaleFromPath(), localeToLanguageName(), normalizeLocale(), persistConversation(), processMessage(), resolveAdminLocale(), resolveParams() (+2 more)

### Community 2 - "API Routes"
Cohesion: 0.35
Nodes (8): getChatbotConfig(), asFiniteNumber(), asSafeString(), DELETEHandler(), GETHandler(), maskKey(), PUTHandler(), verifyAdmin()

### Community 3 - "Admin Manager"
Cohesion: 0.29
Nodes (2): handleSave(), isChatbotConfigPayload()

### Community 4 - "Chat Widget"
Cohesion: 0.32
Nodes (5): handleKeyDown(), measure(), sendMessage(), update(), updateDragConstraints()

### Community 5 - "News Draft Parser"
Cohesion: 0.43
Nodes (7): processNewsDraft(), createFallbackNewsDraft(), extractBalancedJsonSegment(), extractJsonObject(), extractJsonStringField(), parseNewsDraft(), stripCodeFences()

### Community 6 - "Provider Client"
Cohesion: 0.4
Nodes (5): repairNewsDraftWithModel(), callHuggingFaceChat(), callProviderWithKeyRotation(), getHuggingFaceKeys(), resolveModelForProvider()

### Community 7 - "Message Routes"
Cohesion: 0.73
Nodes (5): chatbotError(), chatbotSuccess(), isAdminRequest(), POSTHandler(), withChatbotSecurityHeaders()

## Knowledge Gaps
- **Thin community `Admin Manager`** (8 nodes): `handleClearConversations()`, `handleResetAssistantPrompt()`, `handleResetPrompt()`, `handleSave()`, `handleTestResponse()`, `isChatbotConfigPayload()`, `loadConversations()`, `ChatbotManager.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `processMessage()` connect `Chatbot Service` to `Context Provider`, `News Draft Parser`, `Provider Client`, `Message Routes`?**
  _High betweenness centrality (0.311) - this node is a cross-community bridge._
- **Why does `getChatbotConfig()` connect `API Routes` to `Chatbot Service`, `Message Routes`?**
  _High betweenness centrality (0.268) - this node is a cross-community bridge._
- **Why does `getClinicContext()` connect `Context Provider` to `Chatbot Service`?**
  _High betweenness centrality (0.217) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `processMessage()` (e.g. with `getClinicContext()` and `getHuggingFaceKeys()`) actually correct?**
  _`processMessage()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `POSTHandler()` (e.g. with `getChatbotConfig()` and `getHuggingFaceKeys()`) actually correct?**
  _`POSTHandler()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `PUTHandler()` (e.g. with `getChatbotConfig()` and `update()`) actually correct?**
  _`PUTHandler()` has 2 INFERRED edges - model-reasoned connections that need verification._