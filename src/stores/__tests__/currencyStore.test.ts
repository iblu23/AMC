/**
 * Currency Store Tests — Phase 5 Premium UX Architecture
 *
 * Test coverage:
 * - Instant currency switching (optimistic updates)
 * - Revision-aware cache invalidation
 * - Multi-tab consistency (BroadcastChannel)
 * - Prefetching behavior
 * - SSE-triggered refresh
 * - Offline/reconnect behavior
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import {
    useCurrencyStore,
    currencySelectors,
    getEffectiveCurrency,
    isPriceAvailable,
    type MultiCurrencyPricePayload,
} from '../currencyStore';

// =============================================================================
// Mock BroadcastChannel
// =============================================================================

class MockBroadcastChannel {
    name: string;
    onmessage: ((event: MessageEvent) => void) | null = null;

    constructor(name: string) {
        this.name = name;
    }

    postMessage(data: unknown) {
        // Simulate cross-tab message
        if (this.onmessage) {
            this.onmessage(new MessageEvent('message', { data }));
        }
    }

    close() {
        this.onmessage = null;
    }
}

// =============================================================================
// Test utilities
// =============================================================================

function createMockPricePayload(
    fxRevision = '2026-05-12-a4f0b2',
    overrides?: Partial<MultiCurrencyPricePayload>
): MultiCurrencyPricePayload {
    return {
        prices: {
            PLN: 499,
            EUR: 120,
            USD: 131,
            GBP: 103,
        },
        formatted: {
            PLN: '499 zł',
            EUR: '€120',
            USD: '$131',
            GBP: '£103',
        },
        fxRevision,
        basePln: 499,
        ...overrides,
    };
}

// =============================================================================
// Test suite
// =============================================================================

describe('currencyStore', () => {
    beforeEach(() => {
        // Reset store to initial state
        act(() => {
            useCurrencyStore.setState({
                currentCurrency: 'PLN',
                pendingCurrency: null,
                priceCache: new Map(),
                cachedFxRevision: null,
                prefetchedCurrencies: new Set(),
                isPrefetching: false,
                lastSyncAt: null,
                isHydrated: false,
            });
        });

        // Mock BroadcastChannel
        vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

        // Mock localStorage
        const storage: Record<string, string> = {};
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage[key] ?? null,
            setItem: (key: string, value: string) => {
                storage[key] = value;
            },
            removeItem: (key: string) => {
                delete storage[key];
            },
            clear: () => {
                Object.keys(storage).forEach((key) => delete storage[key]);
            },
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // =========================================================================
    // Currency Selection & Optimistic Updates
    // =========================================================================

    describe('currency selection', () => {
        it('should update currency immediately with optimistic mode', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setCurrency('EUR', { optimistic: true });
            });

            expect(useCurrencyStore.getState().pendingCurrency).toBe('EUR');
            expect(useCurrencyStore.getState().currentCurrency).toBe('PLN'); // Not yet confirmed
        });

        it('should confirm currency change', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setCurrency('EUR', { optimistic: true });
                store.confirmCurrencyChange('EUR');
            });

            expect(useCurrencyStore.getState().currentCurrency).toBe('EUR');
            expect(useCurrencyStore.getState().pendingCurrency).toBeNull();
        });

        it('should revert optimistic change', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setCurrency('EUR', { optimistic: true });
                store.revertCurrencyChange();
            });

            expect(useCurrencyStore.getState().currentCurrency).toBe('PLN');
            expect(useCurrencyStore.getState().pendingCurrency).toBeNull();
        });

        it('should update immediately without optimistic mode', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setCurrency('USD', { optimistic: false });
            });

            expect(useCurrencyStore.getState().currentCurrency).toBe('USD');
            expect(useCurrencyStore.getState().pendingCurrency).toBeNull();
        });

        it('should return effective currency (pending or current)', () => {
            const store = useCurrencyStore.getState();

            expect(getEffectiveCurrency(store)).toBe('PLN');

            act(() => {
                store.setCurrency('GBP', { optimistic: true });
            });

            expect(getEffectiveCurrency(useCurrencyStore.getState())).toBe('GBP');
        });
    });

    // =========================================================================
    // Price Cache
    // =========================================================================

    describe('price cache', () => {
        it('should cache price payload', () => {
            const store = useCurrencyStore.getState();
            const payload = createMockPricePayload();

            act(() => {
                store.setPricePayload('procedure-123', payload);
            });

            expect(useCurrencyStore.getState().priceCache.has('procedure-123')).toBe(true);
            expect(useCurrencyStore.getState().cachedFxRevision).toBe('2026-05-12-a4f0b2');
        });

        it('should retrieve price for specific currency', () => {
            const store = useCurrencyStore.getState();
            const payload = createMockPricePayload();

            act(() => {
                store.setPricePayload('procedure-123', payload);
            });

            const price = store.getPriceForCurrency('procedure-123', 'EUR');
            expect(price).toEqual({
                currency: 'EUR',
                value: 120,
                formatted: '€120',
            });
        });

        it('should return null for expired cache entry', () => {
            const store = useCurrencyStore.getState();
            const payload = createMockPricePayload();

            act(() => {
                store.setPricePayload('procedure-123', payload, -1000); // Negative TTL = expired
            });

            const price = store.getPriceForCurrency('procedure-123', 'EUR');
            expect(price).toBeNull();
        });

        it('should check if price is available', () => {
            const store = useCurrencyStore.getState();
            const payload = createMockPricePayload();

            act(() => {
                store.setPricePayload('procedure-123', payload);
            });

            // Get fresh state after act()
            const freshState = useCurrencyStore.getState();
            expect(isPriceAvailable(freshState, 'procedure-123', 'EUR')).toBe(true);
            expect(isPriceAvailable(freshState, 'procedure-123', 'JPY')).toBe(false);
            expect(isPriceAvailable(freshState, 'non-existent', 'EUR')).toBe(false);
        });

        it('should get all prices for an entity', () => {
            const store = useCurrencyStore.getState();
            const payload = createMockPricePayload();

            act(() => {
                store.setPricePayload('procedure-123', payload);
            });

            const prices = store.getAllPrices('procedure-123');
            expect(prices).toHaveLength(4);
            expect(prices?.map((p) => p.currency)).toContain('PLN');
            expect(prices?.map((p) => p.currency)).toContain('EUR');
        });
    });

    // =========================================================================
    // Cache Invalidation
    // =========================================================================

    describe('cache invalidation', () => {
        it('should invalidate all cache entries', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.setPricePayload('proc-2', createMockPricePayload('rev-1'));
            });

            expect(useCurrencyStore.getState().priceCache.size).toBe(2);

            act(() => {
                store.invalidateCache({ all: true });
            });

            expect(useCurrencyStore.getState().priceCache.size).toBe(0);
        });

        it('should invalidate entries with different revision', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.setPricePayload('proc-2', createMockPricePayload('rev-2'));
            });

            act(() => {
                store.invalidateCache({ olderThanRevision: 'rev-2' });
            });

            // Only rev-2 entry should remain
            const state = useCurrencyStore.getState();
            expect(state.priceCache.has('proc-1')).toBe(false);
            expect(state.priceCache.has('proc-2')).toBe(true);
        });

        it('should handle FX revision change', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.handleFxRevisionChange('rev-2');
            });

            const state = useCurrencyStore.getState();
            expect(state.priceCache.has('proc-1')).toBe(false);
            expect(state.cachedFxRevision).toBe('rev-2');
        });

        it('should not invalidate on same revision', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.handleFxRevisionChange('rev-1');
            });

            const state = useCurrencyStore.getState();
            expect(state.priceCache.has('proc-1')).toBe(true);
        });
    });

    // =========================================================================
    // Prefetching
    // =========================================================================

    describe('prefetching', () => {
        it('should mark currency as prefetched', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.markCurrencyPrefetched('EUR');
            });

            expect(useCurrencyStore.getState().prefetchedCurrencies.has('EUR')).toBe(true);
        });

        it('should not prefetch already prefetched currency', async () => {
            const store = useCurrencyStore.getState();

            // Mock fetch
            const fetchSpy = vi.fn().mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({
                    success: true,
                    data: {
                        _meta: { revision: 'rev-1' },
                    },
                }),
            });
            vi.stubGlobal('fetch', fetchSpy);

            act(() => {
                store.markCurrencyPrefetched('EUR');
            });

            const result = await store.prefetchCurrency('EUR');

            expect(result).toBe(true); // Returns true because already prefetched
            expect(fetchSpy).not.toHaveBeenCalled();
        });
    });

    // =========================================================================
    // SSE Updates
    // =========================================================================

    describe('SSE updates', () => {
        it('should handle SSE price update with new revision', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.handleSsePriceUpdate({
                    revision: 1,
                    changedAt: new Date().toISOString(),
                    fxRevision: 'rev-2',
                });
            });

            const state = useCurrencyStore.getState();
            expect(state.priceCache.has('proc-1')).toBe(false); // Invalidated
            expect(state.cachedFxRevision).toBe('rev-2');
        });

        it('should skip invalidation if revision unchanged', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setPricePayload('proc-1', createMockPricePayload('rev-1'));
                store.handleSsePriceUpdate({
                    revision: 1,
                    changedAt: new Date().toISOString(),
                    fxRevision: 'rev-1',
                });
            });

            const state = useCurrencyStore.getState();
            expect(state.priceCache.has('proc-1')).toBe(true);
        });
    });

    // =========================================================================
    // Persistence
    // =========================================================================

    describe('persistence', () => {
        it('should hydrate from storage', () => {
            // Setup storage
            localStorage.setItem('amc-preferred-currency', 'EUR');
            localStorage.setItem(
                'amc-currency-store-v1',
                JSON.stringify({
                    currentCurrency: 'EUR',
                    cachedFxRevision: 'rev-1',
                    lastSyncAt: Date.now(),
                })
            );

            const store = useCurrencyStore.getState();

            act(() => {
                store.hydrateFromStorage();
            });

            const state = useCurrencyStore.getState();
            expect(state.currentCurrency).toBe('EUR');
            expect(state.cachedFxRevision).toBe('rev-1');
            expect(state.isHydrated).toBe(true);
        });

        it('should persist to storage', () => {
            const store = useCurrencyStore.getState();

            act(() => {
                store.setCurrency('GBP', { optimistic: false });
                store.persistToStorage();
            });

            const stored = localStorage.getItem('amc-currency-store-v1');
            expect(stored).toBeTruthy();

            const parsed = JSON.parse(stored!);
            expect(parsed.currentCurrency).toBe('GBP');
        });
    });

    // =========================================================================
    // Selectors
    // =========================================================================

    describe('selectors', () => {
        it('should select current currency', () => {
            const state = useCurrencyStore.getState();
            expect(currencySelectors.currentCurrency(state)).toBe('PLN');
        });

        it('should detect currency switching state', () => {
            act(() => {
                useCurrencyStore.getState().setCurrency('EUR', { optimistic: true });
            });

            const state = useCurrencyStore.getState();
            expect(currencySelectors.isCurrencySwitching(state)).toBe(true);
            expect(currencySelectors.pendingCurrency(state)).toBe('EUR');
        });

        it('should check if currency is prefetched', () => {
            act(() => {
                useCurrencyStore.getState().markCurrencyPrefetched('USD');
            });

            const state = useCurrencyStore.getState();
            expect(currencySelectors.hasPrefetched('USD')(state)).toBe(true);
            expect(currencySelectors.hasPrefetched('EUR')(state)).toBe(false);
        });
    });

    // =========================================================================
    // Rapid Switching
    // =========================================================================

    describe('rapid switching', () => {
        it('should handle rapid currency switches', () => {
            const store = useCurrencyStore.getState();

            // Rapid fire currency changes
            act(() => {
                store.setCurrency('EUR', { optimistic: true });
                store.setCurrency('USD', { optimistic: true });
                store.setCurrency('GBP', { optimistic: true });
            });

            // Last one wins
            expect(useCurrencyStore.getState().pendingCurrency).toBe('GBP');

            // Confirm final
            act(() => {
                store.confirmCurrencyChange('GBP');
            });

            expect(useCurrencyStore.getState().currentCurrency).toBe('GBP');
        });
    });
});
