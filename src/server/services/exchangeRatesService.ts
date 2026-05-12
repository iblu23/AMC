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
import { upsertFxRevision } from '@/server/repositories/fxRevisions.repository';
import { generateFxRevision } from '@/lib/fxRevision';
import { setCurrentFxRevision } from '@/lib/cache/priceListRealtime';
import { log } from '@/lib/logger';
import { rebuildAllCurrencySnapshots } from '@/server/services/priceListSnapshotService';
import {
    upsertFxDailySnapshot,
    getFxDailySnapshotByDate,
    getLatestFxDailySnapshot,
    type FxDailySnapshotRow,
} from '@/server/repositories/fxDailySnapshots.repository';

const EXTERNAL_REFRESH_COOLDOWN_MS = 15 * 60 * 1000;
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
    /** YYYY-MM-DD business date derived from fetchedAt. Null when fetchedAt is unavailable. */
    effectiveDate: string | null;
    /** Opaque revision token derived from fetchedAt; stable across cache hits for the same fetch. */
    revision: string;
    source: string;
    stale: boolean;
}

/** Alias for docs / external naming parity with architecture diagrams. */
export type ExchangeRateSnapshot = ExchangeRatesSnapshot;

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
    const effectiveDate = fetchedAt ? toBusinessDateKey(new Date(fetchedAt)) : null;
    const revision = generateFxRevision(effectiveDate, rates);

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
        effectiveDate,
        revision,
        source,
        stale: staleByDay || missingRates,
    };
}

function isSnapshotFromCurrentBusinessDay(snapshot: ExchangeRatesSnapshot): boolean {
    if (!snapshot.fetchedAt) {
        return false;
    }

    return toBusinessDateKey(new Date(snapshot.fetchedAt)) === getCurrentBusinessDateKey();
}

function makeUnavailableSnapshot(): ExchangeRatesSnapshot {
    return {
        baseCurrency: 'PLN',
        rates: createBaseRatesMap(),
        effectiveRates: createBaseRatesMap(),
        settings: defaultSettings(),
        fetchedAt: null,
        effectiveDate: null,
        revision: 'unavailable',
        source: 'unavailable',
        stale: true,
    };
}

function freezeSnapshot(input: ExchangeRatesSnapshot): ExchangeRatesSnapshot {
    const settingsFrozen: Record<string, RateSettings> = {};
    for (const [code, cfg] of Object.entries(input.settings)) {
        settingsFrozen[code] = Object.freeze({ ...cfg });
    }

    return Object.freeze({
        ...input,
        rates: Object.freeze({ ...input.rates }) as ExchangeRatesMap,
        effectiveRates: Object.freeze({ ...input.effectiveRates }) as ExchangeRatesMap,
        settings: Object.freeze(settingsFrozen),
    });
}

/**
 * Process-local FX snapshot — readers dereference this pointer only (atomic swap on publish).
 */
let currentFxSnapshot: ExchangeRatesSnapshot = freezeSnapshot(makeUnavailableSnapshot());

/** Single-flight DB hydration (durability → memory) on cold start. */
let hydrationPromise: Promise<void> | null = null;

/** Increments only on successful snapshot publish (observability). */
let fxSnapshotPublishGeneration = 0;

/** Structural validation before atomic publish — rejects partial/corrupt builds. */
export function validateFxSnapshot(candidate: ExchangeRatesSnapshot): boolean {
    if (!candidate || candidate.baseCurrency !== 'PLN') return false;
    if (candidate.rates?.PLN !== 1) return false;
    if (typeof candidate.revision !== 'string' || candidate.revision.length === 0) return false;
    if (!candidate.rates || !candidate.effectiveRates || !candidate.settings) return false;
    return true;
}

/**
 * Atomically replace in-memory snapshot after validation.
 * Refresh/build completes off-thread; callers keep the prior frozen object until swap.
 */
