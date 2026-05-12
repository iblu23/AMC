# Phase 5 Premium Currency UX Architecture

## Overview

Phase 5 implements a premium, instantaneous currency switching experience for the AMC luxury medical platform. The architecture prioritizes perceived responsiveness over raw correctness, delivering a sub-100ms currency switch UX.

## Goals Achieved

- ✅ **Instant currency switching** — No spinner-heavy UX
- ✅ **No visible recalculation delay** — Optimistic updates with server confirmation
- ✅ **No blocking API requests** — Fire-and-forget preference sync
- ✅ **Consistent values across tabs/components** — BroadcastChannel multi-tab sync
- ✅ **Server-authoritative prices** — Client only renders, never converts
- ✅ **Revision-aware caching** — Automatic invalidation on FX rate changes

## Architecture Decision Records

### ADR 1: Server-Authoritative Multi-Currency Payloads

**Decision**: Server ships all supported currency prices in the initial payload.

```json
{
  "prices": { "PLN": 499, "EUR": 120, "USD": 131, "GBP": 103 },
  "formatted": { "PLN": "499 zł", "EUR": "€120", "USD": "$131", "GBP": "£103" },
  "fxRevision": "2026-05-12-a4f0b2"
}
```

**Rationale**:
- Eliminates client-side conversion business logic drift
- Ensures all clients see identical prices (deterministic)
- Enables instant currency switching (no calculation delay)
- Prices are pre-formatted by server (locale-aware)

### ADR 2: Optimistic UI Updates

**Decision**: Currency switch is applied immediately in UI, synced asynchronously.

**Pattern**:
```
User clicks EUR
  ↓
UI updates instantly (pending state)
  ↓
Broadcast to other tabs (BroadcastChannel)
  ↓
Fire-and-forget server sync
  ↓
Confirm change (or rollback on error)
```

**Rationale**:
- Perceived performance > actual performance
- LocalStorage is source of truth for immediate availability
- Server sync is non-blocking (best-effort)

### ADR 3: Revision-Aware Cache Invalidation

**Decision**: All cached prices track the FX revision that produced them.

**Invalidation Rules**:
- New FX revision detected → Invalidate all caches with old revision
- SSE `price-list-updated` event with different `fxRevision` → Trigger refresh
- Tab becomes active after background → Check revision, invalidate if stale

## File Structure

```
src/
├── stores/
│   ├── currencyStore.ts           # Core state management (Zustand)
│   ├── __tests__/
│   │   └── currencyStore.test.ts  # 24 test cases
│   └── index.ts                   # Public exports
├── hooks/
│   ├── useExchangeRatesPhase5.ts  # Exchange rates with prefetching
│   └── useMultiCurrencyPrices.ts  # Server-authoritative price fetching
├── components/
│   └── CurrencySelectorPhase5.tsx # Optimistic UI selector
└── app/api/prices/
    └── [entityId]/
        └── multi-currency/
            └── route.ts           # API endpoint for multi-currency payloads
```

## Key Components

### 1. Currency Store (`src/stores/currencyStore.ts`)

**State**:
```typescript
interface CurrencyState {
  currentCurrency: DisplayCurrency;      // Active currency
  pendingCurrency: DisplayCurrency | null; // Optimistic pending
  priceCache: Map<string, CurrencyCacheEntry>; // Entity price cache
  cachedFxRevision: string | null;        // Current FX revision
  prefetchedCurrencies: Set<DisplayCurrency>;
}
```

**Key Features**:
- `setCurrency(currency, { optimistic: true })` — Instant UI update
- `confirmCurrencyChange(currency)` — Persist after server sync
- `handleFxRevisionChange(revision)` — Auto-invalidate stale caches
- `BroadcastChannel` integration for multi-tab sync

### 2. useExchangeRatesPhase5 Hook

**Features**:
- Fetches exchange rates from `/api/exchange-rates`
- Integrates with currencyStore for revision tracking
- Prefetches common currencies (PLN, EUR, USD, GBP) on mount
- SSE-triggered refresh support

**Returns**:
```typescript
{
  rates: ExchangeRatesData;
  effectiveCurrency: DisplayCurrency;  // pending or current
  setCurrency: (currency, options) => void;
  isCurrencySwitching: boolean;
  handleSseUpdate: (payload) => void;
}
```

### 3. CurrencySelectorPhase5 Component

