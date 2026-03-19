import {
    listExchangeRates,
    upsertExchangeRate,
    type ExchangeRateRow,
} from '@/server/repositories/exchangeRates.repository';
import { type ExchangeRatesMap, type ServerExchangeRateCurrency } from '@/lib/currency';
import {
    insertExchangeRateAuditLog,
    listExchangeRatesWithSettings,
    type ExchangeRateRoundingMode,
} from '@/server/repositories/exchangeRateSettings.repository';

const MEMORY_TTL_MS = 5 * 60 * 1000;
const STALE_AFTER_MS = 12 * 60 * 60 * 1000;
const EXTERNAL_REFRESH_COOLDOWN_MS = 60 * 60 * 1000;
// Use NBP Table A as the external authoritative source for exchange rates
const EXTERNAL_EXCHANGE_RATE_URL = 'https://api.nbp.pl/api/exchangerates/tables/A?format=json';

// Supported target currencies for exchange rate management
// These are the currencies shown in the frontend selector and used for display
const SUPPORTED_TARGET_CURRENCIES: ServerExchangeRateCurrency[] = [
    'EUR',
    'USD',
    'GBP',
    'CHF',
    'CZK',
    'SEK',
    'NOK',
    'DKK',
    'JPY',
    'CAD',
    'AUD',
];

type TargetCurrency = ServerExchangeRateCurrency;

type RateSettings = {
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
};

export interface ExchangeRatesSnapshot {
    baseCurrency: 'PLN';
    rates: ExchangeRatesMap;
    effectiveRates: ExchangeRatesMap;
    settings: Record<TargetCurrency, RateSettings>;
    fetchedAt: string | null;
    source: string;
    stale: boolean;
}

let ratesCache: { expiresAt: number; snapshot: ExchangeRatesSnapshot } | null = null;
let refreshInFlight: Promise<void> | null = null;
let lastExternalRefreshAttemptAt = 0;

function isPgSchemaCompatibilityError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
    return code === '42P01' || code === '42703';
}

function roundToSix(value: number): number {
    return Math.round(value * 1_000_000) / 1_000_000;
}

function parseFreshestTimestamp(rows: ExchangeRateRow[]): number | null {
    if (rows.length === 0) return null;

    let oldest = Number.POSITIVE_INFINITY;

    for (const row of rows) {
        const timestamp = Date.parse(row.fetched_at);
        if (Number.isNaN(timestamp)) continue;
        if (timestamp < oldest) oldest = timestamp;
    }

    return Number.isFinite(oldest) ? oldest : null;
}

function defaultSettings(): Record<TargetCurrency, RateSettings> {
    const defaults: Record<string, RateSettings> = {};
    for (const currency of SUPPORTED_TARGET_CURRENCIES) {
        defaults[currency] = {
            marginBps: 0,
            roundingMode: 'HALF_UP',
            roundingIncrement: 0.01,
        };
    }
    return defaults as Record<TargetCurrency, RateSettings>;
}

function applyMargin(rate: number, marginBps: number): number {
    if (!Number.isFinite(rate) || rate <= 0) return rate;
    const clampedMarginBps = Math.min(Math.max(marginBps, 0), 5000);
    const adjusted = rate * (1 - clampedMarginBps / 10_000);
    return roundToSix(adjusted);
}

function normalizeRoundingIncrement(roundingIncrement: number): number {
    if (!Number.isFinite(roundingIncrement) || roundingIncrement <= 0) {
        return 0.01;
    }

    return roundingIncrement;
}