export function publishFxSnapshotIfValid(candidate: ExchangeRatesSnapshot): boolean {
    if (!validateFxSnapshot(candidate)) {
        log.warn('exchange_rates:invalid_snapshot_rejected', {
            revision: candidate?.revision,
            baseCurrency: candidate?.baseCurrency,
            plnRate: candidate?.rates?.PLN,
        });
        return false;
    }

    const frozen = freezeSnapshot(candidate);
    currentFxSnapshot = frozen;
    fxSnapshotPublishGeneration += 1;

    // Keep the SSE realtime module's FX revision in sync (non-blocking).
    if (frozen.revision !== 'unavailable') {
        setCurrentFxRevision(frozen.revision);
    }

    // Phase 4: Trigger precomputed price list rebuild for all currencies (non-blocking).
    if (frozen.revision !== 'unavailable') {
        void rebuildAllCurrencySnapshots(frozen).catch((err: unknown) => {
            log.warn('exchange_rates:snapshot_rebuild_failed', {
                revision: frozen.revision,
                error: err instanceof Error ? err.message : String(err),
            });
        });
    }

    log.info('exchange_rates:snapshot_published', {
        generation: fxSnapshotPublishGeneration,
        revision: frozen.revision,
        effectiveDate: frozen.effectiveDate,
        stale: frozen.stale,
        source: frozen.source,
    });

    // Persist revision metadata asynchronously — non-blocking, errors logged only.
    if (frozen.revision !== 'unavailable' && frozen.fetchedAt && frozen.effectiveDate) {
        const rateCount = Object.values(frozen.rates).filter(
            (v) => typeof v === 'number' && Number.isFinite(v) && v > 0
        ).length;
        const ratesHash = frozen.revision.split('-').pop() ?? '';
        void upsertFxRevision({
            revision: frozen.revision,
            effectiveDate: frozen.effectiveDate,
            fetchedAt: frozen.fetchedAt,
            source: frozen.source,
            rateCount,
            ratesHash,
        }).catch((err: unknown) => {
            log.warn('exchange_rates:revision_persist_failed', {
                revision: frozen.revision,
                error: err instanceof Error ? err.message : String(err),
            });
        });
    }

    return true;
}

/** Lock-free read — immutable snapshot reference (pointer deref only). */
export function getFxSnapshotSync(): ExchangeRatesSnapshot {
    return currentFxSnapshot;
}

async function fetchRatesFromDb(): Promise<ExchangeRatesSnapshot> {
    let rows: ExchangeRateRow[] = [];

    try {
        rows = await listExchangeRatesWithSettings('PLN');
    } catch (error) {
        if (!isPgSchemaCompatibilityError(error)) {
            throw error;
        }
        return makeUnavailableSnapshot();
    }

    if (rows.length === 0) {
        let fallbackRows: ExchangeRateRow[] = [];
        try {
            fallbackRows = await listExchangeRates('PLN');
        } catch (error) {
            if (!isPgSchemaCompatibilityError(error)) {
                throw error;
            }
            return makeUnavailableSnapshot();
        }
        return mapRowsToSnapshot(fallbackRows);
    }

    return mapRowsToSnapshot(rows as Array<ExchangeRateRow>);
}

async function hydrateFxSnapshotFromDbOnce(): Promise<void> {
    log.info('exchange_rates:hydration_started', { generation: fxSnapshotPublishGeneration });
    try {
        const snapshot = await fetchRatesFromDb();
        publishFxSnapshotIfValid(snapshot);
    } catch (error) {
        log.error('exchange_rates:hydration_failed', {
            error: error instanceof Error ? error.message : String(error),
            generation: fxSnapshotPublishGeneration,
            revision: currentFxSnapshot.revision,
        });
    }
}

/**
 * Loads durable rates into memory once per process (idempotent, concurrent-safe single-flight).
 */
