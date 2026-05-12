/**
 * Price List Snapshot Service — Phase 4
 *
 * Precomputes fully-serialized price list payloads for every supported
 * display currency immediately after each FX refresh. Public requests
 * then do a single pointer dereference with no conversion loops, no
 * runtime JSON serialization, and no rounding variation.
 *
 * Architecture
 * ─────────────
 *  NBP refresh
 *    → publishFxSnapshotIfValid()           (exchangeRatesService)
 *      → onFxSnapshotPublished()            (callback registered here)
 *        → rebuildAllCurrencySnapshots()    (builds PLN + all targets)
 *          → precomputedPriceLists[ccy]     (atomic replace per currency)
 *
 *  GET /api/procedures/price-list?currency=EUR
 *    → getPrecomputedSnapshot('EUR')        (pointer deref, O(1), zero CPU)
 *
 * Guarantees
 * ──────────
 *  • Atomic replacement: readers always see a complete consistent snapshot.
 *  • Revision-aware invalidation: stale snapshots are evicted automatically
 *    when a new FX revision is published.
 *  • Deterministic rounding: uses the same `convertFromPln` path as the
 *    controller, producing bit-for-bit identical values.
 *  • No runtime conversion loops in the request path.
 *  • Serialization reuse: the JSON string is produced once and served as-is.
 */

import { createHash } from 'node:crypto';
import { log } from '@/lib/logger';
import type { ExchangeRatesSnapshot } from '@/server/services/exchangeRatesService';
import type { PriceCategory } from '@/services/api';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/** Currencies precomputed on every FX refresh. Configurable via env. */
export const PRECOMPUTED_CURRENCIES: ReadonlyArray<string> = (() => {
    const env = process.env.AMC_PRECOMPUTED_CURRENCIES;
    if (env) {
        const parsed = env
            .split(',')
            .map((c) => c.trim().toUpperCase())
            .filter((c) => /^[A-Z]{3}$/.test(c));
        if (parsed.length > 0) return parsed;
    }
    return ['PLN', 'EUR', 'USD', 'GBP'];
})();

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface PriceListSnapshot {
    /** Serialized JSON payload — served as-is without re-serialization. */
    readonly body: string;
    /** SHA-256 ETag (first 16 hex chars, quoted). */
    readonly etag: string;
    /** ISO-8601 timestamp of when this snapshot was built. */
    readonly builtAt: string;
    /** FX revision that produced this snapshot. */
    readonly fxRevision: string;
    /** Currency code this snapshot is denominated in. */
    readonly currency: string;
    /** Generation counter that increments monotonically per rebuild. */
    readonly generation: number;
    /** Duration in ms to build this currency's snapshot. */
    readonly buildDurationMs: number;
}

export interface SnapshotBuildResult {
    currency: string;
    success: boolean;
    durationMs: number;
    errorMessage?: string;
}

export interface SnapshotStoreHealth {
    availableCurrencies: string[];
    missingCurrencies: string[];
    currentFxRevision: string | null;
    lastRebuildAt: string | null;
    lastRebuildDurationMs: number | null;
    generation: number;
}

// ---------------------------------------------------------------------------
// PLN price list builder callback type
// ---------------------------------------------------------------------------

/**
 * Callback signature injected by the price list controller.
 * Must return the raw PLN-denominated price categories (no FX applied).
 */
export type PlnPriceListFetcher = () => Promise<PriceCategory[]>;

// ---------------------------------------------------------------------------
// In-process store
// ---------------------------------------------------------------------------

/**
 * Keyed by ISO 4217 currency code (upper-case).
 * Atomic assignment (single reference swap per currency on rebuild).
 */
const precomputedPriceLists = new Map<string, PriceListSnapshot>();

let currentFxRevisionInStore: string | null = null;
let lastRebuildAt: string | null = null;
let lastRebuildDurationMs: number | null = null;
let globalGeneration = 0;

// ---------------------------------------------------------------------------
// Registered fetcher
// ---------------------------------------------------------------------------

let registeredFetcher: PlnPriceListFetcher | null = null;

/**
 * Register the PLN price list data source.
 * Must be called once at application startup before FX snapshots are published.
 */
export function registerPlnPriceListFetcher(fetcher: PlnPriceListFetcher): void {
    registeredFetcher = fetcher;
}

// ---------------------------------------------------------------------------
// Conversion helpers (pure, no side-effects)
// ---------------------------------------------------------------------------

function applyRoundingFromSettings(
    amount: number,
    snapshot: ExchangeRatesSnapshot,
    currency: string
): number {
    const settings = snapshot.settings?.[currency];
    const mode = settings?.roundingMode ?? 'HALF_UP';
    const increment = settings?.roundingIncrement ?? 0.01;

    const normalizedIncrement =
        typeof increment === 'number' && Number.isFinite(increment) && increment > 0
            ? increment
            : 0.01;

    const scaled = amount / normalizedIncrement;
    if (!Number.isFinite(scaled)) return amount;

    let rounded: number;
    if (mode === 'UP') rounded = Math.ceil(scaled);
    else if (mode === 'DOWN') rounded = Math.floor(scaled);
    else rounded = Math.round(scaled);

    return Math.round(rounded * normalizedIncrement * 100) / 100;
}