function roundAmount(
    amount: number,
    roundingMode: ExchangeRateRoundingMode,
    roundingIncrement: number
): number {
    const increment = normalizeRoundingIncrement(roundingIncrement);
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

function mapRowsToSnapshot(rows: ExchangeRateRow[]): ExchangeRatesSnapshot {
    // Initialize with required keys plus all supported currencies as null
    const rates: ExchangeRatesMap = {
        PLN: 1,
        EUR: null,
        USD: null,
        GBP: null,
        CHF: null,
        CZK: null,
        SEK: null,
        NOK: null,
        DKK: null,
        JPY: null,
        CAD: null,
        AUD: null,
    };

    const settings = defaultSettings();

    const effectiveRates: ExchangeRatesMap = {
        PLN: 1,
        EUR: null,
        USD: null,
        GBP: null,
        CHF: null,
        CZK: null,
        SEK: null,
        NOK: null,
        DKK: null,
        JPY: null,
        CAD: null,
        AUD: null,
    };

    let source = 'manual';

    for (const row of rows) {
        const targetCurrency = row.target_currency as ServerExchangeRateCurrency;
        if (SUPPORTED_TARGET_CURRENCIES.includes(targetCurrency)) {
            rates[targetCurrency] = row.rate_value;

            const rowWithOptionalSettings = row as ExchangeRateRow & {
                margin_bps?: number;
                rounding_mode?: ExchangeRateRoundingMode;
                rounding_increment?: number;
            };

            settings[targetCurrency] = {
                marginBps: rowWithOptionalSettings.margin_bps ?? 0,
                roundingMode: rowWithOptionalSettings.rounding_mode ?? 'HALF_UP',
                roundingIncrement: rowWithOptionalSettings.rounding_increment ?? 0.01,
            };

            effectiveRates[targetCurrency] = applyMargin(
                row.rate_value,
                settings[targetCurrency].marginBps
            );
        }
        if (row.source) {
            source = row.source;
        }
    }

    const oldestTimestamp = parseFreshestTimestamp(rows);
    const fetchedAt = oldestTimestamp != null ? new Date(oldestTimestamp).toISOString() : null;
    const staleByTime = oldestTimestamp == null || Date.now() - oldestTimestamp > STALE_AFTER_MS;
    // Check if any of the supported rates are missing
    const missingRates = SUPPORTED_TARGET_CURRENCIES.some((c) => rates[c] == null);

    return {
        baseCurrency: 'PLN',
        rates,
        effectiveRates,
        settings,
        fetchedAt,
        source,
        stale: staleByTime || missingRates,
    };
}

function setCache(snapshot: ExchangeRatesSnapshot) {
    ratesCache = {
        expiresAt: Date.now() + MEMORY_TTL_MS,
        snapshot,
    };
}

function clearCache() {
    ratesCache = null;
}

async function fetchRatesFromDb(): Promise<ExchangeRatesSnapshot> {
    let rows: ExchangeRateRow[] = [];

    try {
        rows = await listExchangeRatesWithSettings('PLN');
    } catch (error) {
        if (!isPgSchemaCompatibilityError(error)) {
            throw error;
        }

        return {
            baseCurrency: 'PLN',
            rates: { PLN: 1, EUR: null, USD: null },
            effectiveRates: { PLN: 1, EUR: null, USD: null },
            settings: defaultSettings(),
            fetchedAt: null,
            source: 'unavailable',
            stale: true,
        };
    }

    if (rows.length === 0) {
        let fallbackRows: ExchangeRateRow[] = [];
        try {
            fallbackRows = await listExchangeRates('PLN');
        } catch (error) {
            if (!isPgSchemaCompatibilityError(error)) {
                throw error;
            }

            return {
                baseCurrency: 'PLN',
                rates: { PLN: 1, EUR: null, USD: null },
                effectiveRates: { PLN: 1, EUR: null, USD: null },
                settings: defaultSettings(),
                fetchedAt: null,
                source: 'unavailable',
                stale: true,
            };
        }
        return mapRowsToSnapshot(fallbackRows);
    }

    return mapRowsToSnapshot(rows as Array<ExchangeRateRow>);
}

async function fetchExternalRatesFromProvider(): Promise<{ eur: number; usd: number }> {
    // NBP returns an array with table objects; table A contains `rates` with `mid` values
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try {
        const response = await fetch(EXTERNAL_EXCHANGE_RATE_URL, {
            cache: 'no-store',
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        });

        if (!response.ok) {
            throw new Error(`NBP FX API error: ${response.status}`);
        }

        const data = (await response.json()) as Array<{
            table: string;
            no: string;
            effectiveDate: string;
            rates: Array<{ currency: string; code: string; mid: number }>;
        }>;

        if (!Array.isArray(data) || data.length === 0 || !Array.isArray(data[0].rates)) {
            throw new Error('NBP FX API payload missing rates array');
        }

        const ratesList = data[0].rates;
        const eurEntry = ratesList.find((r) => r.code === 'EUR');
        const usdEntry = ratesList.find((r) => r.code === 'USD');

        const eurMid = eurEntry?.mid ?? null;
        const usdMid = usdEntry?.mid ?? null;

        if (!eurMid || !Number.isFinite(eurMid) || eurMid <= 0) {
            throw new Error('NBP FX API missing valid EUR mid rate');
        }

        if (!usdMid || !Number.isFinite(usdMid) || usdMid <= 0) {
            throw new Error('NBP FX API missing valid USD mid rate');
        }

        // Convert NBP PLN-per-1-unit to the multiplier used across the app (amountPln * multiplier)
        const eurMultiplier = roundToSix(1 / eurMid);
        const usdMultiplier = roundToSix(1 / usdMid);

        return { eur: eurMultiplier, usd: usdMultiplier };
    } finally {
        clearTimeout(timeout);
    }
}

export async function refreshExchangeRatesFromExternal() {
    const now = Date.now();
    if (now - lastExternalRefreshAttemptAt < EXTERNAL_REFRESH_COOLDOWN_MS) {
        return;
    }

    lastExternalRefreshAttemptAt = now;

    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            const rates = await fetchExternalRatesFromProvider();

            await Promise.all([
                upsertExchangeRate({
                    targetCurrency: 'EUR',
                    rateValue: rates.eur,
                    source: 'external-feed',
                    updatedBy: null,
                }),
                upsertExchangeRate({
                    targetCurrency: 'USD',
                    rateValue: rates.usd,
                    source: 'external-feed',
                    updatedBy: null,
                }),
            ]);

            clearCache();
        })().finally(() => {
            refreshInFlight = null;
        });
    }

    await refreshInFlight;
}

