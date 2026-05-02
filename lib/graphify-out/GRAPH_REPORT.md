# Graph Report - .  (2026-05-02)

## Corpus Check
- Corpus is ~1,759 words - fits in a single context window. You may not need a graph.

## Summary
- 30 nodes · 57 edges · 5 communities detected
- Extraction: 75% EXTRACTED · 25% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Tracing Utilities|Tracing Utilities]]
- [[_COMMUNITY_Initialization|Initialization]]
- [[_COMMUNITY_Store State|Store State]]
- [[_COMMUNITY_Store + Tracing Integration|Store + Tracing Integration]]
- [[_COMMUNITY_Store Creation|Store Creation]]

## God Nodes (most connected - your core abstractions)
1. `getOrCreateObservabilityStore()` - 8 edges
2. `initializeObservability()` - 8 edges
3. `generateSpanId()` - 6 edges
4. `makeSession()` - 6 edges
5. `now()` - 5 edges
6. `startSpan()` - 5 edges
7. `pushMetric()` - 4 edges
8. `randomHex()` - 4 edges
9. `getTraceContextHeaders()` - 4 edges
10. `endSpan()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `endSpan()` --calls--> `now()`  [INFERRED]
  /home/iblu/AMC/lib/observability/tracing.ts → /home/iblu/AMC/lib/observability/store.ts
- `makeSession()` --calls--> `now()`  [INFERRED]
  /home/iblu/AMC/lib/observability/init.ts → /home/iblu/AMC/lib/observability/store.ts
- `getTraceContextHeaders()` --calls--> `getOrCreateObservabilityStore()`  [INFERRED]
  /home/iblu/AMC/lib/observability/tracing.ts → /home/iblu/AMC/lib/observability/store.ts
- `startSpan()` --calls--> `getOrCreateObservabilityStore()`  [INFERRED]
  /home/iblu/AMC/lib/observability/tracing.ts → /home/iblu/AMC/lib/observability/store.ts
- `initializeObservability()` --calls--> `getOrCreateObservabilityStore()`  [INFERRED]
  /home/iblu/AMC/lib/observability/init.ts → /home/iblu/AMC/lib/observability/store.ts

## Communities

### Community 0 - "Tracing Utilities"
Cohesion: 0.42
Nodes (8): now(), generateSpanId(), generateTraceId(), getTraceContextHeaders(), propagateOpenTelemetryContext(), randomHex(), startSpan(), toTraceParent()

### Community 1 - "Initialization"
Cohesion: 0.46
Nodes (7): hashTrace(), initializeObservability(), makeSession(), parseBoolean(), parseSampleRate(), patchHistory(), shouldSample()

### Community 2 - "Store State"
Cohesion: 0.4
Nodes (2): safeConnection(), safeNetworkInfo()

### Community 3 - "Store + Tracing Integration"
Cohesion: 0.67
Nodes (4): getOrCreateObservabilityStore(), pushMetric(), useObservabilityStore(), endSpan()

### Community 4 - "Store Creation"
Cohesion: 1.0
Nodes (2): createBaseState(), createObservabilityStore()

## Knowledge Gaps
- **Thin community `Store State`** (6 nodes): `currentRoute()`, `ObservabilityProvider()`, `safeConnection()`, `safeDeviceInfo()`, `safeNetworkInfo()`, `store.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Store Creation`** (2 nodes): `createBaseState()`, `createObservabilityStore()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getOrCreateObservabilityStore()` connect `Store + Tracing Integration` to `Tracing Utilities`, `Initialization`, `Store State`, `Store Creation`?**
  _High betweenness centrality (0.288) - this node is a cross-community bridge._
- **Why does `initializeObservability()` connect `Initialization` to `Tracing Utilities`, `Store + Tracing Integration`?**
  _High betweenness centrality (0.265) - this node is a cross-community bridge._
- **Why does `now()` connect `Tracing Utilities` to `Initialization`, `Store State`, `Store + Tracing Integration`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `getOrCreateObservabilityStore()` (e.g. with `getTraceContextHeaders()` and `startSpan()`) actually correct?**
  _`getOrCreateObservabilityStore()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `initializeObservability()` (e.g. with `getOrCreateObservabilityStore()` and `generateSpanId()`) actually correct?**
  _`initializeObservability()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `generateSpanId()` (e.g. with `makeSession()` and `initializeObservability()`) actually correct?**
  _`generateSpanId()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `makeSession()` (e.g. with `generateTraceId()` and `now()`) actually correct?**
  _`makeSession()` has 3 INFERRED edges - model-reasoned connections that need verification._