import {
    listExchangeRates,
    upsertExchangeRate,
    type ExchangeRateRow,
} from '@/server/repositories/exchangeRates.repository';
import { type ExchangeRatesMap } from '@/lib/currency';

const MEMORY_TTL_MS = 5 * 60 * 1000;
const STALE_AFTER_MS = 12 * 60 * 60 * 1000;
const EXTERNAL_REFRESH_COOLDOWN_MS = 60 * 60 * 1000;

type TargetCurrency = 'EUR' | 'USD';

export interface ExchangeRatesSnapshot {
    baseCurrency: 'PLN';
    rates: ExchangeRatesMap;
    fetchedAt: string | null;
    source: string;
    stale: boolean;
}

let ratesCache: { expiresAt: number; snapshot: ExchangeRatesSnapshot } | null = null;
let refreshInFlight: Promise<void> | null = null;
let lastExternalRefreshAttemptAt = 0;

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

function mapRowsToSnapshot(rows: ExchangeRateRow[]): ExchangeRatesSnapshot {
    const rates: ExchangeRatesMap = {
        PLN: 1,
        EUR: null,
        USD: null,
    };

    let source = 'manual';

    for (const row of rows) {
        if (row.target_currency === 'EUR' || row.target_currency === 'USD') {
            rates[row.target_currency] = row.rate_value;
        }
        if (row.source) {
            source = row.source;
        }
    }

    const oldestTimestamp = parseFreshestTimestamp(rows);
    const fetchedAt = oldestTimestamp != null ? new Date(oldestTimestamp).toISOString() : null;
    const staleByTime = oldestTimestamp == null || Date.now() - oldestTimestamp > STALE_AFTER_MS;
    const missingRates = rates.EUR == null || rates.USD == null;

    return {
        baseCurrency: 'PLN',
        rates,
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
    const rows = await listExchangeRates('PLN');
    return mapRowsToSnapshot(rows);
}

async function fetchExternalRatesFromNbp(): Promise<{ eur: number; usd: number }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
        controller.abort();
    }, 7000);

    try {
        const response = await fetch('https://api.nbp.pl/api/exchangerates/tables/A?format=json', {
            cache: 'no-store',
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`NBP API error: ${response.status}`);
        }

        const data = (await response.json()) as Array<{
            rates: Array<{ code: string; mid: number }>;
        }>;

        const table = data[0];
        if (!table || !Array.isArray(table.rates)) {
            throw new Error('NBP API payload missing rates table');
        }

        const eurMid = table.rates.find((rate) => rate.code === 'EUR')?.mid;
        const usdMid = table.rates.find((rate) => rate.code === 'USD')?.mid;

        if (
            typeof eurMid !== 'number' ||
            !Number.isFinite(eurMid) ||
            eurMid <= 0 ||
            typeof usdMid !== 'number' ||
            !Number.isFinite(usdMid) ||
            usdMid <= 0
        ) {
            throw new Error('NBP API payload missing EUR or USD midpoint values');
        }

        return {
            eur: roundToSix(1 / eurMid),
            usd: roundToSix(1 / usdMid),
        };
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
            const rates = await fetchExternalRatesFromNbp();

            await Promise.all([
                upsertExchangeRate({
                    targetCurrency: 'EUR',
                    rateValue: rates.eur,
                    source: 'nbp',
                    updatedBy: null,
                }),
                upsertExchangeRate({
                    targetCurrency: 'USD',
                    rateValue: rates.usd,
                    source: 'nbp',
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

    clearCache();

    return getCurrentExchangeRates({ allowExternalRefresh: false });
}

export function convertFromPln(
    amountPln: number,
    currency: 'PLN' | TargetCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    if (currency === 'PLN') return amountPln;

    const rate = rates.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    return amountPln * rate;
}
