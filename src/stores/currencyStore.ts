'use client';

/**
 * Currency Store — Phase 5 Premium UX Architecture
 *
 * Goals:
 * - Instant currency switching (no spinner UX)
 * - Revision-aware client cache (multi-currency payloads)
 * - Optimistic updates with server authority
 * - Multi-tab consistency via BroadcastChannel
 * - Prefetching for perceived responsiveness
 *
 * Architecture:
 * - Server ships multi-currency prices: { PLN: 499, EUR: 120, USD: 131, GBP: 103 }
 * - Client only renders authoritative server values
 * - No client-side conversion business logic
 * - Revision changes invalidate cached views atomically
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { logger } from '@/lib/client-logger';
import type { DisplayCurrency } from '@/lib/currency';

// =============================================================================
// Types
// =============================================================================

export interface MultiCurrencyPrice {
    /** ISO 4217 currency code */
    currency: DisplayCurrency;
    /** Price value in this currency */
    value: number;
    /** Formatted display string (server-rendered) */
    formatted: string;
}

export interface MultiCurrencyPricePayload {
    /** Map of currency code to price value */
    prices: Record<string, number>;
    /** Formatted versions for display */
    formatted: Record<string, string>;
    /** FX revision that produced these prices */
    fxRevision: string;
    /** Base PLN price */
    basePln: number;
}

export interface CurrencyCacheEntry {
    /** The cached price payload */
    payload: MultiCurrencyPricePayload;
    /** When this entry was cached */
    cachedAt: number;
    /** Time-to-live in milliseconds */
    ttlMs: number;
}

export interface CurrencyState {
    // Current selection
    currentCurrency: DisplayCurrency;
    /** Currency being switched to (optimistic) */
    pendingCurrency: DisplayCurrency | null;

    // Cache
    /** In-memory cache of multi-currency payloads by entity ID */
    priceCache: Map<string, CurrencyCacheEntry>;
    /** FX revision currently cached */
    cachedFxRevision: string | null;

    // Prefetch
    /** Currencies that have been prefetched */
    prefetchedCurrencies: Set<DisplayCurrency>;
    /** Whether prefetch is in progress */
    isPrefetching: boolean;

    // Sync
    /** Last sync timestamp */
    lastSyncAt: number | null;
    /** Whether store is hydrated from persistent storage */
    isHydrated: boolean;
}

export interface CurrencyActions {
    // Selection
    setCurrency: (currency: DisplayCurrency, options?: { optimistic?: boolean }) => void;
    confirmCurrencyChange: (currency: DisplayCurrency) => void;
    revertCurrencyChange: () => void;

    // Cache
    setPricePayload: (entityId: string, payload: MultiCurrencyPricePayload, ttlMs?: number) => void;
    getPriceForCurrency: (entityId: string, currency: DisplayCurrency) => MultiCurrencyPrice | null;
    getAllPrices: (entityId: string) => MultiCurrencyPrice[] | null;
    invalidateCache: (options?: { olderThanRevision?: string; all?: boolean }) => void;
    isPriceCached: (entityId: string) => boolean;

    // Prefetch
    prefetchCurrency: (currency: DisplayCurrency) => Promise<boolean>;
    prefetchCommonCurrencies: () => Promise<void>;
    markCurrencyPrefetched: (currency: DisplayCurrency) => void;

    // Sync
    handleFxRevisionChange: (newRevision: string) => void;
    handleSsePriceUpdate: (payload: { revision: number; changedAt: string; fxRevision?: string }) => void;

    // Hydration
    hydrateFromStorage: () => void;
    persistToStorage: () => void;
}

export type CurrencyStore = CurrencyState & CurrencyActions;

// =============================================================================
// Constants
// =============================================================================

const STORAGE_KEY = 'amc-currency-store-v1';
const BROADCAST_CHANNEL_NAME = 'amc-currency-sync';
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const PREFETCH_CURRENCIES: DisplayCurrency[] = ['PLN', 'EUR', 'USD', 'GBP'];

// =============================================================================
// BroadcastChannel for multi-tab sync — singleton to avoid per-call construction
// =============================================================================

interface CurrencySyncMessage {
    type: 'currency-change' | 'fx-revision-change' | 'cache-invalidate';
    currency?: DisplayCurrency;
    revision?: string;
    timestamp: number;
    source: string;
}

let _sharedChannel: BroadcastChannel | null | undefined = undefined;