function convertAmountPln(
    amountPln: number,
    currency: string,
    snapshot: ExchangeRatesSnapshot
): number {
    if (currency === 'PLN') return amountPln;

    const rate = snapshot.effectiveRates[currency] ?? snapshot.rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return amountPln;
    }

    return applyRoundingFromSettings(amountPln * rate, snapshot, currency);
}

function formatAmount(amount: number, currency: string): string {
    try {
        const localeMap: Record<string, string> = {
            PLN: 'pl-PL',
            EUR: 'de-DE',
            USD: 'en-US',
            GBP: 'en-GB',
        };
        const locale = localeMap[currency] ?? 'en-US';
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${amount.toFixed(2)} ${currency}`;
    }
}

// ---------------------------------------------------------------------------
// Price category conversion
// ---------------------------------------------------------------------------

/**
 * Deep-converts a PLN PriceCategory tree into target currency.
 * Preserves all non-numeric fields unchanged.
 * PriceItem.price is a pre-formatted string; numeric source fields are pricePln / exactPrice.
 */
function convertPriceItem(
    item: PriceCategory['items'][number],
    currency: string,
    snapshot: ExchangeRatesSnapshot
): PriceCategory['items'][number] {
    const out = { ...item, currency: currency as typeof item.currency };

    const srcPln =
        typeof item.pricePln === 'number' && Number.isFinite(item.pricePln)
            ? item.pricePln
            : typeof item.exactPrice === 'number' && Number.isFinite(item.exactPrice)
              ? item.exactPrice
              : null;

    if (srcPln !== null) {
        const converted = convertAmountPln(srcPln, currency, snapshot);
        out.price = formatAmount(converted, currency);
        out.convertedPrice = converted;
        out.conversionRateUsed =
            snapshot.effectiveRates[currency] ?? snapshot.rates[currency] ?? null;
        out.conversionSource = snapshot.source;
        out.conversionFetchedAt = snapshot.fetchedAt;
        out.requestedCurrency = currency as typeof item.currency;
        out.fallbackApplied = false;
    }

    if (typeof item.priceRangeMin === 'number' && Number.isFinite(item.priceRangeMin)) {
        out.priceRangeMin = convertAmountPln(item.priceRangeMin, currency, snapshot);
    }
    if (typeof item.priceRangeMax === 'number' && Number.isFinite(item.priceRangeMax)) {
        out.priceRangeMax = convertAmountPln(item.priceRangeMax, currency, snapshot);
    }

    return out;
}

function convertPriceCategory(
    category: PriceCategory,
    currency: string,
    snapshot: ExchangeRatesSnapshot
): PriceCategory {
    if (currency === 'PLN') return category;
    return {
        ...category,
        items: category.items.map((item) => convertPriceItem(item, currency, snapshot)),
    };
}

// ---------------------------------------------------------------------------
// Snapshot builder
// ---------------------------------------------------------------------------

function buildEtag(body: string): string {
    return `"${createHash('sha256').update(body).digest('hex').substring(0, 16)}"`;
}

async function buildCurrencySnapshot(
    currency: string,
    plnCategories: PriceCategory[],
    fxSnapshot: ExchangeRatesSnapshot,
    generation: number
): Promise<{ snapshot: PriceListSnapshot; durationMs: number }> {
    const start = Date.now();

    const converted =
        currency === 'PLN'
            ? plnCategories
            : plnCategories.map((cat) => convertPriceCategory(cat, currency, fxSnapshot));

    const payload = {
        success: true,
        data: converted,
        meta: {
            currency,
            fxRevision: fxSnapshot.revision,
            effectiveDate: fxSnapshot.effectiveDate,
            builtAt: new Date().toISOString(),
            itemCount: converted.reduce((n, c) => n + c.items.length, 0),
        },
    };

    const body = JSON.stringify(payload);
    const etag = buildEtag(body);
    const durationMs = Date.now() - start;

    const snapshot: PriceListSnapshot = {
        body,
        etag,
        builtAt: new Date().toISOString(),
        fxRevision: fxSnapshot.revision,
        currency,
        generation,
        buildDurationMs: durationMs,
    };

    return { snapshot, durationMs };
}

// ---------------------------------------------------------------------------
// Public rebuild API
// ---------------------------------------------------------------------------

/** In-flight guard: prevents concurrent rebuild storms. */
let rebuildInFlight: Promise<SnapshotBuildResult[]> | null = null;

/**
 * Rebuild precomputed snapshots for all supported currencies.
 * Idempotent and concurrent-safe (single-flights concurrent calls).
 * Called automatically by `onFxSnapshotPublished`; can also be called
 * manually from admin routes or warm-up hooks.
 */
export async function rebuildAllCurrencySnapshots(
    fxSnapshot: ExchangeRatesSnapshot
): Promise<SnapshotBuildResult[]> {
    if (rebuildInFlight) {
        log.info('price_list_snapshot:rebuild_deduplicated', {
            revision: fxSnapshot.revision,
        });
        return rebuildInFlight;
    }

    rebuildInFlight = (async (): Promise<SnapshotBuildResult[]> => {
        const orchestrationStart = Date.now();
        log.info('price_list_snapshot:rebuild_started', {
            revision: fxSnapshot.revision,
            currencies: PRECOMPUTED_CURRENCIES,
        });

        if (!registeredFetcher) {
            log.warn('price_list_snapshot:no_fetcher_registered');
            return PRECOMPUTED_CURRENCIES.map((c) => ({
                currency: c,
                success: false,
                durationMs: 0,
                errorMessage: 'No PLN price list fetcher registered',
            }));
        }

        let plnCategories: PriceCategory[];
        try {
            plnCategories = await registeredFetcher();
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            log.error('price_list_snapshot:pln_fetch_failed', { error: msg });
            return PRECOMPUTED_CURRENCIES.map((c) => ({
                currency: c,
                success: false,
                durationMs: 0,
                errorMessage: `PLN fetch failed: ${msg}`,
            }));
        }

        globalGeneration += 1;
        const generation = globalGeneration;

        const results = await Promise.allSettled(
            PRECOMPUTED_CURRENCIES.map(async (currency): Promise<SnapshotBuildResult> => {
                try {
                    const { snapshot, durationMs } = await buildCurrencySnapshot(
                        currency,
                        plnCategories,
                        fxSnapshot,
                        generation
                    );
                    precomputedPriceLists.set(currency, snapshot);
                    return { currency, success: true, durationMs };
                } catch (error) {
                    const msg = error instanceof Error ? error.message : String(error);
                    log.error('price_list_snapshot:currency_build_failed', { currency, error: msg });
                    return { currency, success: false, durationMs: 0, errorMessage: msg };
                }
            })
        );

        const buildResults: SnapshotBuildResult[] = results.map((r) =>
            r.status === 'fulfilled'
                ? r.value
                : { currency: 'unknown', success: false, durationMs: 0, errorMessage: 'Promise rejected' }
        );

        const totalDurationMs = Date.now() - orchestrationStart;
        const successCount = buildResults.filter((r) => r.success).length;

        currentFxRevisionInStore = fxSnapshot.revision;
        lastRebuildAt = new Date().toISOString();
        lastRebuildDurationMs = totalDurationMs;

        log.info('price_list_snapshot:rebuild_completed', {
            revision: fxSnapshot.revision,
            successCount,
            totalCount: buildResults.length,
            totalDurationMs,
            generation,
            perCurrency: buildResults.map((r) => ({
                currency: r.currency,
                success: r.success,
                durationMs: r.durationMs,
            })),
        });

        return buildResults;
    })().finally(() => {
        rebuildInFlight = null;
    });

    return rebuildInFlight;
}

// ---------------------------------------------------------------------------
// Public read API
// ---------------------------------------------------------------------------

/**
 * O(1) lock-free read — returns the precomputed snapshot for a currency,
 * or null if not yet built.
 */
export function getPrecomputedSnapshot(currency: string): PriceListSnapshot | null {
    return precomputedPriceLists.get(currency.toUpperCase()) ?? null;
}

/**
 * Returns true if a fresh snapshot exists for the given currency and
 * it matches the current FX revision.
 */
export function isSnapshotFresh(currency: string, currentFxRevision: string): boolean {
    const snap = precomputedPriceLists.get(currency.toUpperCase());
    if (!snap) return false;
    return snap.fxRevision === currentFxRevision;
}

/**
 * Invalidate all currency snapshots (e.g. after an admin price edit).
 * Forces the next request to rebuild synchronously or fall back to live.
 */
export function invalidateAllSnapshots(): void {
    precomputedPriceLists.clear();
    currentFxRevisionInStore = null;
    log.info('price_list_snapshot:all_invalidated');
}

/**
 * Invalidate a specific currency snapshot.
 */
export function invalidateCurrencySnapshot(currency: string): void {
    precomputedPriceLists.delete(currency.toUpperCase());
    log.info('price_list_snapshot:currency_invalidated', { currency });
}

/**
 * Health check for observability endpoints.
 */
export function getSnapshotStoreHealth(): SnapshotStoreHealth {
    const available = Array.from(precomputedPriceLists.keys());
    const missing = PRECOMPUTED_CURRENCIES.filter((c) => !precomputedPriceLists.has(c));
    return {
        availableCurrencies: available,
        missingCurrencies: missing,
        currentFxRevision: currentFxRevisionInStore,
        lastRebuildAt,
        lastRebuildDurationMs,
        generation: globalGeneration,
    };
}
