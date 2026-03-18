# Currency Exchange Integration

## Overview

The AMC platform includes a comprehensive currency exchange feature that fetches real-time exchange rates from the NBP (National Bank of Poland) API and integrates them with a frontend currency selector component. This enables international patients to view procedure pricing in their preferred currency.

## Architecture

### Backend Components

| Component                    | Location                                            | Purpose                       |
| ---------------------------- | --------------------------------------------------- | ----------------------------- |
| NBP Exchange Rate Service    | `src/server/services/exchangeRateService.ts`        | Fetches rates from NBP API    |
| Exchange Rates Service       | `src/server/services/exchangeRatesService.ts`       | Manages rates with DB caching |
| Exchange Rate Controllers    | `src/server/controllers/exchangeRates.ts`           | API request handlers          |
| Currency Preferences Service | `src/server/services/currencyPreferencesService.ts` | User currency preferences     |

### Frontend Components

| Component         | Location                              | Purpose                       |
| ----------------- | ------------------------------------- | ----------------------------- |
| Currency Selector | `src/components/CurrencySelector.tsx` | Search-enabled dropdown       |
| Currency Utils    | `src/lib/currency.ts`                 | Formatting and conversion     |
| API Service       | `src/services/api.ts`                 | Currency preference endpoints |

### API Endpoints

| Endpoint                         | Method | Description                    |
| -------------------------------- | ------ | ------------------------------ |
| `/api/exchange-rates`            | GET    | Fetch current exchange rates   |
| `/api/exchange-rates`            | PUT    | Admin: Update rates manually   |
| `/api/exchange-rates/settings`   | GET    | Fetch rate margin settings     |
| `/api/exchange-rates/settings`   | PUT    | Admin: Update margin settings  |
| `/api/user/preferences/currency` | GET    | Get user's currency preference |
| `/api/user/preferences/currency` | PUT    | Set user's currency preference |

## NBP API Integration

### Endpoint

```
GET https://api.nbp.pl/api/exchangerates/tables/A?format=json
```

Uses Table A (average exchange rates) for EUR and USD conversion.

### Caching Strategy

- **Next.js Data Cache**: 1 hour (`revalidate: 3600`)
- **Memory Cache**: 5 minutes TTL
- **Database Fallback**: Stored rates with 12-hour stale threshold

### Error Handling

1. **API Failure**: Returns fallback rates (hardcoded approximations)
2. **Rate Limiting**: Falls back to cached/stored rates
3. **Invalid Response**: Graceful degradation with warning logs

### Rate Conversion

NBP provides rates as PLN per 1 unit of foreign currency:

- Example: 1 EUR = 4.35 PLN

The service converts to multipliers for easy PLN conversion:

- `EUR rate = 1 / 4.35 = 0.2299`

## Supported Currencies

| Code | Name         | Symbol | Region        |
| ---- | ------------ | ------ | ------------- |
| PLN  | Polish Złoty | zł     | Poland        |
| EUR  | Euro         | €      | Eurozone      |
| USD  | US Dollar    | $      | United States |

## Frontend Currency Selector

### Features

- **Search functionality**: Filter currencies by code, name, region, or symbol
- **Visual feedback**: Loading spinners during API calls
- **Keyboard navigation**: Arrow keys, Enter to select, Escape to close
- **Persistence**: LocalStorage for immediate availability, API sync for cross-device
- **Graceful degradation**: Works offline with cached preferences
- **Glassmorphism design**: Follows platform design system

### Usage

```tsx
import { CurrencySelector } from '@/components/CurrencySelector';
import type { DisplayCurrency } from '@/lib/currency';

function PricingPage() {
    const [currency, setCurrency] = useState<DisplayCurrency>('PLN');

    return (
        <CurrencySelector
            value={currency}
            onChange={setCurrency}
            label="Select Currency"
            searchable={true}
        />
    );
}
```

### Hook Usage

```tsx
import { useCurrencySelector } from '@/components/CurrencySelector';

function MyComponent() {
    const { currency, setCurrency, isLoading, error } = useCurrencySelector('PLN');

    if (isLoading) return <Spinner />;
    if (error) return <ErrorMessage />;

    return <div>Current: {currency}</div>;
}
```

## Currency Conversion

### Server-Side Conversion

```typescript
import { convertFromPln } from '@/server/services/exchangeRatesService';

const priceInEur = convertFromPln(1000, 'EUR', ratesSnapshot);
// Returns: 229.90 (with rounding)
```

### Client-Side Formatting

```typescript
import { formatCurrencyValue } from '@/lib/currency';

const formatted = formatCurrencyValue(1234.56, 'EUR');
// Returns: €1,234.56 (uses de-DE locale)
```

## Price Display

### Price List Integration

The `UnifiedPriceList` component automatically converts prices based on user selection:

1. User selects currency from dropdown
2. Preference saved to localStorage (immediate)
3. API call syncs preference (best-effort)
4. Prices re-fetched with new currency parameter

### Fallback Behavior

- **No rates available**: Display in PLN with notice
- **API failure**: Use cached rates or fallback values
- **Invalid selection**: Default to PLN

## Database Schema

### Exchange Rates Table

```sql
CREATE TABLE exchange_rates (
    id SERIAL PRIMARY KEY,
    base_currency VARCHAR(3) DEFAULT 'PLN',
    target_currency VARCHAR(3) NOT NULL,
    rate_value DECIMAL(14,6) NOT NULL,
    source VARCHAR(50),
    fetched_at TIMESTAMP DEFAULT NOW()
);
```

### Currency Preferences Table

```sql
CREATE TABLE currency_display_preferences (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER,
    visitor_token TEXT,
    preferred_currency VARCHAR(3) DEFAULT 'PLN',
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Security Considerations

- **Rate limiting**: Applied to all currency endpoints
- **Input validation**: Zod schemas for all API payloads
- **Admin-only writes**: PUT endpoints require admin authentication
- **PII handling**: Visitor tokens are random UUIDs, not personally identifiable

## Testing

### Unit Tests

| File                                                         | Coverage            |
| ------------------------------------------------------------ | ------------------- |
| `src/lib/__tests__/currency.test.ts`                         | Currency utilities  |
| `src/server/services/__tests__/exchangeRatesService.test.ts` | Rate conversion     |
| `src/server/services/__tests__/exchangeRateService.test.ts`  | NBP API integration |
| `src/components/__tests__/CurrencySelector.test.tsx`         | UI component        |

### Running Tests

```bash
# Run all currency tests
npm test -- --grep "currency"

# Run NBP API tests
npm test -- --grep "NBP API"

# Run component tests
npm test -- --grep "CurrencySelector"
```

## Environment Variables

| Variable                     | Description          | Default           |
| ---------------------------- | -------------------- | ----------------- |
| `EXTERNAL_EXCHANGE_RATE_URL` | Fallback rate API    | `open.er-api.com` |
| `WAF_MODE`                   | Enable rate limiting | `monitor`         |

## Monitoring

- **Sentry**: Error tracking for API failures
- **Logs**: Currency conversion events with rate data
- **Metrics**: Exchange rate staleness indicators

## Troubleshooting

### Common Issues

1. **Stale rates**: Check `fetched_at` in database
2. **API failures**: Verify NBP API accessibility
3. **Conversion mismatch**: Confirm rounding settings match display requirements

### Debug Mode

Enable debug logging:

```typescript
// In development console
localStorage.setItem('debug', 'currency');
```