function getBroadcastChannel(): BroadcastChannel | null {
    if (_sharedChannel !== undefined) return _sharedChannel;
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
        _sharedChannel = null;
        return null;
    }
    try {
        _sharedChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    } catch {
        _sharedChannel = null;
    }
    return _sharedChannel;
}

// =============================================================================
// Helper functions
// =============================================================================

function isValidCacheEntry(entry: CurrencyCacheEntry, now: number): boolean {
    return now < entry.cachedAt + entry.ttlMs;
}

function serializeState(state: CurrencyState): unknown {
    return {
        currentCurrency: state.currentCurrency,
        cachedFxRevision: state.cachedFxRevision,
        lastSyncAt: state.lastSyncAt,
        // Note: priceCache is not persisted - will be refetched
        // prefetchedCurrencies is reset on hydration
    };
}

function deserializeState(parsed: unknown): Partial<CurrencyState> | null {
    if (!parsed || typeof parsed !== 'object') return null;

    const obj = parsed as Record<string, unknown>;

    return {
        currentCurrency: typeof obj.currentCurrency === 'string'
            ? (obj.currentCurrency as DisplayCurrency)
            : 'PLN',
        cachedFxRevision: typeof obj.cachedFxRevision === 'string'
            ? obj.cachedFxRevision
            : null,
        lastSyncAt: typeof obj.lastSyncAt === 'number' ? obj.lastSyncAt : null,
    };
}

// =============================================================================
// Store creation
// =============================================================================