**UX Features**:
- Instant selection feedback (no loading spinner)
- Subtle pulse indicator during optimistic sync
- Quick-access chips for priority currencies (PLN, EUR, USD, GBP)
- Keyboard navigation (Arrow keys, Enter, Escape)
- Portal dropdown option for glassmorphism panels

**Integration**:
```tsx
<CurrencySelectorPhase5
  value={currency}
  onChange={handleCurrencyChange}
  prefetch={true}  // Aggressive prefetching
  portalDropdown={true}  // Avoid glass card clipping
/>
```

### 4. Multi-Currency API Route

**Endpoint**: `GET /api/prices/[entityId]/multi-currency`

**Response**:
```json
{
  "success": true,
  "data": {
    "prices": { "PLN": 499, "EUR": 120, "USD": 131, "GBP": 103 },
    "formatted": { "PLN": "499 zł", "EUR": "€120", "USD": "$131", "GBP": "£103" },
    "fxRevision": "2026-05-12-a4f0b2",
    "basePln": 499
  }
}
```

**Batch Endpoint**: `POST /api/prices/multi-currency/batch`

Request body: `{ entityIds: string[] }` (max 50)

## Testing

### Test Coverage

| Test Suite | Cases | Focus |
|------------|-------|-------|
| Currency Selection | 5 | Optimistic updates, confirmation, reversion |
| Price Cache | 5 | Storage, retrieval, expiration, invalidation |
| Cache Invalidation | 4 | FX revision change, selective invalidation |
| Prefetching | 2 | Mark prefetched, skip duplicates |
| SSE Updates | 2 | Revision-based refresh |
| Persistence | 2 | localStorage hydration/persistence |
| Selectors | 3 | State selection utilities |
| Rapid Switching | 1 | Debounced rapid changes |

### Running Tests

```bash
# Run currency store tests
npm test -- src/stores/__tests__/currencyStore.test.ts

# Run with coverage
npm test -- --coverage src/stores/__tests__/currencyStore.test.ts
```

## Migration Guide

### From Legacy Currency System

1. **Replace hooks**:
   ```diff
   - import { useExchangeRates } from '@/hooks/useExchangeRates';
   + import { useExchangeRates } from '@/hooks/useExchangeRatesPhase5';
   ```

2. **Update components**:
   ```diff
   - import { CurrencySelector } from '@/components/CurrencySelector';
   + import { CurrencySelectorPhase5 } from '@/components/CurrencySelectorPhase5';
   ```

3. **Server integration**:
   - Replace single-currency API calls with multi-currency endpoint
   - Use pre-formatted prices from server (no client formatting)

### Gradual Rollout

1. Feature flag the new selector:
   ```tsx
   const usePhase5Currency = process.env.NEXT_PUBLIC_PHASE5_CURRENCY === 'true';
   
   {usePhase5Currency ? <CurrencySelectorPhase5 /> : <CurrencySelector />}
   ```

2. Monitor metrics:
   - Currency switch latency (target: <100ms)
   - Cache hit rate (target: >80%)
   - FX revision staleness (target: <1%)

## Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Currency switch latency | <100ms | Time from click to UI update |
| Cache hit rate | >80% | Prices served from memory cache |
| Prefetch success rate | >90% | Common currencies prefetched |
| Multi-tab sync latency | <50ms | BroadcastChannel propagation |
| Server sync time | <500ms | Fire-and-forget preference API |

## Security & Compliance

- No PII in currency cache keys or BroadcastChannel messages
- FX rates are public data (NBP source)
- Price cache is per-session (not persisted to localStorage)
- Currency preference stored in localStorage (non-sensitive)

## Known Limitations

1. **BroadcastChannel fallback**: IE11 and older browsers don't support multi-tab sync
2. **LocalStorage quota**: Price cache is memory-only; large price lists may require pagination
3. **Server load**: Multi-currency payloads are larger (5-10 currencies vs 1)

## Future Enhancements

- [ ] SSE streaming for real-time FX updates
- [ ] Service Worker background prefetch
- [ ] Predictive currency selection (ML based on user behavior)
- [ ] Price change animations (morphing numbers)

## Related Documentation

- `src/server/services/exchangeRatesService.ts` — Server-side FX rate management
- `src/server/services/priceListSnapshotService.ts` — Pre-computed price snapshots
- `docs/PERFORMANCE_ORCHESTRATOR_CENNIK_DOCUMENTATION.md` — Performance monitoring
