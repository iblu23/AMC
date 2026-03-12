import { query } from '@/db/drizzle';
import {
    getFixedExchangeRatesSnapshot,
    type FixedExchangeRatesSnapshot,
} from '@/lib/fixedExchangeRates';

type TargetCurrency = 'EUR' | 'USD';

/**
 * Exchange rates service that reads from database first, falls back to hardcoded values.
 * Admin can update rates via the admin dashboard.
 */

// In-memory cache for database rates
let _dbRatesCache: {
    expiresAt: number;
    data: { eur: number; usd: number; updatedAt: string } | null;
} | null = null;
const CACHE_TTL_MS = 60 * 1000; // 1 minute cache

interface DbExchangeRateRow {
    target_currency: string;
    rate_value: number;
    updated_at: string;
}

async function fetchRatesFromDatabase(): Promise<{
    eur: number;
    usd: number;
    updatedAt: string;
} | null> {
    // Check cache first
    if (_dbRatesCache && Date.now() < _dbRatesCache.expiresAt) {
        return _dbRatesCache.data;
    }

    try {
        const { rows } = await query<DbExchangeRateRow>(
            `SELECT target_currency, rate_value::float8 as rate_value, updated_at 
             FROM exchange_rates 
             WHERE base_currency = 'PLN' 
             AND target_currency IN ('EUR', 'USD')
             ORDER BY target_currency`
        );

        if (rows.length < 2) {
            _dbRatesCache = { expiresAt: Date.now() + CACHE_TTL_MS, data: null };
            return null;
        }

        const eurRow = rows.find((r) => r.target_currency === 'EUR');
        const usdRow = rows.find((r) => r.target_currency === 'USD');

        if (!eurRow || !usdRow) {
            _dbRatesCache = { expiresAt: Date.now() + CACHE_TTL_MS, data: null };
            return null;
        }

        const result = {
            eur: eurRow.rate_value,
            usd: usdRow.rate_value,
            updatedAt:
                eurRow.updated_at > usdRow.updated_at ? eurRow.updated_at : usdRow.updated_at,
        };

        _dbRatesCache = { expiresAt: Date.now() + CACHE_TTL_MS, data: result };
        return result;
    } catch {
        // Database not available or table doesn't exist
        return null;
    }
}

function clearDbCache() {
    _dbRatesCache = null;
}

export interface ExchangeRatesSnapshot extends FixedExchangeRatesSnapshot {}

/**
 * Get current exchange rates - reads from database first, falls back to hardcoded
 */
export async function getCurrentExchangeRates(_options?: {
    forceExternalRefresh?: boolean;
    allowExternalRefresh?: boolean;
}): Promise<ExchangeRatesSnapshot> {
    // Try database first
    const dbRates = await fetchRatesFromDatabase();

    const fixedRates = getFixedExchangeRatesSnapshot();

    if (dbRates) {
        return {
            baseCurrency: 'PLN',
            rates: {
                PLN: 1,
                EUR: dbRates.eur,
                USD: dbRates.usd,
            },
            effectiveRates: {
                PLN: 1,
                EUR: dbRates.eur,
                USD: dbRates.usd,
            },
            settings: fixedRates.settings,
            fetchedAt: dbRates.updatedAt,
            source: 'database-admin',
            stale: false,
        };
    }

    // Fall back to hardcoded
    return fixedRates;
}

/**
 * Save exchange rates to database (admin function)
 */
export async function saveExchangeRates(input: {
    eur: number;
    usd: number;
    updatedBy?: number | null;
}): Promise<ExchangeRatesSnapshot> {
    const timestamp = new Date().toISOString();

    // Save EUR rate
    await query(
        `INSERT INTO exchange_rates (base_currency, target_currency, rate_value, source, updated_by, fetched_at, created_at, updated_at)
         VALUES ('PLN', 'EUR', $1, 'admin-manual', $2, $3, $3, $3)
         ON CONFLICT (base_currency, target_currency)
         DO UPDATE SET rate_value = EXCLUDED.rate_value, source = EXCLUDED.source, updated_by = EXCLUDED.updated_by, fetched_at = EXCLUDED.fetched_at, updated_at = EXCLUDED.updated_at`,
        [input.eur, input.updatedBy ?? null, timestamp]
    );

    // Save USD rate
    await query(
        `INSERT INTO exchange_rates (base_currency, target_currency, rate_value, source, updated_by, fetched_at, created_at, updated_at)
         VALUES ('PLN', 'USD', $1, 'admin-manual', $2, $3, $3, $3)
         ON CONFLICT (base_currency, target_currency)
         DO UPDATE SET rate_value = EXCLUDED.rate_value, source = EXCLUDED.source, updated_by = EXCLUDED.updated_by, fetched_at = EXCLUDED.fetched_at, updated_at = EXCLUDED.updated_at`,
        [input.usd, input.updatedBy ?? null, timestamp]
    );

    // Clear cache and return new values
    clearDbCache();

    return getCurrentExchangeRates();
}

/**
 * Convert PLN amount to target currency using fixed rates
 */
export function convertFromPln(
    amountPln: number,
    currency: 'PLN' | TargetCurrency,
    _rates: ExchangeRatesSnapshot
): number | null {
    if (currency === 'PLN') return amountPln;

    const rates = getFixedExchangeRatesSnapshot();
    const rate = rates.effectiveRates[currency];

    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = rates.settings?.[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;

    return roundAmount(amountPln * rate, roundingMode, roundingIncrement);
}

function roundAmount(
    amount: number,
    roundingMode: 'HALF_UP' | 'UP' | 'DOWN',
    roundingIncrement: number
): number {
    const increment = roundingIncrement > 0 ? roundingIncrement : 0.01;
    const scaled = amount / increment;

    if (!Number.isFinite(scaled)) {
        return amount;
    }

    if (roundingMode === 'UP') {
        return Math.ceil(scaled) * increment;
    }

    if (roundingMode === 'DOWN') {
        return Math.floor(scaled) * increment;
    }

    return Math.round(scaled) * increment;
}