export const useCurrencyStore = create<CurrencyStore>()(
    subscribeWithSelector((set, get) => ({
        // Initial state
        currentCurrency: 'PLN',
        pendingCurrency: null,
        priceCache: new Map(),
        cachedFxRevision: null,
        prefetchedCurrencies: new Set(),
        isPrefetching: false,
        lastSyncAt: null,
        isHydrated: false,

        // -------------------------------------------------------------------------
        // Selection (with optimistic updates)
        // -------------------------------------------------------------------------

        setCurrency: (currency, options = {}) => {
            const { optimistic = true } = options;

            if (!optimistic) {
                // Atomic: commit immediately without pending state
                set({ currentCurrency: currency, pendingCurrency: null });
                if (typeof window !== 'undefined') {
                    window.localStorage.setItem('amc-preferred-currency', currency);
                }
                return;
            }

            // Check if the target currency is already cached — if so, skip pending phase
            // and commit atomically (zero-lag path for warm cache)
            const state = get();
            const isCached = state.priceCache.size > 0 &&
                [...state.priceCache.values()].every(
                    (e) => typeof e.payload.prices[currency] === 'number'
                );

            if (isCached) {
                set({ currentCurrency: currency, pendingCurrency: null });
            } else {
                set({ pendingCurrency: currency });
            }

            // Broadcast to other tabs via singleton channel
            const channel = getBroadcastChannel();
            if (channel) {
                const message: CurrencySyncMessage = {
                    type: 'currency-change',
                    currency,
                    timestamp: Date.now(),
                    source: 'setCurrency',
                };
                channel.postMessage(message);
            }
        },

        confirmCurrencyChange: (currency) => {
            set({
                currentCurrency: currency,
                pendingCurrency: null,
            });

            // Persist preference
            if (typeof window !== 'undefined') {
                window.localStorage.setItem('amc-preferred-currency', currency);
            }

            logger.info('Currency changed', { currency });
        },

        revertCurrencyChange: () => {
            set({ pendingCurrency: null });
        },

        // -------------------------------------------------------------------------
        // Cache management
        // -------------------------------------------------------------------------

        setPricePayload: (entityId, payload, ttlMs = DEFAULT_CACHE_TTL_MS) => {
            // Mutate the existing Map in-place — Zustand triggers subscribers via the
            // returned state object; we only need a new reference on the Map when the
            // revision changes (which we gate below).
            const state = get();
            const revisionChanged = state.cachedFxRevision !== payload.fxRevision;

            state.priceCache.set(entityId, {
                payload,
                cachedAt: Date.now(),
                ttlMs,
            });

            if (revisionChanged) {
                // New Map reference signals Zustand subscribers of revision change
                set({
                    priceCache: new Map(state.priceCache),
                    cachedFxRevision: payload.fxRevision,
                });
            } else {
                // Same revision — trigger re-render by swapping the Map reference
                // cheaply (reuse entries, no full copy needed beyond the ref swap)
                set({ priceCache: state.priceCache });
            }
        },

        getPriceForCurrency: (entityId, currency) => {
            const state = get();
            const entry = state.priceCache.get(entityId);

            if (!entry || !isValidCacheEntry(entry, Date.now())) {
                return null;
            }

            const price = entry.payload.prices[currency];
            const formatted = entry.payload.formatted[currency];

            if (typeof price !== 'number') return null;

            return {
                currency,
                value: price,
                formatted: formatted ?? `${price.toFixed(2)} ${currency}`,
            };
        },

        getAllPrices: (entityId) => {
            const state = get();
            const entry = state.priceCache.get(entityId);

            if (!entry || !isValidCacheEntry(entry, Date.now())) {
                return null;
            }

            return Object.entries(entry.payload.prices).map(([currency, value]) => ({
                currency: currency as DisplayCurrency,
                value,
                formatted: entry.payload.formatted[currency] ?? `${value.toFixed(2)} ${currency}`,
            }));
        },

        invalidateCache: (options = {}) => {
            const cache = get().priceCache;

            if (options.all) {
                cache.clear();
            } else if (options.olderThanRevision) {
                for (const [key, entry] of cache.entries()) {
                    if (entry.payload.fxRevision !== options.olderThanRevision) {
                        cache.delete(key);
                    }
                }
            }

            // New Map reference to signal Zustand subscribers
            set({ priceCache: new Map(cache) });

            // Broadcast invalidation via singleton channel
            const channel = getBroadcastChannel();
            if (channel) {
                const message: CurrencySyncMessage = {
                    type: 'cache-invalidate',
                    revision: options.olderThanRevision,
                    timestamp: Date.now(),
                    source: 'invalidateCache',
                };
                channel.postMessage(message);
            }
        },

        isPriceCached: (entityId) => {
            const state = get();
            const entry = state.priceCache.get(entityId);
            return !!entry && isValidCacheEntry(entry, Date.now());
        },

        // -------------------------------------------------------------------------
        // Prefetching
        // -------------------------------------------------------------------------

        prefetchCurrency: async (currency) => {
            const state = get();

            if (state.prefetchedCurrencies.has(currency)) {
                return true;
            }

            set({ isPrefetching: true });

            try {
                // Fetch exchange rates for this currency
                const response = await fetch(`/api/exchange-rates?prefetch=${currency}`, {
                    method: 'GET',
                    headers: { Accept: 'application/json' },
                });

                if (!response.ok) {
                    throw new Error(`Prefetch failed: ${response.status}`);
                }

                const data = await response.json();

                if (data.success && data.data?._meta?.revision) {
                    get().markCurrencyPrefetched(currency);

                    // If FX revision is newer, update our cached revision
                    if (data.data._meta.revision !== state.cachedFxRevision) {
                        set({ cachedFxRevision: data.data._meta.revision });
                    }

                    return true;
                }

                return false;
            } catch (error) {
                logger.warn('Failed to prefetch currency', { currency, error });
                return false;
            } finally {
                set({ isPrefetching: false });
            }
        },

        prefetchCommonCurrencies: async () => {
            const state = get();

            const currenciesToPrefetch = PREFETCH_CURRENCIES.filter(
                (c) => !state.prefetchedCurrencies.has(c)
            );

            if (currenciesToPrefetch.length === 0) return;

            set({ isPrefetching: true });

            try {
                // Prefetch in parallel with a timeout
                await Promise.all(
                    currenciesToPrefetch.map(async (currency) => {
                        try {
                            const controller = new AbortController();
                            const timeout = setTimeout(() => controller.abort(), 3000);

                            const response = await fetch(`/api/exchange-rates?prefetch=${currency}`, {
                                method: 'GET',
                                headers: { Accept: 'application/json' },
                                signal: controller.signal,
                            });

                            clearTimeout(timeout);

                            if (response.ok) {
                                get().markCurrencyPrefetched(currency);
                            }
                        } catch {
                            // Silently fail individual prefetches
                        }
                    })
                );
            } finally {
                set({ isPrefetching: false });
            }
        },

        markCurrencyPrefetched: (currency) => {
            // Mutate in-place then swap reference — avoids full spread of every element
            const state = get();
            state.prefetchedCurrencies.add(currency);
            set({ prefetchedCurrencies: new Set(state.prefetchedCurrencies) });
        },

        // -------------------------------------------------------------------------
        // FX revision handling
        // -------------------------------------------------------------------------

        handleFxRevisionChange: (newRevision) => {
            const state = get();

            if (state.cachedFxRevision === newRevision) {
                return; // No change
            }

            logger.info('FX revision changed', {
                from: state.cachedFxRevision,
                to: newRevision,
            });

            // Invalidate all cached prices with old revision
            get().invalidateCache({ olderThanRevision: newRevision });

            set({
                cachedFxRevision: newRevision,
                prefetchedCurrencies: new Set(),
            });

            // Broadcast revision change via singleton channel
            const channel = getBroadcastChannel();
            if (channel) {
                const message: CurrencySyncMessage = {
                    type: 'fx-revision-change',
                    revision: newRevision,
                    timestamp: Date.now(),
                    source: 'handleFxRevisionChange',
                };
                channel.postMessage(message);
            }
        },

        handleSsePriceUpdate: (payload) => {
            const incomingFxRevision = payload.fxRevision ?? null;

            if (!incomingFxRevision) {
                // No revision info, just refetch
                get().invalidateCache({ all: true });
                return;
            }

            const state = get();

            if (state.cachedFxRevision !== incomingFxRevision) {
                logger.info('SSE: FX revision changed', {
                    from: state.cachedFxRevision,
                    to: incomingFxRevision,
                });

                get().handleFxRevisionChange(incomingFxRevision);
            }
        },

        // -------------------------------------------------------------------------
        // Hydration / Persistence
        // -------------------------------------------------------------------------

        hydrateFromStorage: () => {
            if (typeof window === 'undefined') return;

            try {
                // Load currency preference
                const storedCurrency = window.localStorage.getItem('amc-preferred-currency');
                if (storedCurrency) {
                    set({ currentCurrency: storedCurrency as DisplayCurrency });
                }

                // Load store state
                const stored = window.localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    const parsed = JSON.parse(stored);
                    const deserialized = deserializeState(parsed);

                    if (deserialized) {
                        set((state) => ({
                            ...state,
                            ...deserialized,
                            isHydrated: true,
                        }));
                    }
                } else {
                    set({ isHydrated: true });
                }
            } catch (error) {
                logger.warn('Failed to hydrate currency store', { error });
                set({ isHydrated: true });
            }
        },

        persistToStorage: () => {
            if (typeof window === 'undefined') return;

            try {
                const state = get();
                const toPersist = serializeState(state);
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
            } catch (error) {
                logger.warn('Failed to persist currency store', { error });
            }
        },
    }))
);

