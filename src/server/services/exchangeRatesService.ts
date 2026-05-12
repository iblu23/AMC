import {
    listExchangeRates,
    upsertExchangeRate,
    type ExchangeRateRow,
} from '@/server/repositories/exchangeRates.repository';
import { SERVER_EXCHANGE_RATE_CURRENCY_CODES, type ExchangeRatesMap } from '@/lib/currency';
import {
    insertExchangeRateAuditLog,
    listExchangeRatesWithSettings,
    type ExchangeRateRoundingMode,
} from '@/server/repositories/exchangeRateSettings.repository';
import { log } from '@/lib/logger';

const MEMORY_TTL_MS = 2 * 60 * 1000;
const EXTERNAL_REFRESH_COOLDOWN_MS = 15 * 60 * 1000;
// Use NBP Table A as the external authoritative source for exchange rates
const EXTERNAL_EXCHANGE_RATE_URL = 'https://api.nbp.pl/api/exchangerates/tables/A?format=json';
const REQUIRED_BUSINESS_DAY_CURRENCIES = SERVER_EXCHANGE_RATE_CURRENCY_CODES;
const BUSINESS_TIME_ZONE = 'Europe/Warsaw';

type TargetCurrency = string;

type RateSettings = {
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
};

export interface ExchangeRatesSnapshot {
    baseCurrency: 'PLN';
    rates: ExchangeRatesMap;
    effectiveRates: ExchangeRatesMap;
    settings: Record<string, RateSettings>;
    fetchedAt: string | null;
    source: string;
    stale: boolean;
}

let ratesCache: { expiresAt: number; snapshot: ExchangeRatesSnapshot } | null = null;
let refreshInFlight: Promise<void> | null = null;
let lastExternalRefreshAttemptAt = 0;

function toBusinessDateKey(date: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: BUSINESS_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
}

function getCurrentBusinessDateKey(): string {
    return toBusinessDateKey(new Date());
}

function isPgSchemaCompatibilityError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
    return code === '42P01' || code === '42703';
}

function roundToSix(value: number): number {
    return Math.round(value * 1_000_000) / 1_000_000;
}

function createBaseRatesMap(): ExchangeRatesMap {
    const baseRates: ExchangeRatesMap = {
        PLN: 1,
        EUR: null,
        USD: null,
    };

    for (const currency of REQUIRED_BUSINESS_DAY_CURRENCIES) {
        if (currency in baseRates) continue;
        baseRates[currency] = null;
    }

    return baseRates;
}

function getRequiredCurrencyDateKeys(rows: ExchangeRateRow[]): Map<string, string> {
    const requiredCodes = new Set<string>(REQUIRED_BUSINESS_DAY_CURRENCIES);
    const dayKeysByCurrency = new Map<string, string>();

    for (const row of rows) {
        const targetCurrency = row.target_currency.trim().toUpperCase();
        if (!requiredCodes.has(targetCurrency)) continue;
        const timestamp = Date.parse(row.fetched_at);
        if (Number.isNaN(timestamp)) continue;
        dayKeysByCurrency.set(targetCurrency, toBusinessDateKey(new Date(timestamp)));
    }

    return dayKeysByCurrency;
}

