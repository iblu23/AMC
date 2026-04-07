# Unified Observability System - Integration Guide

## Overview

The AMC unified observability system provides a single source of truth for performance metrics, trace correlation, and telemetry across frontend, backend, and optional GPU layers.

**Key Components:**

- **Trace Context** (`src/lib/observability/trace-context.ts`) — W3C trace ID lifecycle management
- **Reporter** (`src/lib/observability/reporter.ts`) — Unified event batching and delivery
- **Web Vitals** (`src/lib/observability/web-vitals.ts`) — Lightweight PerformanceObserver integration
- **Integration** (`src/lib/observability/integration.ts`) — Sentry enrichment and provider wiring
- **Ingest Route** (`src/app/api/telemetry/ingest/route.ts`) — Server-side validation and batching

## Quick Start (5 minutes)

### 1. Enable Environment Variables

Update your `.env.local`:

```env
NEXT_PUBLIC_OBS_ENABLED=1
NEXT_PUBLIC_OBS_SAMPLE_RATE=1.0  # 100% in dev, lower in prod (0.05–0.2)
NEXT_PUBLIC_OBS_LONG_TASKS=1      # Optional: long-task observation
OBS_INGEST_RATE_LIMIT_PER_MINUTE=120  # Per-session rate limit
```

### 2. Wire Root Layout

In `src/app/layout.tsx` or `src/app/providers/index.tsx`:

```typescript
'use client';

import { useEffect } from 'react';
import {
  useUnifiedWebVitals,
  useNavigationTracking,
  useLongTaskObservability,
  initializeObservability,
} from '@/lib/observability';

export function Providers({ children }: { children: React.ReactNode }) {
  // Initialize on mount
  useEffect(() => {
    initializeObservability();
  }, []);

  // Activate Web Vitals tracking
  useUnifiedWebVitals();

  // Track route changes
  useNavigationTracking();

  // Optional: long-task monitoring
  useLongTaskObservability();

  return <>{children}</>;
}
```

### 3. Verify Ingest Endpoint

Test the ingest route with curl:

```bash
curl -X POST http://localhost:3000/api/telemetry/ingest \
  -H 'Content-Type: application/json' \
  -d '{
    "events": [{
      "schemaVersion": "1.0.0",
      "eventType": "web_vital",
      "trace": {
        "traceId": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4",
        "spanId": "a1b2c3d4e5f6a1b2",
        "sessionId": "session-123"
      },
      "context": {
        "routeName": "homepage",
        "routePath": "/",
        "deviceType": "desktop",
        "connectionType": "4g",
        "locale": "en-US",
        "environment": "development"
      },
      "measurements": {
        "value": 1500,
        "rating": "good"
      },
      "timestampUnixMs": '$(date +%s)000'
    }]
  }'
```

Expected response:

```json
{
    "success": true,
    "processed": 1
}
```

## Architecture

### Trace Lifecycle

1. **Session Start** → `getOrCreateSessionId()` persists sessionStorage ID (survives navigation)
2. **Page Load** → `getOrCreateTraceId()` creates 32-char hex trace ID
3. **Soft Navigation** → `startNavigation()` rotates trace ID, preserves session ID
4. **Event Emission** → `reportEvent()` captures trace context and device metadata
5. **Batching** → Queue up to 50 events or 5-second timeout
6. **Delivery** → `navigator.sendBeacon()` (primary) or fetch keepalive (fallback)
7. **Unload Safety** → `beforeunload`/`pagehide` listeners ensure final flush

### Sampling Strategy

Respects `NEXT_PUBLIC_OBS_SAMPLE_RATE` (0.0–1.0):

```typescript
// 5% production sampling uses trace ID hash for determinism
const hash = parseInt(traceId.slice(0, 8), 16) / 0xffffffff;
const sampled = hash < 0.05;
```

Deterministic — same traceId always yields same sampling decision.

### Event Schema

All events conform to [unified-telemetry-event.schema.json](./schemas/unified-telemetry-event.schema.json):

```typescript
interface UnifiedEvent {
    schemaVersion: '1.0.0';
    eventType:
        | 'web_vital'
        | 'react_commit'
        | 'gpu_frame'
        | 'session_score'
        | 'long_task'
        | 'backend_span';
    trace: {
        traceId: string; // 32-char hex
        spanId?: string; // 16-char hex
        sessionId: string; // browser session
        navigationId?: string; // per-page unique ID
        sampled?: boolean; // sampling decision
    };
    context: {
        routeName: string;
        routePath: string;
        deviceType: 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown';
        connectionType: string;
        locale?: string;
        environment: 'development' | 'test' | 'staging' | 'production';
        masked?: boolean; // true for sensitive routes (/auth, /admin, etc)
    };
    measurements: Record<string, unknown>;
    tags?: Record<string, unknown>;
    timestampUnixMs: number;
}
```

## Integration Patterns

### Web Vitals Reporting

Already integrated in `useUnifiedWebVitals()`:

```typescript
// Within PerformanceObserver callbacks:
reportWebVital('LCP', 1500, 'good');
reportWebVital('INP', 120, 'good');
reportWebVital('CLS', 0.05, 'good');
```

### Sentry Enrichment

Call `initSentryTraceEnrichment()` to automatically add trace context to Sentry events:

```typescript
// Error boundaries or exception handlers:
// Sentry.captureException(error);  // Automatically includes traceId, sessionId, etc
```

### React Query Integration

In your QueryClient setup:

```typescript
import { reportEvent } from '@/lib/observability';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            onSuccess: (data, query) => {
                reportEvent('react_query_success', {
                    queryKey: query.queryKey?.[0],
                    duration: Date.now() - query.state.dataUpdatedAt,
                });
            },
        },
    },
});
```