export async function getCurrentExchangeRates(options?: {
    forceExternalRefresh?: boolean;
    allowExternalRefresh?: boolean;
}): Promise<ExchangeRatesSnapshot> {
    const now = Date.now();

    if (!options?.forceExternalRefresh && ratesCache && ratesCache.expiresAt > now) {
        return ratesCache.snapshot;
    }

    if (options?.forceExternalRefresh) {
        try {
            await refreshExchangeRatesFromExternal();
        } catch (error) {
            void error;
        }
    }

    let snapshot = await fetchRatesFromDb();

    if ((options?.allowExternalRefresh ?? true) && snapshot.stale) {
        try {
            await refreshExchangeRatesFromExternal();
            snapshot = await fetchRatesFromDb();
        } catch (error) {
            void error;
        }
    }

    setCache(snapshot);
    return snapshot;
}

export async function updateExchangeRatesManually(input: {
    eur: number;
    usd: number;
    source?: string;
    updatedBy?: number | null;
}): Promise<ExchangeRatesSnapshot> {
    const source = input.source?.trim() || 'admin-manual';
    const previousSnapshot = await getCurrentExchangeRates({ allowExternalRefresh: false });

    await Promise.all([
        upsertExchangeRate({
            targetCurrency: 'EUR',
            rateValue: roundToSix(input.eur),
            source,
            updatedBy: input.updatedBy ?? null,
        }),
        upsertExchangeRate({
            targetCurrency: 'USD',
            rateValue: roundToSix(input.usd),
            source,
            updatedBy: input.updatedBy ?? null,
        }),
    ]);

    await Promise.all([
        insertExchangeRateAuditLog({
            targetCurrency: 'EUR',
            previousRate: previousSnapshot.rates.EUR,
            nextRate: roundToSix(input.eur),
            previousMarginBps: previousSnapshot.settings.EUR.marginBps,
            nextMarginBps: previousSnapshot.settings.EUR.marginBps,
            source,
            reason: 'manual-rate-update',
            updatedBy: input.updatedBy ?? null,
        }),
        insertExchangeRateAuditLog({
            targetCurrency: 'USD',
            previousRate: previousSnapshot.rates.USD,
            nextRate: roundToSix(input.usd),
            previousMarginBps: previousSnapshot.settings.USD.marginBps,
            nextMarginBps: previousSnapshot.settings.USD.marginBps,
            source,
            reason: 'manual-rate-update',
            updatedBy: input.updatedBy ?? null,
        }),
    ]);

    clearCache();

    return getCurrentExchangeRates({ allowExternalRefresh: false });
}

export function convertFromPln(
    amountPln: number,
    currency: 'PLN' | TargetCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    if (currency === 'PLN') return amountPln;

    const rate = rates.effectiveRates[currency] ?? rates.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = rates.settings?.[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;
    const rounded = roundAmount(amountPln * rate, roundingMode, roundingIncrement);
    return Math.round(rounded * 100) / 100;
}