function defaultSettings(): Record<TargetCurrency, RateSettings> {
    return {
        EUR: {
            marginBps: 0,
            roundingMode: 'HALF_UP',
            roundingIncrement: 0.01,
        },
        USD: {
            marginBps: 0,
            roundingMode: 'HALF_UP',
            roundingIncrement: 0.01,
        },
    };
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
    // Initialize with PLN base and all supported display currencies.
    const rates = createBaseRatesMap();
    const effectiveRates = createBaseRatesMap();

    const settings = defaultSettings();

    let source = 'manual';

    for (const row of rows) {
        const targetCurrency = row.target_currency.trim().toUpperCase();
        if (/^[A-Z]{3}$/.test(targetCurrency) && targetCurrency !== 'PLN') {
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
            source = row.source === 'external-feed' ? 'NBP' : row.source;
        }
    }

    const requiredDateKeys = getRequiredCurrencyDateKeys(rows);
    const todayDateKey = getCurrentBusinessDateKey();

    let maxFetchedAt: string | null = null;
    for (const row of rows) {
        if (!row.fetched_at) continue;
        if (maxFetchedAt === null || row.fetched_at > maxFetchedAt) {
            maxFetchedAt = row.fetched_at;
        }
    }
    const fetchedAt = maxFetchedAt;
    const staleByDay = REQUIRED_BUSINESS_DAY_CURRENCIES.some((currency) => {
        const dateKey = requiredDateKeys.get(currency);
        return !dateKey || dateKey !== todayDateKey;
    });
    const missingRates = REQUIRED_BUSINESS_DAY_CURRENCIES.some((currency) => {
        const rate = rates[currency];
        return typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0;
    });

    return {
        baseCurrency: 'PLN',
        rates,
        effectiveRates,
        settings,
        fetchedAt,
        source,
        stale: staleByDay || missingRates,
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

function isSnapshotFromCurrentBusinessDay(snapshot: ExchangeRatesSnapshot): boolean {
    if (!snapshot.fetchedAt) {
        return false;
    }

    return toBusinessDateKey(new Date(snapshot.fetchedAt)) === getCurrentBusinessDateKey();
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
            rates: createBaseRatesMap(),
            effectiveRates: createBaseRatesMap(),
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
                rates: createBaseRatesMap(),
                effectiveRates: createBaseRatesMap(),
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

async function fetchExternalRatesFromProvider(): Promise<Record<string, number>> {
    const maxAttempts = 2;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (attempt > 1) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
        }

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
            const result: Record<string, number> = {};

            for (const entry of ratesList) {
                if (
                    entry.code &&
                    typeof entry.mid === 'number' &&
                    Number.isFinite(entry.mid) &&
                    entry.mid > 0 &&
                    /^[A-Z]{3}$/.test(entry.code) &&
                    entry.code !== 'PLN'
                ) {
                    result[entry.code] = roundToSix(1 / entry.mid);
                }
            }

            if (Object.keys(result).length === 0) {
                throw new Error('NBP FX API returned no valid rates');
            }

            return result;
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt < maxAttempts) {
                log.warn(`NBP FX API attempt ${attempt}/${maxAttempts} failed, retrying`, {
                    error: lastError.message,
                });
            }
        } finally {
            clearTimeout(timeout);
        }
    }

    throw lastError ?? new Error('NBP FX API fetch failed after all attempts');
}

export async function refreshExchangeRatesFromExternal(options?: { bypassCooldown?: boolean }) {
    const now = Date.now();
    if (
        !options?.bypassCooldown &&
        now - lastExternalRefreshAttemptAt < EXTERNAL_REFRESH_COOLDOWN_MS
    ) {
        return;
    }

    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            const rates = await fetchExternalRatesFromProvider();

            lastExternalRefreshAttemptAt = Date.now();

            const results = await Promise.allSettled(
                Object.entries(rates).map(([currency, multiplier]) =>
                    upsertExchangeRate({
                        targetCurrency: currency,
                        rateValue: multiplier,
                        source: 'NBP',
                        updatedBy: null,
                    })
                )
            );

            const failures = results.filter((r) => r.status === 'rejected');
            if (failures.length > 0) {
                log.error('Exchange rate upsert failures', {
                    failedCount: failures.length,
                    totalCount: results.length,
                    firstError: (failures[0] as PromiseRejectedResult).reason?.message ?? 'unknown',
                });
            }

            if (failures.length < results.length) {
                clearCache();
            }

            if (failures.length === results.length) {
                throw new Error(`All ${failures.length} exchange rate upserts failed`);
            }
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
    const todayDateKey = getCurrentBusinessDateKey();

    if (
        !options?.forceExternalRefresh &&
        ratesCache &&
        ratesCache.expiresAt > now &&
        ratesCache.snapshot.fetchedAt &&
        toBusinessDateKey(new Date(ratesCache.snapshot.fetchedAt)) === todayDateKey
    ) {
        return ratesCache.snapshot;
    }

    if (options?.forceExternalRefresh) {
        clearCache();
        try {
            await refreshExchangeRatesFromExternal({ bypassCooldown: true });
        } catch (error) {
            log.error('Failed to refresh exchange rates from external provider', {
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }

    let snapshot = await fetchRatesFromDb();

    if ((options?.allowExternalRefresh ?? true) && snapshot.stale) {
        const isNewBusinessDay = !isSnapshotFromCurrentBusinessDay(snapshot);
        try {
            await refreshExchangeRatesFromExternal({ bypassCooldown: isNewBusinessDay });
            snapshot = await fetchRatesFromDb();
        } catch (error) {
            log.error('Background exchange rate refresh failed', {
                error: error instanceof Error ? error.message : String(error),
            });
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
    currency: string,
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