### Long-Task Observation

Automatically observes tasks > 50ms if `NEXT_PUBLIC_OBS_LONG_TASKS=1`:

```typescript
// Manual long-task reporting (if Long Tasks API unavailable):
reportEvent('long_task', {
    duration: 250,
    name: 'heavy-computation',
    startTime: performance.now(),
});
```

## Server-Side Endpoints

### POST /api/telemetry/ingest

**Request:**

```json
{
  "events": [
    { ... UnifiedEvent },
    { ... UnifiedEvent }
  ]
}
```

**Response (200 OK):**

```json
{
    "success": true,
    "processed": 2
}
```

**Response (400 Bad Request):**

```json
{
    "success": false,
    "processed": 0,
    "errors": [{ "index": 0, "message": "Invalid event structure" }]
}
```

**Rate Limiting (429 Too Many Requests):**

```json
{
    "success": false,
    "processed": 0,
    "errors": [{ "index": 0, "message": "Rate limited: too many events" }]
}
```

**Server-Side Enhancement:**

- Validates event schema (schemaVersion, eventType, measurements)
- Masks IPs to first 2 octets (privacy-safe)
- Enriches with `commitSha`, `releaseTag`, `ingestTime`
- Rate-limits per session ID (default 120 events/min)
- Routes to observability backends (Sentry, OpenTelemetry, etc)

## Feature Flags & Safety

| Flag                               | Default | Purpose                             |
| ---------------------------------- | ------- | ----------------------------------- |
| `NEXT_PUBLIC_OBS_ENABLED`          | `1`     | Master on/off for all telemetry     |
| `NEXT_PUBLIC_OBS_SAMPLE_RATE`      | `0.2`   | Trace sampling fraction             |
| `NEXT_PUBLIC_OBS_REACT_PROFILER`   | `0`     | React Profiler (dev-only, 5%)       |
| `NEXT_PUBLIC_OBS_GPU_METRICS`      | `0`     | GPU/Three.js FPS monitoring         |
| `NEXT_PUBLIC_OBS_LONG_TASKS`       | `1`     | Long-task observation (5% CPU)      |
| `OBS_INGEST_RATE_LIMIT_PER_MINUTE` | `120`   | Events/min per session (serverside) |

**Overhead Budget:**

- Web Vitals: ~0.1% CPU
- Trace context: ~0.05% CPU
- Event batching: ~0.3% CPU
- **Total in production (5% sampling):** <0.5% CPU, <2 MB memory

## Dashboards & Analysis

### Dashboards

Pre-built Grafana template: `observability/dashboards/grafana-unified-performance-overview.json`

**Panels:**

1. LCP p75 (target < 2.5s)
2. INP p75 (target < 200ms)
3. React commit p95
4. GPU FPS (if enabled)
5. Backend latency p95
6. Regression signals (sampled traces)
7. Session score distribution
8. Slow trace drill-down

### Baseline Capture & Comparison

```bash
# 1. Capture baseline (fixed emulation, deterministic output)
npm run perf:capture-baseline -- --device Desktop --label "before-refactor"

# 2. Make changes

# 3. Capture after
npm run perf:capture-baseline -- --device Desktop --label "after-refactor"

# 4. Compare (fails on regression >5% LCP P75)
npm run perf:compare-baseline \
  --baseline-before observability/baselines/before-refactor.json \
  --baseline-after observability/baselines/after-refactor.json \
  --threshold 5
```

## Troubleshooting

### Events Not Arriving

1. Check `NEXT_PUBLIC_OBS_ENABLED=1` in browser DevTools (Application > Environment)
2. Check sampling rate: `NEXT_PUBLIC_OBS_SAMPLE_RATE` (default 0.2 = 20%)
3. Verify ingest route exists: `curl localhost:3000/api/telemetry/ingest`
4. Check Network tab for 429 (rate limited) or 500 (server error)

### High Overhead

1. Lower `NEXT_PUBLIC_OBS_SAMPLE_RATE` (e.g., 0.05 for 5% sampling)
2. Disable optional features: `NEXT_PUBLIC_OBS_GPU_METRICS=0`, `NEXT_PUBLIC_OBS_REACT_PROFILER=0`
3. Increase `QUEUE_FLUSH_INTERVAL_MS` in `reporter.ts` (trade-off: delayed reporting)

### Trace ID Not Propagating

1. Ensure `initializeObservability()` is called in layout
2. Check that imports use `src/lib/observability` (not inline implementations)
3. Verify `getTraceHeaders()` is used for outbound fetch/XHR:

```typescript
const headers = {
    ...getTraceHeaders(), // Adds traceparent and x-trace-id headers
};
```

## Next Steps

1. **Integrate with existing analytics:** Wire `WebVitalsMonitor` and `AnalyticsTracker` to call `reportEvent()`
2. **Enable OpenTelemetry backend:** Replace console exporter with OTLP collector
3. **Custom event types:** Extend `UnifiedEventType` for business metrics
4. **Alerting:** Set up Grafana alerts for regression signals or availability drops
5. **BI integration:** Export samples to data warehouse for NPS, funnel, cohort analysis

## References

- Schema: [unified-telemetry-event.schema.json](./schemas/unified-telemetry-event.schema.json)
- Specification: [unified-performance-observability.md](./unified-performance-observability.md)
- W3C Trace Context: [https://www.w3.org/TR/trace-context/](https://www.w3.org/TR/trace-context/)
- OpenTelemetry: [https://opentelemetry.io/docs/](https://opentelemetry.io/docs/)

---

**Version:** 1.0.0  
**Last Updated:** 2026-03-22  
**Responsible Team:** Platform / Observability
