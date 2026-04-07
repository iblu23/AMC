# Integration Checklist - Phase 7 (Next Steps)

**Objective:** Wire the unified observability reporter into existing application code paths.

## Quick Links

- Observability modules: `src/lib/observability/`
- Integration guide: `observability/README.md`
- Phase 6 summary: `OBSERVABILITY_PHASE_6_SUMMARY.md`
- Ingest endpoint: `src/app/api/telemetry/ingest/route.ts`

---

## Task 1: Wire WebVitalsMonitor Component

**File:** `src/components/performance/WebVitalsMonitor.tsx`

**Current Behavior:** Directly posts to undefined endpoints

**After Integration:**

```typescript
import { reportWebVital } from '@/lib/observability';

// Replace direct fetch/sendBeacon calls with:
reportWebVital('LCP', lcpValue, getRating(lcpValue));
reportWebVital('INP', inpValue, getRating(inpValue));
reportWebVital('CLS', clsValue, getRating(clsValue));
```

**Acceptance Criteria:**

- [ ] Component imports `reportWebVital` from `@/lib/observability`
- [ ] All Web Vitals metrics routed through reporter
- [ ] No direct network calls to `/api/visits` for Web Vitals (keep other analytics separate if needed)
- [ ] Linting passes: `npm run lint`
- [ ] Page loads without errors in DevTools

---

## Task 2: Wire AnalyticsTracker Component

**File:** `src/app/components/AnalyticsTracker.tsx`

**Current Behavior:** Direct beacon posts for visitor tracking and long-task events

**After Integration:**

```typescript
import { reportEvent, getTraceContext } from '@/lib/observability';

// Replace visitor tracking:
reportEvent('session_start', {
    visitorId: uuid(),
    landings: 1,
    referrer: document.referrer,
});

// Long-task events:
reportEvent('long_task', {
    duration: taskDuration,
    name: 'navigation-init',
});
```

**Acceptance Criteria:**

- [ ] Component imports `reportEvent` and `getTraceContext` from observability
- [ ] Visitor session events routed through reporter
- [ ] Long-task events routed through reporter
- [ ] Trace context included in all events (trace ID, session ID)
- [ ] Backwards-compatible: optional fallback if reporter disabled
- [ ] Linting passes: `npm run lint`

---

## Task 3: Sentry Enrichment Integration

**File:** `src/instrumentation-client.ts`

**Current Behavior:** Sentry initializes without trace context enrichment

**After Integration:**

```typescript
import { initSentryTraceEnrichment } from '@/lib/observability';

// In Sentry.init() or beforeSend hook:
Sentry.init({
    // ... existing config
    beforeSend(event, hint) {
        // Initialize enrichment (happens once)
        initSentryTraceEnrichment();

        // Handle event
        return event;
    },
});
```

**Acceptance Criteria:**

- [ ] Sentry events include `trace_id` and `session_id` in context/tags
- [ ] No duplicate enrichment (call `initSentryTraceEnrichment()` once)
- [ ] Errors in Sentry dashboard show correlation with telemetry events
- [ ] Linting passes

---

## Task 4: Root Provider Activation

**File:** `src/app/providers/index.tsx` or similar

**Current Behavior:** No observability hooks initialized

**After Integration:**

```typescript
'use client';

import {
  useUnifiedWebVitals,
  useNavigationTracking,
  useLongTaskObservability,
  initializeObservability,
} from '@/lib/observability';

export function Providers({ children }) {
  // Initialize on mount
  useEffect(() => {
    initializeObservability();
  }, []);

  // Activate collectors
  useUnifiedWebVitals();
  useNavigationTracking();
  useLongTaskObservability(); // optional

  return <>{children}</>;
}
```

**Acceptance Criteria:**

- [ ] Providers component includes observability initialization
- [ ] All collector hooks called
- [ ] No console warnings or errors
- [ ] DevTools confirms Web Vitals sent to `/api/telemetry/ingest`

---

## Task 5: Environment Variable Configuration

**Files:** `.env.local`, `.env.staging`, `.env.production`

**After Integration:**

```env
# Development (100% sampling for testing)
NEXT_PUBLIC_OBS_ENABLED=1
NEXT_PUBLIC_OBS_SAMPLE_RATE=1.0
NEXT_PUBLIC_OBS_LONG_TASKS=1

# Staging (20% sampling)
NEXT_PUBLIC_OBS_ENABLED=1
NEXT_PUBLIC_OBS_SAMPLE_RATE=0.2

# Production (5% sampling, conservative overhead)
NEXT_PUBLIC_OBS_ENABLED=1
NEXT_PUBLIC_OBS_SAMPLE_RATE=0.05
```

**Acceptance Criteria:**

- [ ] Environment variables set in `.env.local`
- [ ] Vercel environment variables configured (staging + production)
- [ ] Sampling rate respected (check Network tab for sampled traces)

---

## Testing Checklist

### Manual Testing (5 min)

```bash
# 1. Check environment is configured
echo $NEXT_PUBLIC_OBS_ENABLED  # should be 1
echo $NEXT_PUBLIC_OBS_SAMPLE_RATE  # should be number 0-1

# 2. Start dev server
npm run dev

# 3. Open DevTools > Network tab
# 4. Navigate to homepage
# 5. Look for requests to /api/telemetry/ingest
# 6. Verify request payload has valid events
```

### API Testing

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
        "sessionId": "test-session"
      },
      "context": {
        "routeName": "test",
        "routePath": "/test",
        "deviceType": "desktop",
        "connectionType": "4g",
        "environment": "development"
      },
      "measurements": {"value": 1500},
      "timestampUnixMs": '$(date +%s)000'
    }]
  }'
# Expected: {"success": true, "processed": 1}
```

### Linting & Build

```bash
npm run lint          # 0 errors
npm run typecheck     # 0 errors
npm run build         # success
```

---

## Rollback Plan (if needed)

1. **Feature Flag:** Set `NEXT_PUBLIC_OBS_ENABLED=0` in environment
2. **Sentry Impact:** Events still captured, just missing trace context
3. **Data Loss:** None—all events already batched and sent before disable
4. **Revert Timeline:** <5 minutes (env var change only)

---

## Success Metrics

After integration is complete, you should see:

1. ✅ Web Vitals data flowing to `/api/telemetry/ingest`
2. ✅ Events batched (50 events or 5-second timeout)
3. ✅ Sentry errors enriched with traceId and sessionId
4. ✅ Network overhead < 0.5% CPU, < 2 MB memory
5. ✅ No console errors or warnings
6. ✅ Sampling rate respected (5% in prod, higher in dev)

---

## References

- **Observability Guide:** `observability/README.md`
- **API Schema:** `observability/schemas/unified-telemetry-event.schema.json`
- **Specification:** `ai-docs/observability/unified-performance-observability.md`
- **W3C Trace Context:** https://www.w3.org/TR/trace-context/

---

**Phase 6 Completed:** 2026-03-22  
**Phase 7 Owner:** [Your Name Here]  
**Estimated Duration:** 2-4 hours (5 tasks × 30-50 minutes each)