// =============================================================================
// BroadcastChannel listener setup (client-side only)
// =============================================================================

if (typeof window !== 'undefined') {
    const channel = getBroadcastChannel();

    if (channel) {
        channel.onmessage = (event: MessageEvent<CurrencySyncMessage>) => {
            const message = event.data;

            if (!message || typeof message !== 'object') return;

            const store = useCurrencyStore.getState();

            switch (message.type) {
                case 'currency-change':
                    if (message.currency && message.currency !== store.currentCurrency) {
                        // Another tab changed currency - sync to match
                        store.confirmCurrencyChange(message.currency);
                    }
                    break;

                case 'fx-revision-change':
                    if (message.revision && message.revision !== store.cachedFxRevision) {
                        // Another tab detected FX revision change
                        store.invalidateCache({ olderThanRevision: message.revision });
                    }
                    break;

                case 'cache-invalidate':
                    // Another tab invalidated cache
                    store.invalidateCache({ all: true });
                    break;
            }
        };
    }
}

// =============================================================================
// Selectors
// =============================================================================

export const currencySelectors = {
    currentCurrency: (state: CurrencyStore) => state.currentCurrency,
    pendingCurrency: (state: CurrencyStore) => state.pendingCurrency,
    isCurrencySwitching: (state: CurrencyStore) => state.pendingCurrency !== null,
    cachedFxRevision: (state: CurrencyStore) => state.cachedFxRevision,
    isHydrated: (state: CurrencyStore) => state.isHydrated,
    isPrefetching: (state: CurrencyStore) => state.isPrefetching,
    hasPrefetched: (currency: DisplayCurrency) => (state: CurrencyStore) =>
        state.prefetchedCurrencies.has(currency),
};

// =============================================================================
// Utility hooks
// =============================================================================

/**
 * Get the effective currency (pending for optimistic, current otherwise)
 */
export function getEffectiveCurrency(store: CurrencyStore): DisplayCurrency {
    return store.pendingCurrency ?? store.currentCurrency;
}

/**
 * Check if a price is available in the cache for immediate display
 */
export function isPriceAvailable(
    store: CurrencyStore,
    entityId: string,
    currency: DisplayCurrency
): boolean {
    const entry = store.priceCache.get(entityId);
    if (!entry) return false;
    if (!isValidCacheEntry(entry, Date.now())) return false;
    return typeof entry.payload.prices[currency] === 'number';
}