export async function ensureFxSnapshotHydrated(): Promise<void> {
    if (!hydrationPromise) {
        hydrationPromise = hydrateFxSnapshotFromDbOnce();
    }
    await hydrationPromise;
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
        log.info('exchange_rates:refresh_skipped_cooldown', {
            msSinceLastAttempt: now - lastExternalRefreshAttemptAt,
            cooldownMs: EXTERNAL_REFRESH_COOLDOWN_MS,
        });
        return;
    }

    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            log.info('exchange_rates:refresh_started', {
                bypassCooldown: options?.bypassCooldown ?? false,
            });

            let rates: Record<string, number>;
            try {
                rates = await fetchExternalRatesFromProvider();
            } catch (error) {
                log.error('exchange_rates:nbp_fetch_failed', {
                    error: error instanceof Error ? error.message : String(error),
                    servingRevision: currentFxSnapshot.revision,
                });
                lastExternalRefreshAttemptAt = Date.now();
                throw error;
            }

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
            const successes = results.length - failures.length;

            if (failures.length > 0) {
                log.error('exchange_rates:upsert_partial_failure', {
                    failedCount: failures.length,
                    succeededCount: successes,
                    totalCount: results.length,
                    firstError: (failures[0] as PromiseRejectedResult).reason?.message ?? 'unknown',
                });
            }

            if (successes > 0) {
                try {
                    const fresh = await fetchRatesFromDb();
                    const published = publishFxSnapshotIfValid(fresh);
                    if (published && !fresh.stale) {
                        log.info('exchange_rates:refresh_completed', {
                            revision: fresh.revision,
                            effectiveDate: fresh.effectiveDate,
                            rateCount: Object.keys(fresh.rates).filter(
                                (k) => fresh.rates[k] !== null
                            ).length,
                            source: fresh.source,
                        });
                    }
                } catch {
                    log.warn('exchange_rates:refresh_db_read_after_upsert_failed', {
                        revision: currentFxSnapshot.revision,
                    });
                }
            }

            if (failures.length === results.length) {
                log.error('exchange_rates:all_upserts_failed', {
                    failedCount: failures.length,
                    servingRevision: currentFxSnapshot.revision,
                });
                throw new Error(`All ${failures.length} exchange rate upserts failed`);
            }
        })().finally(() => {
            refreshInFlight = null;
        });
    } else {
        log.info('exchange_rates:refresh_deduplicated', {
            message: 'Concurrent refresh already in-flight; awaiting shared result',
        });
    }

    await refreshInFlight;
}

/**
 * Read-only snapshot for public request paths — pure memory read (lock-free).
 *
 * NEVER triggers NBP, DB writes, or refresh. For cold processes before instrumentation
 * hydration completes, serves the initial unavailable sentinel until `ensureFxSnapshotHydrated`.
 */
export function readExchangeRatesSnapshot(): ExchangeRatesSnapshot {
    return getFxSnapshotSync();
}

/**
 * Admin / cron paths that may refresh or reconcile against durable storage.
 * Always updates the process-local snapshot after reading DB (durability as source of truth).
 */
export async function getCurrentExchangeRates(options?: {
    forceExternalRefresh?: boolean;
    allowExternalRefresh?: boolean;
}): Promise<ExchangeRatesSnapshot> {
    if (options?.forceExternalRefresh) {
        try {
            await refreshExchangeRatesFromExternal({ bypassCooldown: true });
        } catch (error) {
            log.error('exchange_rates:forced_refresh_failed', {
                error: error instanceof Error ? error.message : String(error),
                servingRevision: currentFxSnapshot.revision,
            });
        }
    }

    let snapshot = await fetchRatesFromDb();

    if ((options?.allowExternalRefresh ?? false) && snapshot.stale) {
        const isNewBusinessDay = !isSnapshotFromCurrentBusinessDay(snapshot);
        try {
            await refreshExchangeRatesFromExternal({ bypassCooldown: isNewBusinessDay });
            snapshot = await fetchRatesFromDb();
        } catch (error) {
            log.error('exchange_rates:background_refresh_failed', {
                error: error instanceof Error ? error.message : String(error),
                servingRevision: currentFxSnapshot.revision,
            });
        }
    }

    publishFxSnapshotIfValid(snapshot);
    return getFxSnapshotSync();
}

// =============================================================================
// Daily snapshot
// =============================================================================

export interface DailySnapshotResult {
    businessDate: string;
    revision: string;
    source: string;
    rateCount: number;
    isFallback: boolean;
    fetchedAt: string | null;
    capturedAt: string;
}

function rowToSnapshotResult(row: FxDailySnapshotRow): DailySnapshotResult {
    return {
        businessDate: row.businessDate,
        revision: row.revision,
        source: row.source,
        rateCount: row.rateCount,
        isFallback: row.isFallback === 1,
        fetchedAt: row.fetchedAt,
        capturedAt: row.capturedAt.toISOString(),
    };
}

/**
 * Capture the daily exchange-rate snapshot for the given business date.
 *
 * Behaviour:
 * 1. If a snapshot already exists for the date (and force is false) → returns it unchanged.
 * 2. Attempts to refresh rates from NBP before capturing.
 * 3. If NBP is unavailable but in-memory rates are valid → persists them with isFallback=1.
 * 4. If in-memory rates are the unavailable sentinel → copies the most recent prior daily
 *    snapshot for today, marked isFallback=1.
 * 5. If no prior snapshot exists at all → throws so the caller can surface the failure.
 */
export async function takeDailySnapshot(options?: {
    force?: boolean;
    businessDate?: string;
}): Promise<DailySnapshotResult> {
    const businessDate = options?.businessDate ?? getCurrentBusinessDateKey();

    if (!options?.force) {
        const existing = await getFxDailySnapshotByDate(businessDate);
        if (existing) {
            log.info('exchange_rates:daily_snapshot_already_exists', {
                businessDate,
                revision: existing.revision,
            });
            return rowToSnapshotResult(existing);
        }
    }

    let isFallback = false;
    try {
        await refreshExchangeRatesFromExternal({ bypassCooldown: true });
    } catch (error) {
        isFallback = true;
        log.warn('exchange_rates:daily_snapshot_nbp_unavailable', {
            businessDate,
            error: error instanceof Error ? error.message : String(error),
        });
    }

    const fxSnapshot = getFxSnapshotSync();

    if (fxSnapshot.revision === 'unavailable') {
        const previous = await getLatestFxDailySnapshot();
        if (!previous) {
            throw new Error(
                'Cannot take daily snapshot: NBP unavailable and no prior snapshot exists'
            );
        }
        log.warn('exchange_rates:daily_snapshot_copied_from_previous', {
            businessDate,
            previousDate: previous.businessDate,
            previousRevision: previous.revision,
        });
        const row = await upsertFxDailySnapshot({
            businessDate,
            ratesJson: previous.ratesJson,
            effectiveRatesJson: previous.effectiveRatesJson,
            settingsJson: previous.settingsJson,
            source: `fallback:${previous.source}`,
            revision: previous.revision,
            rateCount: previous.rateCount,
            isFallback: 1,
            fetchedAt: previous.fetchedAt,
        });
        return rowToSnapshotResult(row);
    }

    const rateCount = Object.values(fxSnapshot.rates).filter(
        (v) => typeof v === 'number' && Number.isFinite(v) && (v as number) > 0
    ).length;

    const row = await upsertFxDailySnapshot({
        businessDate,
        ratesJson: fxSnapshot.rates,
        effectiveRatesJson: fxSnapshot.effectiveRates,
        settingsJson: fxSnapshot.settings,
        source: isFallback ? `fallback:${fxSnapshot.source}` : fxSnapshot.source,
        revision: fxSnapshot.revision,
        rateCount,
        isFallback: isFallback ? 1 : 0,
        fetchedAt: fxSnapshot.fetchedAt,
    });

    log.info('exchange_rates:daily_snapshot_captured', {
        businessDate,
        revision: row.revision,
        rateCount: row.rateCount,
        isFallback,
        source: row.source,
    });

    return rowToSnapshotResult(row);
}

export async function updateExchangeRatesManually(input: {
    eur: number;
    usd: number;
    source?: string;
    updatedBy?: number | null;
}): Promise<ExchangeRatesSnapshot> {
    const source = input.source?.trim() || 'admin-manual';
    const previousSnapshot = getFxSnapshotSync();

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

    const snapshot = await fetchRatesFromDb();
    publishFxSnapshotIfValid(snapshot);

    return getFxSnapshotSync();
}

export function convertFromPln(amountPln: number, currency: string): number | null;
export function convertFromPln(
    amountPln: number,
    currency: string,
    rates: ExchangeRatesSnapshot
): number | null;
export function convertFromPln(
    amountPln: number,
    currency: string,
    rates?: ExchangeRatesSnapshot
): number | null {
    if (currency === 'PLN') return amountPln;

    const snapshot = rates ?? currentFxSnapshot;

    const rate = snapshot.effectiveRates[currency] ?? snapshot.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }

    const currencySettings = snapshot.settings?.[currency];
    const roundingMode = currencySettings?.roundingMode ?? 'HALF_UP';
    const roundingIncrement = currencySettings?.roundingIncrement ?? 0.01;
    const rounded = roundAmount(amountPln * rate, roundingMode, roundingIncrement);
    return Math.round(rounded * 100) / 100;
}
